import re, os, shutil, urllib.parse, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
import home, pages

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "orig")      # pristine copies of the live site files
OUT = os.environ.get("HONEST_SITE_OUT") or os.path.join(ROOT, "public")

def dec(x):
    k = int(x[:2], 16); return ''.join(chr(int(x[i:i+2], 16) ^ k) for i in range(2, len(x), 2))

def clean_emails(h):
    def a_repl(m):
        target = dec(m.group(1))
        return 'href="mailto:' + urllib.parse.quote(target, safe="@?=&%/,") + '"'
    h = re.sub(r'href="/cdn-cgi/l/email-protection#([0-9a-f]+)"', a_repl, h)
    h = re.sub(r'<span class="__cf_email__"[^>]*>\[email&#160;protected\]</span>', 'hello@beinghonest.here', h)
    h = re.sub(r'\[email&#160;protected\]', 'hello@beinghonest.here', h)
    h = re.sub(r'<script data-cfasync="false" src="/cdn-cgi/scripts/[^"]+"></script>', '', h)
    return h

def legal(fname, path, title, desc):
    h = open(os.path.join(SRC, fname)).read()
    h = clean_emails(h)
    m = re.search(r'<main class="legal-page">(.*?)</main>', h, re.S)
    main = m.group(1)
    main = main.replace('href="./index.html"', 'href="/"').replace('href="./legal.html"', 'href="/legal"').replace('href="./terms.html"', 'href="/terms"').replace('href="./privacy.html"', 'href="/privacy"')
    if fname == "terms.html":
        old = "fees already paid for the current billing period are non-refundable except where required by applicable law."
        new = "you may request a refund by emailing hello@beinghonest.here within 7 days of purchase, and we will refund you. After that window, fees already paid for the current billing period are non-refundable except where required by applicable law."
        assert old in main
        main = main.replace(old, new)
    crumbs = [("Home", "/"), (title.split(" |")[0], path)]
    page = head(title, desc, path, [crumbs_ld(crumbs)]) + f'<body>\n{NAV}\n<main class="legal-page">{main}</main>\n{footer(cta=False)}'
    return page

def success():
    h = open(os.path.join(SRC, "success.html")).read()
    h = clean_emails(h)
    css = re.search(r'<style>(.*?)</style>', h, re.S).group(1)
    js = re.search(r'<script>(.*?)</script>', h, re.S).group(1)
    js = js.replace("./index.html#pricing", "/#pricing").replace("'./index.html'", "'/'")
    open(os.path.join(OUT, "success.js"), "w").write(js)
    body = re.search(r'<body>(.*?)<script>', h, re.S).group(1)
    body = body.replace('href="./index.html"', 'href="/"').replace(' style="font-size: clamp(32px, 5vw, 52px); margin: 12px 0;"', ' class="success-title"')
    page = head("Checkout status | HONEST", "Checkout status for your HONEST subscription.", "/success", noindex=True) + "<body>" + body + '<script src="/success.js?v=2"></script>\n</body>\n</html>\n'
    return page, css

def w(path, content):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(content)

if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
w("index.html", home.build())
w("compare.html", pages.compare())
w("use-cases.html", pages.hub())
for s in pages.UC: w(f"use-cases/{s}.html", pages.uc_page(s))
w("404.html", pages.notfound())
w("privacy.html", legal("privacy.html", "/privacy", "Privacy Policy | HONEST", "How HONEST handles your data: on-demand screenshots, local settings, billing records and website analytics."))
w("terms.html", legal("terms.html", "/terms", "Terms of Use | HONEST", "Terms of use for HONEST subscriptions, acceptable use, refunds and limits of liability."))
w("legal.html", legal("legal.html", "/legal", "Legal & End-User License Agreement | HONEST", "End-user license agreement and third-party notices for the HONEST desktop apps and cloud proxy."))
succ, succ_css = success()
w("success.html", succ)

# static assets
for f in ["favicon.svg", "favicon.png", "favicon.ico", "install.sh", "install.ps1", "latest.json", "ascii-waves.js"]:
    shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))
shutil.copytree(os.path.join(SRC, "assets"), os.path.join(OUT, "assets"))
# css + js
css = open(os.path.join(ROOT, "extra.css")).read()
base = open(os.path.join(SRC, "style.css")).read().replace("var(--bg-base)", "var(--bg)")
open(os.path.join(OUT, "style.css"), "w").write(base + "\n" + css + "\n" + succ_css + "\n")
shutil.copy(os.path.join(ROOT, "script.new.js"), os.path.join(OUT, "script.js"))
# text files
w("robots.txt", open(os.path.join(ROOT, "robots.txt")).read())
urls = ["/", "/use-cases", "/use-cases/sales-calls", "/use-cases/teleprompter-app-mac-windows", "/use-cases/non-native-english-speakers",
        "/use-cases/interview-practice", "/use-cases/explain-my-screen", "/compare", "/privacy", "/terms", "/legal"]
pri = {"/": "1.0", "/compare": "0.9", "/use-cases": "0.8"}
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for u in urls:
    p = pri.get(u, "0.7" if u.startswith("/use-cases/") else "0.3")
    sm += f'  <url>\n    <loc>{SITE}{u if u != "/" else "/"}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <priority>{p}</priority>\n  </url>\n'
sm += '</urlset>\n'
w("sitemap.xml", sm)
w("llms.txt", open(os.path.join(ROOT, "llms.txt")).read())
w("_headers", open(os.path.join(ROOT, "_headers")).read())
w("_redirects", open(os.path.join(ROOT, "_redirects")).read())
w(".well-known/security.txt", open(os.path.join(ROOT, "security.txt")).read())
print("built", sum(len(f) for _, _, f in os.walk(OUT)), "files")
