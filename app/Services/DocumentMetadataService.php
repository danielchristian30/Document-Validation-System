<?php

namespace App\Services;

use DOMDocument;
use DOMElement;
use DOMXPath;
use RuntimeException;
use ZipArchive;

class DocumentMetadataService
{
    private const OOXML_CUSTOM_PROPS_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/custom-properties';
    private const OOXML_VT_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes';
    private const OOXML_FMTID_CUSTOM = '{D5CDD505-2E9C-101B-9397-08002B2CF9AE}';

    /**
     * Sisipkan metadata penandatanganan digital ke dalam berkas (PDF, DOCX, XLSX)
     * tanpa mengubah konten teks kanonik yang di-hash.
     *
     * @param array{
     *   document_number: string,
     *   file_hash: string,
     *   file_signature: string,
     *   signed_at: string,
     *   signer: string,
     *   bidang: string,
     *   category: string
     * } $metadata
     */
    public function injectMetadata(string $absolutePath, string $extension, array $metadata): void
    {
        if (!is_file($absolutePath) || !is_writable($absolutePath)) {
            throw new RuntimeException('Berkas sementara tidak dapat ditulisi untuk penyisipan metadata.');
        }

        $ext = strtolower(trim($extension));

        match ($ext) {
            'pdf'         => $this->injectPdfMetadata($absolutePath, $metadata),
            'docx', 'xlsx' => $this->injectOoxmlMetadata($absolutePath, $metadata),
            'csv'         => null, // CSV dibiarkan murni agar tidak merusak struktur baris/kolom
            default       => throw new RuntimeException("Format .{$ext} tidak didukung untuk injeksi metadata."),
        };
    }

    /**
     * Ekstrak metadata SIVALDEN yang tertanam pada berkas (digunakan saat verifikasi publik).
     *
     * @return array<string, mixed>|null
     */
    public function extractEmbeddedMetadata(string $absolutePath, string $extension): ?array
    {
        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            return null;
        }

        $ext = strtolower(trim($extension));

        return match ($ext) {
            'pdf'          => $this->extractPdfMetadata($absolutePath),
            'docx', 'xlsx' => $this->extractOoxmlMetadata($absolutePath),
            default        => null,
        };
    }

    /**
     * @param array<string, string> $metadata
     */
    private function injectPdfMetadata(string $absolutePath, array $metadata): void
    {
        $payload = [
            'v'               => 1,
            'issuer'          => 'SIVALDEN - Diskominfos Kota Denpasar',
            'document_number' => $metadata['document_number'],
            'file_hash'       => $metadata['file_hash'],
            'file_signature'  => $metadata['file_signature'],
            'signed_at'       => $metadata['signed_at'],
            'signer'          => $metadata['signer'],
            'bidang'          => $metadata['bidang'],
            'category'        => $metadata['category'],
        ];

        $encoded = base64_encode((string) json_encode($payload, JSON_UNESCAPED_SLASHES));
        $markerLine = "\n%SIVALDEN-META:{$encoded}\n";

        $fp = fopen($absolutePath, 'ab');
        if ($fp === false) {
            throw new RuntimeException('Gagal membuka berkas PDF untuk penyisipan metadata.');
        }

        try {
            fwrite($fp, $markerLine);
        } finally {
            fclose($fp);
        }
    }

    /**
     * @return array<string, mixed>|null
     */
    private function extractPdfMetadata(string $absolutePath): ?array
    {
        $size = filesize($absolutePath);
        if ($size === false || $size === 0) {
            return null;
        }

        $readBytes = min($size, 4096);
        $fp = fopen($absolutePath, 'rb');
        if ($fp === false) {
            return null;
        }

        try {
            fseek($fp, -$readBytes, SEEK_END);
            $tail = (string) fread($fp, $readBytes);
        } finally {
            fclose($fp);
        }

        if (preg_match('/%SIVALDEN-META:([A-Za-z0-9+\/=]+)/', $tail, $matches)) {
            $decoded = base64_decode($matches[1], true);
            if ($decoded !== false) {
                $data = json_decode($decoded, true);
                if (is_array($data) && isset($data['document_number'])) {
                    return $data;
                }
            }
        }

        return null;
    }

    /**
     * Sisipkan metadata ke docProps/core.xml dan docProps/custom.xml pada arsip OOXML (.docx / .xlsx).
     *
     * @param array<string, string> $metadata
     */
    private function injectOoxmlMetadata(string $absolutePath, array $metadata): void
    {
        $zip = new ZipArchive();
        if ($zip->open($absolutePath) !== true) {
            throw new RuntimeException('Gagal membuka arsip OOXML untuk penyisipan metadata.');
        }

        try {
            // 1. Perbarui atau buat docProps/core.xml
            $coreXml = $zip->getFromName('docProps/core.xml');
            $hasCore = $coreXml !== false;

            if (!$hasCore) {
                $coreXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                    . '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
                    . 'xmlns:dc="http://purl.org/dc/elements/1.1/" '
                    . 'xmlns:dcterms="http://purl.org/dc/terms/" '
                    . 'xmlns:dcmitype="http://purl.org/dc/dcmitype/" '
                    . 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"/>';
            }

            $coreDom = $this->loadSafeXml($coreXml);
            $coreRoot = $coreDom->documentElement;
            if ($coreRoot instanceof DOMElement) {
                $this->setOrCreateXmlElement(
                    $coreDom,
                    $coreRoot,
                    'http://purl.org/dc/elements/1.1/',
                    'dc:identifier',
                    $metadata['document_number']
                );
                $this->setOrCreateXmlElement(
                    $coreDom,
                    $coreRoot,
                    'http://schemas.openxmlformats.org/package/2006/metadata/core-properties',
                    'cp:keywords',
                    "SIVALDEN;DOC_NO={$metadata['document_number']};SHA256={$metadata['file_hash']}"
                );
                $this->setOrCreateXmlElement(
                    $coreDom,
                    $coreRoot,
                    'http://purl.org/dc/elements/1.1/',
                    'dc:description',
                    "Dokumen ditandatangani secara elektronik oleh {$metadata['signer']} ({$metadata['bidang']}) pada {$metadata['signed_at']}. Nomor Dokumen: {$metadata['document_number']} | SHA-256: {$metadata['file_hash']}"
                );
            }

            $zip->addFromString('docProps/core.xml', (string) $coreDom->saveXML());

            // 2. Buat / perbarui docProps/custom.xml
            $customDom = new DOMDocument('1.0', 'UTF-8');
            $customDom->xmlStandalone = true;
            $propsRoot = $customDom->createElementNS(self::OOXML_CUSTOM_PROPS_NS, 'Properties');
            $propsRoot->setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:vt', self::OOXML_VT_NS);
            $customDom->appendChild($propsRoot);

            $customEntries = [
                'SIVALDEN_Issuer'         => 'SIVALDEN - Diskominfos Kota Denpasar',
                'SIVALDEN_DocumentNumber' => $metadata['document_number'],
                'SIVALDEN_CanonicalHash'  => $metadata['file_hash'],
                'SIVALDEN_Signature'      => $metadata['file_signature'],
                'SIVALDEN_SignedAt'       => $metadata['signed_at'],
                'SIVALDEN_Signer'         => $metadata['signer'],
                'SIVALDEN_Bidang'         => $metadata['bidang'],
                'SIVALDEN_Category'       => $metadata['category'],
            ];

            $pid = 2;
            foreach ($customEntries as $propName => $propValue) {
                $propEl = $customDom->createElementNS(self::OOXML_CUSTOM_PROPS_NS, 'property');
                $propEl->setAttribute('fmtid', self::OOXML_FMTID_CUSTOM);
                $propEl->setAttribute('pid', (string) $pid);
                $propEl->setAttribute('name', $propName);

                $valEl = $customDom->createElementNS(self::OOXML_VT_NS, 'vt:lpwstr');
                $valEl->appendChild($customDom->createTextNode($propValue));
                $propEl->appendChild($valEl);
                $propsRoot->appendChild($propEl);
                $pid++;
            }

            $zip->addFromString('docProps/custom.xml', (string) $customDom->saveXML());

            // 3. Pastikan [Content_Types].xml mendaftarkan custom.xml (dan core.xml jika baru dibuat)
            $this->ensureOoxmlContentTypes($zip, !$hasCore);

            // 4. Pastikan _rels/.rels mereferensikan docProps/custom.xml (dan core.xml jika baru dibuat)
            $this->ensureOoxmlRootRels($zip, !$hasCore);
        } finally {
            $zip->close();
        }
    }

    /**
     * @return array<string, mixed>|null
     */
    private function extractOoxmlMetadata(string $absolutePath): ?array
    {
        $zip = new ZipArchive();
        if ($zip->open($absolutePath) !== true) {
            return null;
        }

        try {
            $customXml = $zip->getFromName('docProps/custom.xml');
            if ($customXml !== false) {
                $dom = $this->loadSafeXml($customXml);
                $xpath = new DOMXPath($dom);
                $xpath->registerNamespace('c', self::OOXML_CUSTOM_PROPS_NS);
                $xpath->registerNamespace('vt', self::OOXML_VT_NS);

                $map = [];
                foreach ($xpath->query('//c:Properties/c:property') as $prop) {
                    if (!$prop instanceof DOMElement) {
                        continue;
                    }
                    $name = $prop->getAttribute('name');
                    $valNode = $xpath->query('./vt:lpwstr', $prop)->item(0);
                    if ($name !== '' && $valNode !== null) {
                        $map[$name] = $valNode->textContent;
                    }
                }

                if (isset($map['SIVALDEN_DocumentNumber']) && $map['SIVALDEN_DocumentNumber'] !== '') {
                    return [
                        'document_number' => $map['SIVALDEN_DocumentNumber'],
                        'file_hash'       => $map['SIVALDEN_CanonicalHash'] ?? null,
                        'file_signature'  => $map['SIVALDEN_Signature'] ?? null,
                        'signed_at'       => $map['SIVALDEN_SignedAt'] ?? null,
                        'signer'          => $map['SIVALDEN_Signer'] ?? null,
                    ];
                }
            }

            $coreXml = $zip->getFromName('docProps/core.xml');
            if ($coreXml !== false) {
                $dom = $this->loadSafeXml($coreXml);
                $xpath = new DOMXPath($dom);
                $xpath->registerNamespace('dc', 'http://purl.org/dc/elements/1.1/');
                $idNode = $xpath->query('//dc:identifier')->item(0);
                if (isset($map['SIVALDEN_DocumentNumber']) && $map['SIVALDEN_DocumentNumber'] !== '') {
                    return [
                        'document_number' => $map['SIVALDEN_DocumentNumber'],
                        'file_hash'       => $map['SIVALDEN_CanonicalHash'] ?? null,
                        'file_signature'  => $map['SIVALDEN_Signature'] ?? null,
                        'signed_at'       => $map['SIVALDEN_SignedAt'] ?? null,
                        'signer'          => $map['SIVALDEN_Signer'] ?? null,
                        'bidang'          => $map['SIVALDEN_Bidang'] ?? null,
                        'category'        => $map['SIVALDEN_Category'] ?? null,
                    ];
                }
            }

            return null;
        } catch (\Throwable) {
            return null;
        } finally {
            $zip->close();
        }
    }

    private function setOrCreateXmlElement(
        DOMDocument $dom,
        DOMElement $parent,
        string $namespaceUri,
        string $qualifiedName,
        string $value
    ): void {
        $localName = str_contains($qualifiedName, ':')
            ? explode(':', $qualifiedName, 2)[1]
            : $qualifiedName;

        $existing = $parent->getElementsByTagNameNS($namespaceUri, $localName)->item(0);
        if ($existing instanceof DOMElement) {
            while ($existing->firstChild !== null) {
                $existing->removeChild($existing->firstChild);
            }
            $existing->appendChild($dom->createTextNode($value));
            return;
        }

        $el = $dom->createElementNS($namespaceUri, $qualifiedName);
        $el->appendChild($dom->createTextNode($value));
        $parent->appendChild($el);
    }

    private function ensureOoxmlContentTypes(ZipArchive $zip, bool $includeCore): void
    {
        $ctXml = $zip->getFromName('[Content_Types].xml');
        if ($ctXml === false) {
            return;
        }

        $dom = $this->loadSafeXml($ctXml);
        $root = $dom->documentElement;
        if (!$root instanceof DOMElement) {
            return;
        }

        $xpath = new DOMXPath($dom);
        $xpath->registerNamespace('ct', 'http://schemas.openxmlformats.org/package/2006/content-types');

        $overrides = [
            '/docProps/custom.xml' => 'application/vnd.openxmlformats-officedocument.custom-properties+xml',
        ];
        if ($includeCore) {
            $overrides['/docProps/core.xml'] = 'application/vnd.openxmlformats-package.core-properties+xml';
        }

        foreach ($overrides as $partName => $contentType) {
            $exists = $xpath->query("//ct:Override[@PartName='{$partName}']")->length > 0;
            if (!$exists) {
                $overrideEl = $dom->createElementNS(
                    'http://schemas.openxmlformats.org/package/2006/content-types',
                    'Override'
                );
                $overrideEl->setAttribute('PartName', $partName);
                $overrideEl->setAttribute('ContentType', $contentType);
                $root->appendChild($overrideEl);
            }
        }

        $zip->addFromString('[Content_Types].xml', (string) $dom->saveXML());
    }

    private function ensureOoxmlRootRels(ZipArchive $zip, bool $includeCore): void
    {
        $relsXml = $zip->getFromName('_rels/.rels');
        if ($relsXml === false) {
            return;
        }

        $dom = $this->loadSafeXml($relsXml);
        $root = $dom->documentElement;
        if (!$root instanceof DOMElement) {
            return;
        }

        $xpath = new DOMXPath($dom);
        $xpath->registerNamespace('r', 'http://schemas.openxmlformats.org/package/2006/relationships');

        $targets = [
            [
                'id'     => 'rIdSivaldenCustomProps',
                'type'   => 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties',
                'target' => 'docProps/custom.xml',
            ],
        ];

        if ($includeCore) {
            $targets[] = [
                'id'     => 'rIdSivaldenCoreProps',
                'type'   => 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
                'target' => 'docProps/core.xml',
            ];
        }

        foreach ($targets as $item) {
            $exists = $xpath->query("//r:Relationship[@Target='{$item['target']}' or @Target='/{$item['target']}']")->length > 0;
            if (!$exists) {
                $relEl = $dom->createElementNS(
                    'http://schemas.openxmlformats.org/package/2006/relationships',
                    'Relationship'
                );
                $relEl->setAttribute('Id', $item['id']);
                $relEl->setAttribute('Type', $item['type']);
                $relEl->setAttribute('Target', $item['target']);
                $root->appendChild($relEl);
            }
        }

        $zip->addFromString('_rels/.rels', (string) $dom->saveXML());
    }

    private function loadSafeXml(string $xmlContent): DOMDocument
    {
        $dom = new DOMDocument('1.0', 'UTF-8');
        $loaded = @$dom->loadXML($xmlContent, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        if (!$loaded) {
            throw new RuntimeException('Gagal membaca struktur XML metadata dokumen.');
        }
        return $dom;
    }
}