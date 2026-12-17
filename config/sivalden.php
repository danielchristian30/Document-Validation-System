<?php

return [
    'keys' => [
        'directory'        => storage_path('app/keys'),
        'private_path'     => storage_path('app/keys/private.pem'),
        'public_path'      => storage_path('app/keys/public.pem'),
        'passphrase'       => env('SIVALDEN_KEY_PASSPHRASE'),
        'public_cache_key' => 'sivalden:ed25519:public_key_pem',
    ],

    'signed_file_ttl_hours' => (int) env('SIVALDEN_SIGNED_TTL_HOURS', 72),
];