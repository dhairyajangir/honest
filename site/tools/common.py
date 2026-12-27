import json, html
SITE = "https://beinghonest.here"
MAC = "https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-arm64.dmg"
WIN = "https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2.Setup.exe"
LINUX = "https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-x64.AppImage"
ISSUES = "https://github.com/dhairyajangir/honest/issues"
TODAY = "2026-12-26"
FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Instrument+Serif:ital@1&family=Geist:wght@400..900&family=Geist+Mono:wght@400..700&display=swap"
CSS_V = "22"

def esc(s): return html.escape(s, quote=True)

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + '</script>'

def faq_ld(faqs):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]}

def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (n, u) in enumerate(items)]}

ORG = {"@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", "name": "HONEST",
       "url": SITE + "/", "logo": SITE + "/assets/logo.png",
       "sameAs": ["https://github.com/dhairyajangir/honest", "https://github.com/dhairyajangir/honest-releases"]}
WEBSITE = {"@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/", "name": "HONEST",
           "publisher": {"@id": SITE + "/#org"}, "inLanguage": "en"}

def head(title, desc, path, extra_ld=(), og_type="website", noindex=False, canonical=True):
    url = SITE + path
    robots = '<meta name="robots" content="noindex, nofollow">' if noindex else '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
{robots}
<meta name="theme-color" content="#090909">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="HONEST">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{SITE}/assets/og-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="HONEST, an AI meeting copilot and teleprompter for macOS, Windows, and Linux">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{SITE}/assets/og-card.png">
<meta name="twitter:image:alt" content="HONEST, an AI meeting copilot and teleprompter for macOS, Windows, and Linux">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="/style.css?v={CSS_V}">
{chr(10).join(ld(x) for x in extra_ld)}
</head>
'''

NAV = '''<header class="nav">
  <a class="logo" href="/" aria-label="HONEST home"><img src="/assets/logo.svg" alt="HONEST" width="160" height="56"></a>
  <nav class="nav-links" aria-label="Main">
    <a href="/#features">Features</a>
    <a href="/use-cases">Use cases</a>
    <a href="/compare">Compare</a>
    <a href="https://github.com/dhairyajangir/honest" target="_blank" rel="noopener">GitHub</a>
    <a class="nav-cta" href="/#download">Download</a>
  </nav>
</header>'''

def footer(cta=True):
    c = ''
    if cta:
        c = '''<div class="foot-cta">
      <h2>Ready when your next meeting is.</h2>
      <p>Download HONEST for free. MIT licensed, BYOK or Local AI.</p>
      <div class="downloads">
        <a class="download" data-platform="mac" href="%s"><span><small>Download for</small><strong>macOS</strong></span></a>
        <a class="download" data-platform="windows" href="%s"><span><small>Download for</small><strong>Windows</strong></span></a>
        <a class="download" data-platform="linux" href="%s"><span><small>Download for</small><strong>Linux</strong></span></a>
      </div>
    </div>''' % (MAC, WIN, LINUX)
    return f'''<footer id="about">
  {c}
  <div class="footer-links">
    <div>
      <h3>Product</h3>
      <a href="/#features">Features</a>
      <a href="/use-cases">Use cases</a>
      <a href="/compare">HONEST vs alternatives</a>
      <a href="/#faq">FAQ</a>
    </div>
    <div>
      <h3>Download</h3>
      <a data-platform="mac" href="{MAC}">macOS (Apple Silicon)</a>
      <a data-platform="windows" href="{WIN}">Windows (x64)</a>
      <a data-platform="linux" href="{LINUX}">Linux (x64 AppImage)</a>
      <a href="/install.sh" download>macOS CLI installer</a>
      <a href="/install.ps1" download>Windows CLI installer</a>
      <a href="/install-linux.sh" download>Linux CLI installer</a>
    </div>
    <div>
      <h3>Legal &amp; support</h3>
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms of use</a>
      <a href="/legal">Legal &amp; license</a>
      <a href="{ISSUES}">GitHub Issues</a>
    </div>
  </div>
  <div class="footer-meta"><span>&copy; 2026 HONEST.</span><span>Honestly, it's just AI.</span></div>
</footer>
<script src="/script.js?v=10" defer></script>
<script src="/pageview.js?v=1" defer></script>
</body>
</html>
'''

def faq_html(faqs):
    out = '<div class="faq-list">'
    for q, a in faqs:
        out += f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>'
    return out + '</div>'

def breadcrumb_html(items):
    parts = []
    for i, (n, u) in enumerate(items):
        parts.append(f'<a href="{u}">{esc(n)}</a>' if i < len(items) - 1 else f'<span aria-current="page">{esc(n)}</span>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + ' / '.join(parts) + '</nav>'

DISCLAIMER = ("HONEST is a general-purpose productivity tool. Follow the rules of your employer, school, exam board, "
              "and anyone you are meeting with. Do not use it where AI help is not allowed.")
