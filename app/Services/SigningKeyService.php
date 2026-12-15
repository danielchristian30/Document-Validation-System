<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use RuntimeException;

class SigningKeyService
{
    /**
     * Header ASN.1 DER RFC 8410 untuk Ed25519 SubjectPublicKeyInfo (12 byte).
     */
    private const ED25519_SPKI_HEADER_HEX = '302a300506032b6570032100';

    private const PEM_PUBLIC_HEADER  = '-----BEGIN PUBLIC KEY-----';
    private const PEM_PUBLIC_FOOTER  = '-----END PUBLIC KEY-----';
    private const PEM_PRIVATE_HEADER = '-----BEGIN ENCRYPTED ED25519 PRIVATE KEY-----';
    private const PEM_PRIVATE_FOOTER = '-----END ENCRYPTED ED25519 PRIVATE KEY-----';

    /**
     * Bangkitkan pasangan kunci Ed25519 baru, enkripsi private key dengan passphrase,
     * simpan ke storage/app/keys/ dengan chmod 600, dan invalidate cache Redis.
     */
    public function generateAndStoreKeyPair(string $passphrase, bool $force = false): string
    {
        if (!extension_loaded('sodium')) {
            throw new RuntimeException('Ekstensi PHP libsodium (ext-sodium) tidak tersedia.');
        }

        if (mb_strlen($passphrase) < 12) {
            throw new RuntimeException('Passphrase minimal harus terdiri dari 12 karakter.');
        }

        $directory   = config('sivalden.keys.directory');
        $privatePath = config('sivalden.keys.private_path');
        $publicPath  = config('sivalden.keys.public_path');

        if (!$force && (file_exists($privatePath) || file_exists($publicPath))) {
            throw new RuntimeException('File kunci sudah ada. Gunakan opsi --force untuk melakukan rotasi kunci.');
        }

        if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
            throw new RuntimeException("Gagal membuat direktori kunci di {$directory}.");
        }

        // Generate pasangan kunci Ed25519 (64-byte secret key, 32-byte public key)
        $keypair   = sodium_crypto_sign_keypair();
        $secretKey = sodium_crypto_sign_secretkey($keypair);
        $publicKey = sodium_crypto_sign_publickey($keypair);

        try {
            // Enkripsi secret key menggunakan Argon2id + XSalsa20-Poly1305
            $salt = random_bytes(SODIUM_CRYPTO_PWHASH_SALTBYTES);
            $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);

            $derivedKey = sodium_crypto_pwhash(
                SODIUM_CRYPTO_SECRETBOX_KEYBYTES,
                $passphrase,
                $salt,
                SODIUM_CRYPTO_PWHASH_OPSLIMIT_INTERACTIVE,
                SODIUM_CRYPTO_PWHASH_MEMLIMIT_INTERACTIVE,
                SODIUM_CRYPTO_PWHASH_ALG_ARGON2ID13
            );

            $ciphertext = sodium_crypto_secretbox($secretKey, $nonce, $derivedKey);
            sodium_memzero($derivedKey);

            // Struktur biner: version (1 byte: 0x01) + salt (16 byte) + nonce (24 byte) + ciphertext
            $encryptedBlob = "\x01" . $salt . $nonce . $ciphertext;
            $privatePem = self::PEM_PRIVATE_HEADER . "\n"
                . chunk_split(base64_encode($encryptedBlob), 64, "\n")
                . self::PEM_PRIVATE_FOOTER . "\n";

            // Kemas public key ke standar RFC 8410 SPKI PEM
            $spkiDer = hex2bin(self::ED25519_SPKI_HEADER_HEX) . $publicKey;
            $publicPem = self::PEM_PUBLIC_HEADER . "\n"
                . chunk_split(base64_encode($spkiDer), 64, "\n")
                . self::PEM_PUBLIC_FOOTER . "\n";

            // Tulis ke disk & terapkan hak akses ketat chmod 600
            $this->writeSecureFile($privatePath, $privatePem);
            $this->writeSecureFile($publicPath, $publicPem);

            // Invalidate cache Redis lama dan muat public key baru ke RAM
            $this->refreshPublicKeyCache();

            return trim($publicPem);
        } finally {
            sodium_memzero($secretKey);
            sodium_memzero($keypair);
        }
    }

    /**
     * Enkripsi ulang private.pem dengan passphrase baru tanpa mengubah pasangan kunci Ed25519.
     */
    public function changePassphrase(string $oldPassphrase, string $newPassphrase): void
    {
        if (mb_strlen($newPassphrase) < 12) {
            throw new RuntimeException('Passphrase baru minimal harus terdiri dari 12 karakter.');
        }

        $privatePath = config('sivalden.keys.private_path');
        if (!is_file($privatePath) || !is_readable($privatePath)) {
            throw new RuntimeException('File private.pem tidak ditemukan di storage/app/keys/.');
        }

        $pemContent = (string) file_get_contents($privatePath);
        $base64Body = trim(str_replace(
            [self::PEM_PRIVATE_HEADER, self::PEM_PRIVATE_FOOTER, "\r", "\n"],
            '',
            $pemContent
        ));

        $blob = base64_decode($base64Body, true);
        $headerLength = 1 + SODIUM_CRYPTO_PWHASH_SALTBYTES + SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;

        if ($blob === false || strlen($blob) <= $headerLength || $blob[0] !== "\x01") {
            throw new RuntimeException('Format file private.pem tidak valid.');
        }

        $oldSalt = substr($blob, 1, SODIUM_CRYPTO_PWHASH_SALTBYTES);
        $oldNonce = substr($blob, 1 + SODIUM_CRYPTO_PWHASH_SALTBYTES, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $ciphertext = substr($blob, $headerLength);

        $oldDerivedKey = sodium_crypto_pwhash(
            SODIUM_CRYPTO_SECRETBOX_KEYBYTES,
            $oldPassphrase,
            $oldSalt,
            SODIUM_CRYPTO_PWHASH_OPSLIMIT_INTERACTIVE,
            SODIUM_CRYPTO_PWHASH_MEMLIMIT_INTERACTIVE,
            SODIUM_CRYPTO_PWHASH_ALG_ARGON2ID13
        );

        try {
            $secretKey = sodium_crypto_secretbox_open($ciphertext, $oldNonce, $oldDerivedKey);
            if ($secretKey === false) {
                throw new RuntimeException('Passphrase lama salah. Dekripsi private.pem gagal.');
            }

            try {
                $newSalt = random_bytes(SODIUM_CRYPTO_PWHASH_SALTBYTES);
                $newNonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);

                $newDerivedKey = sodium_crypto_pwhash(
                    SODIUM_CRYPTO_SECRETBOX_KEYBYTES,
                    $newPassphrase,
                    $newSalt,
                    SODIUM_CRYPTO_PWHASH_OPSLIMIT_INTERACTIVE,
                    SODIUM_CRYPTO_PWHASH_MEMLIMIT_INTERACTIVE,
                    SODIUM_CRYPTO_PWHASH_ALG_ARGON2ID13
                );

                try {
                    $newCiphertext = sodium_crypto_secretbox($secretKey, $newNonce, $newDerivedKey);
                    $newBlob = "\x01" . $newSalt . $newNonce . $newCiphertext;

                    $newPrivatePem = self::PEM_PRIVATE_HEADER . "\n"
                        . chunk_split(base64_encode($newBlob), 64, "\n")
                        . self::PEM_PRIVATE_FOOTER . "\n";

                    $this->writeSecureFile($privatePath, $newPrivatePem);
                } finally {
                    sodium_memzero($newDerivedKey);
                }
            } finally {
                sodium_memzero($secretKey);
            }
        } finally {
            sodium_memzero($oldDerivedKey);
        }
    }

    /**
     * Ambil public.pem dari Redis (self-healing: otomatis baca ulang dari disk jika Redis restart).
     */
    public function getPublicKeyPem(): string
    {
        $cacheKey = config('sivalden.keys.public_cache_key');

        return Cache::rememberForever($cacheKey, function (): string {
            $publicPath = config('sivalden.keys.public_path');

            if (!is_file($publicPath) || !is_readable($publicPath)) {
                throw new RuntimeException('File public.pem tidak ditemukan. Jalankan php artisan sivalden:generate-keys terlebih dahulu.');
            }

            $pem = trim((string) file_get_contents($publicPath));
            if ($pem === '') {
                throw new RuntimeException('File public.pem kosong atau rusak.');
            }

            return $pem;
        });
    }

    /**
     * Hapus cache Redis lama agar sistem memuat public.pem terbaru setelah rotasi kunci.
     */
    public function refreshPublicKeyCache(): string
    {
        Cache::forget(config('sivalden.keys.public_cache_key'));

        return $this->getPublicKeyPem();
    }

    /**
     * Tandatangani digest (file_hash) menggunakan private.pem yang didekripsi di memori.
     *
     * @return string Signature Ed25519 dalam format 128 karakter hex huruf kecil.
     */
    public function signDigest(string $fileHash): string
    {
        $passphrase = (string) config('sivalden.keys.passphrase');
        if ($passphrase === '') {
            throw new RuntimeException('SIVALDEN_KEY_PASSPHRASE belum dikonfigurasi di .env.');
        }

        $privatePath = config('sivalden.keys.private_path');
        if (!is_file($privatePath) || !is_readable($privatePath)) {
            throw new RuntimeException('File private.pem tidak ditemukan di storage/app/keys/.');
        }

        $pemContent = (string) file_get_contents($privatePath);
        $base64Body = trim(str_replace(
            [self::PEM_PRIVATE_HEADER, self::PEM_PRIVATE_FOOTER, "\r", "\n"],
            '',
            $pemContent
        ));

        $blob = base64_decode($base64Body, true);
        $headerLength = 1 + SODIUM_CRYPTO_PWHASH_SALTBYTES + SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;

        if ($blob === false || strlen($blob) <= $headerLength || $blob[0] !== "\x01") {
            throw new RuntimeException('Format file private.pem tidak valid atau korup.');
        }

        $salt = substr($blob, 1, SODIUM_CRYPTO_PWHASH_SALTBYTES);
        $nonce = substr($blob, 1 + SODIUM_CRYPTO_PWHASH_SALTBYTES, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $ciphertext = substr($blob, $headerLength);

        $derivedKey = sodium_crypto_pwhash(
            SODIUM_CRYPTO_SECRETBOX_KEYBYTES,
            $passphrase,
            $salt,
            SODIUM_CRYPTO_PWHASH_OPSLIMIT_INTERACTIVE,
            SODIUM_CRYPTO_PWHASH_MEMLIMIT_INTERACTIVE,
            SODIUM_CRYPTO_PWHASH_ALG_ARGON2ID13
        );

        try {
            $secretKey = sodium_crypto_secretbox_open($ciphertext, $nonce, $derivedKey);
            if ($secretKey === false) {
                throw new RuntimeException('Gagal mendekripsi private.pem: passphrase salah atau file kunci telah dimodifikasi.');
            }

            try {
                $signatureBytes = sodium_crypto_sign_detached($fileHash, $secretKey);

                return bin2hex($signatureBytes);
            } finally {
                sodium_memzero($secretKey);
            }
        } finally {
            sodium_memzero($derivedKey);
        }
    }

    /**
     * Verifikasi signature Ed25519 terhadap digest (file_hash) menggunakan public.pem.
     */
    public function verifyDigest(string $fileHash, string $signatureHex): bool
    {
        if (!extension_loaded('sodium')) {
            throw new RuntimeException('Ekstensi PHP libsodium (ext-sodium) tidak tersedia.');
        }

        if ($fileHash === '' || strlen($signatureHex) !== 128 || !ctype_xdigit($signatureHex)) {
            return false;
        }

        $signatureBytes = hex2bin($signatureHex);
        if ($signatureBytes === false || strlen($signatureBytes) !== SODIUM_CRYPTO_SIGN_BYTES) {
            return false;
        }

        $publicPem = $this->getPublicKeyPem();
        $base64Body = trim(str_replace(
            [self::PEM_PUBLIC_HEADER, self::PEM_PUBLIC_FOOTER, "\r", "\n"],
            '',
            $publicPem
        ));

        $spkiDer = base64_decode($base64Body, true);
        $expectedHeader = hex2bin(self::ED25519_SPKI_HEADER_HEX);

        if (
            $spkiDer === false
            || $expectedHeader === false
            || strlen($spkiDer) !== (strlen($expectedHeader) + SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES)
            || !str_starts_with($spkiDer, $expectedHeader)
        ) {
            throw new RuntimeException('Format file public.pem tidak valid.');
        }

        $rawPublicKey = substr($spkiDer, strlen($expectedHeader), SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES);

        return sodium_crypto_sign_verify_detached($signatureBytes, $fileHash, $rawPublicKey);
    }

    private function writeSecureFile(string $path, string $content): void
    {
        if (file_put_contents($path, $content, LOCK_EX) === false) {
            throw new RuntimeException("Gagal menulis file kunci ke {$path}.");
        }

        @chmod($path, 0600);
    }
}