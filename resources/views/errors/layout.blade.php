<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('code') - @yield('title') | SIVALDEN</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            background: #F5F5F5;
            color: #262626;
            font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-font-smoothing: antialiased;
        }
        .navbar {
            width: 100%;
            background: #FFFFFF;
            border-bottom: 1px solid #E5E7EB;
        }
        .navbar-inner {
            max-width: 1280px;
            margin: 0 auto;
            padding: 16px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 12px;
            text-decoration: none;
            color: inherit;
        }
        .brand-icon {
            width: 38px;
            height: 38px;
            border-radius: 8px;
            background: #8B0F14;
            color: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 14px;
            letter-spacing: -0.02em;
        }
        .brand-name {
            font-weight: 800;
            font-size: 16px;
            letter-spacing: -0.02em;
            color: #262626;
        }
        .brand-sub {
            font-size: 12px;
            color: #7F8C8D;
        }
        .nav-links {
            display: flex;
            align-items: center;
            gap: 20px;
        }
        .nav-link {
            font-size: 14px;
            font-weight: 600;
            color: #262626;
            text-decoration: none;
        }
        .nav-link:hover { color: #8B0F14; }

        .main {
            position: relative;
            flex: 1;
            display: flex;
            align-items: center;
            background: #FFFFFF;
            border-bottom: 1px solid #E5E7EB;
        }
        .accent-strip {
            position: absolute;
            top: 0;
            bottom: 0;
            left: 0;
            width: 6px;
            background: #8B0F14;
        }
        .container {
            width: 100%;
            max-width: 1024px;
            margin: 0 auto;
            padding: 80px 24px;
        }
        @media (min-width: 640px) {
            .container { padding: 112px 32px; }
        }
        .code-display {
            font-size: 72px;
            font-weight: 800;
            line-height: 1;
            letter-spacing: -0.04em;
            color: rgba(38, 38, 38, 0.85);
            user-select: none;
        }
        @media (min-width: 640px) { .code-display { font-size: 96px; } }
        @media (min-width: 1024px) { .code-display { font-size: 136px; } }
        .desc {
            margin-top: 24px;
            max-width: 576px;
            font-size: 17px;
            line-height: 1.65;
            color: #7F8C8D;
        }
        .actions {
            margin-top: 40px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 14px;
        }
        .btn-primary {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: #8B0F14;
            color: #FFFFFF;
            border: none;
            border-radius: 8px;
            padding: 14px 28px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            transition: background 0.15s ease;
        }
        .btn-primary:hover { background: #6B0A0F; }
        .btn-secondary {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: #FFFFFF;
            color: #262626;
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            padding: 14px 28px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
        }
        .btn-secondary:hover { background: #F5F5F5; }

        .footer {
            background: #F5F5F5;
            padding: 28px 24px;
        }
        .footer-inner {
            max-width: 1280px;
            margin: 0 auto;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            font-size: 13px;
            color: #7F8C8D;
        }
    </style>
</head>
<body>
    <header class="navbar">
        <div class="navbar-inner">
            <a href="/" class="brand">
                <div class="brand-icon">SV</div>
                <div>
                    <div class="brand-name">SIVALDEN</div>
                    <div class="brand-sub">Pemerintah Kota Denpasar</div>
                </div>
            </a>
            <nav class="nav-links">
                <a href="/" class="nav-link">Beranda</a>
                <a href="/validasi" class="nav-link">Validasi Dokumen</a>
            </nav>
        </div>
    </header>

    <main class="main">
        <div class="accent-strip"></div>
        <div class="container">
            <h1 class="code-display">@yield('code')</h1>
            <p class="desc">@yield('message')</p>
            <div class="actions">
                <button type="button" class="btn-primary" onclick="window.location.reload()">
                    Muat Ulang Halaman
                </button>
                <a href="/" class="btn-secondary">Kembali ke Beranda</a>
            </div>
        </div>
    </main>

    <footer class="footer">
        <div class="footer-inner">
            <span>&copy; {{ date('Y') }} SIVALDEN &middot; Dinas Komunikasi, Informatika dan Statistik Kota Denpasar</span>
            <span>Layanan Validasi Dokumen Resmi Pemerintah Kota Denpasar</span>
        </div>
    </footer>
</body>
</html>