from common import *

TITLE = "HONEST: AI Meeting Copilot & Teleprompter for Mac and Windows"
DESC = "HONEST is a private AI meeting copilot and teleprompter for Mac and Windows. One shortcut turns your screen into an answer. Plans from $9/mo, 7-day refund."

FAQS = [
 ("What is HONEST?", "HONEST is a desktop AI meeting copilot and teleprompter for macOS and Windows. Press one shortcut (Cmd+Enter on Mac, Ctrl+Enter on Windows) to capture your screen, read it on your device, and get a fast AI answer in a small overlay. A built-in teleprompter keeps your talking points at eye level."),
 ("Which platforms does HONEST support?", "macOS on Apple Silicon and Windows on x64. Both are native desktop apps, so there is no browser extension or meeting bot to install."),
 ("How much does HONEST cost?", "Starter is $9 per month with 150 AI requests per month. Pro is $24 per month with 1,000 requests per month, priority models, Auto-Write and session memory. Custom plans are available by email. Payments are handled by Dodo Payments, and you can cancel before your next renewal."),
 ("Is HONEST free to download?", "Yes. The app is free to download. You need an active Starter or Pro plan to use the bundled AI, which means no API keys to set up."),
 ("Is there a refund policy?", "Yes. If HONEST is not right for you, email hello@beinghonest.here within 7 days of purchase and you will get a refund."),
 ("How private is HONEST?", "HONEST does not record your screen continuously. It captures a single screenshot only when you press the shortcut. Text is read on your device where the operating system supports it, and only the prompt you start is sent through our encrypted proxy to an AI provider. We do not sell your prompts or screen content. Settings stay on your computer, and Emergency Erase wipes them in one shortcut."),
 ("How is HONEST different from Otter, Fireflies or Granola?", "Those tools are meeting note-takers that transcribe calls. HONEST is built around on-demand help: you choose when to capture your screen, you get an answer, and you can read from a teleprompter. It does not send a bot into your call and does not record your screen in the background. If you need full transcripts, a note-taker is the better fit, and some people use both."),
 ("How does HONEST compare on price?", "HONEST Starter at $9 per month is lower than the entry paid plans we checked on Dec 7, 2026: Cluely Pro, Final Round AI Pro, Otter Pro, Fireflies Pro and Granola Business. Otter's first-year annual promotion ($8.49 per month) is the one listed price we found that is lower. Some tools include more usage or different features, so we list every price and source on our comparison page."),
 ("Will HONEST show up when I share my screen?", "The overlay is designed to stay out of screen-share capture, so private notes and teleprompter text do not appear on a shared screen. Please use HONEST in line with your employer, school, exam and meeting rules."),
 ("Can I use HONEST for exams or to deceive an interviewer?", "No. HONEST does not endorse that. It is built for legitimate work such as preparing for meetings, presenting, recording videos and practising interviews. You are responsible for following the rules that apply to you. See our Terms of use."),
 ("Does HONEST work offline?", "Parts of it do. On-device text recognition and local AI mode run on your hardware. The bundled cloud AI needs an internet connection."),
]

def build():
    ld_app = {"@context": "https://schema.org", "@type": "SoftwareApplication", "@id": SITE + "/#app", "name": "HONEST",
        "alternateName": "HONEST AI meeting copilot", "operatingSystem": "macOS, Windows",
        "applicationCategory": "BusinessApplication", "applicationSubCategory": "AI meeting copilot and teleprompter",
        "url": SITE + "/", "downloadUrl": SITE + "/#download", "screenshot": SITE + "/assets/og-card.png",
        "description": "HONEST is a private desktop AI meeting copilot and teleprompter for macOS and Windows with one-shortcut screen-to-answer, a top-aligned teleprompter and bundled AI.",
        "featureList": ["One-shortcut screen capture and AI answer", "Top-aligned teleprompter", "On-device text recognition", "Bundled AI with no API key setup", "Native macOS (Apple Silicon) and Windows (x64) app", "Emergency Erase of local data"],
        "publisher": {"@id": SITE + "/#org"},
        "offers": [
          {"@type": "Offer", "name": "Starter", "price": "9.00", "priceCurrency": "USD", "url": SITE + "/#pricing", "availability": "https://schema.org/InStock",
           "description": "150 AI requests per month", "priceSpecification": {"@type": "UnitPriceSpecification", "price": "9.00", "priceCurrency": "USD", "unitText": "MONTH", "billingDuration": 1, "billingIncrement": 1}},
          {"@type": "Offer", "name": "Pro", "price": "24.00", "priceCurrency": "USD", "url": SITE + "/#pricing", "availability": "https://schema.org/InStock",
           "description": "1,000 AI requests per month with priority models", "priceSpecification": {"@type": "UnitPriceSpecification", "price": "24.00", "priceCurrency": "USD", "unitText": "MONTH", "billingDuration": 1, "billingIncrement": 1}}]}
    h = head(TITLE, DESC, "/", [ORG, WEBSITE, ld_app, faq_ld(FAQS)])
    body = f'''<body>
<div class="hero-stage" data-ascii-waves>
{NAV}
<div class="hero-main">
<section class="hero" id="download">
  <p class="eyebrow">AI meeting copilot &amp; teleprompter &middot; macOS &amp; Windows</p>
  <h1>An AI copilot for<br>your meetings,<br><span>honestly.</span></h1>
  <p class="subtitle">HONEST turns your screen into a fast answer with one shortcut, and keeps answers and talking points near your camera with a built-in teleprompter. Private by design, and built to be the most honest copilot you can run.</p>
  <div class="downloads">
    <a class="download" data-platform="mac" href="{MAC}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.1 12.3c0-2 1.6-3 1.7-3.1-1-1.5-2.6-1.7-3.1-1.7-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.8-2.7-.8-1.4 0-2.7.8-3.4 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.5 2 2.6 2 1-.1 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2 .8-1.2 1.1-2.3 1.1-2.4-.1 0-2-.8-2-3.5zM14.8 6.1c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2.1-.5 2.7-1.3z"/></svg>
      <span><small>Download for</small><strong>macOS</strong></span>
    </a>
    <a class="download" data-platform="windows" href="{WIN}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 1h10v10H1zM13 1h10v10H13zM1 13h10v10H1zM13 13h10v10H13z"/></svg>
      <span><small>Download for</small><strong>Windows</strong></span>
    </a>
  </div>
  <p class="cta-sub"><a class="source" href="#pricing">See plans from $9/mo</a> &middot; 7-day refund &middot; no API keys to set up</p>
  <div class="cli-wrap">
    <div class="cli-tabs" role="tablist" aria-label="CLI installer platform">
      <button type="button" class="cli-tab active" data-cli-tab="mac" role="tab" aria-selected="true">macOS</button>
      <button type="button" class="cli-tab" data-cli-tab="windows" role="tab" aria-selected="false">Windows</button>
    </div>
    <button type="button" class="brew-cmd" data-copy-brew aria-label="Copy terminal install command">
      <code data-cli-code>curl -fsSL https://beinghonest.here/install.sh | sh</code>
      <span class="brew-copy">Copy</span>
    </button>
  </div>
  <p id="status" role="status" aria-live="polite"></p>
</section>
</div>
</div>
<main id="content">
<section class="section" id="what-is-honest">
  <div class="wrap">
    <p class="eyebrow">What is HONEST</p>
    <h2>A private AI copilot for the moments that matter</h2>
    <p class="answer"><strong>HONEST is a desktop AI meeting copilot and teleprompter for macOS and Windows.</strong> Press one shortcut to capture your screen, read it on your device, and get a quick AI answer in a small private overlay. A built-in teleprompter scrolls answers and talking points near your camera, so you can keep your eyes up. There is no meeting bot, no continuous screen recording and no API key to configure.</p>
    <ul class="facts">
      <li><strong>Platforms</strong> macOS (Apple Silicon) and Windows (x64)</li>
      <li><strong>Price</strong> From $9/month. 7-day refund</li>
      <li><strong>Privacy</strong> On-demand capture only. We do not sell your prompts</li>
      <li><strong>Setup</strong> Download, enter your license key, press the shortcut</li>
    </ul>
  </div>
</section>

<section class="section" id="features">
  <div class="wrap">
    <p class="eyebrow">Features</p>
    <h2>Built for speed, built to stay out of your way</h2>
    <div class="cards">
      <article class="card"><h3>One shortcut, one answer</h3><p>Press Cmd+Enter (Ctrl+Enter on Windows) to capture what is on your screen and get an answer in seconds. Text is read on your device first, so only what you send leaves your computer.</p></article>
      <article class="card"><h3>A teleprompter that keeps your eyes up</h3><p>A top-aligned teleprompter scrolls answers and talking points near your camera, with play, pause, speed from 0.75x to 2.5x and replay. It helps you keep eye contact in presentations and webinars.</p></article>
      <article class="card"><h3>Private overlay</h3><p>A low-contrast floating window that stays out of the Dock and app switcher and is designed to stay out of screen-share capture. Your notes stay yours.</p></article>
      <article class="card"><h3>No API keys, no setup</h3><p>Bundled AI is included in every plan. Bring your own provider keys only if you want to. Local AI mode runs on your hardware.</p></article>
      <article class="card"><h3>Native on Mac and Windows</h3><p>A real desktop app for Apple Silicon Macs and Windows x64 PCs, with one-click in-app updates and CLI installers for both.</p></article>
      <article class="card"><h3>Erase in one shortcut</h3><p>Emergency Erase (Cmd+Shift+E, or Ctrl+Shift+E on Windows) wipes local settings, keys and history and quits the app.</p></article>
    </div>
  </div>
</section>

<section class="section" id="how-it-works">
  <div class="wrap">
    <p class="eyebrow">How it works</p>
    <h2>From screen to answer in three steps</h2>
    <ol class="steps">
      <li><h3>Install</h3><p>Download HONEST for macOS or Windows, or run the one-line installer. Paste your license key after you pick a plan.</p></li>
      <li><h3>Capture</h3><p>Press the shortcut when you want help. HONEST takes one screenshot and reads the text on your device.</p></li>
      <li><h3>Answer or present</h3><p>Read the answer in the overlay, or send it to the teleprompter and speak with your eyes on the camera.</p></li>
    </ol>
  </div>
</section>

<section class="section" id="use-cases">
  <div class="wrap">
    <p class="eyebrow">Use cases</p>
    <h2>What people use HONEST for</h2>
    <div class="cards">
      <a class="card link-card" href="/use-cases/sales-calls"><h3>Sales calls &amp; client meetings</h3><p>Keep talking points and quick answers one shortcut away.</p></a>
      <a class="card link-card" href="/use-cases/teleprompter-app-mac-windows"><h3>Presentations, webinars &amp; videos</h3><p>A teleprompter for Mac and Windows that sits by your camera.</p></a>
      <a class="card link-card" href="/use-cases/non-native-english-speakers"><h3>Non-native English speakers</h3><p>Rephrase, draft and check your wording before you speak.</p></a>
      <a class="card link-card" href="/use-cases/interview-practice"><h3>Interview preparation</h3><p>Practise answers out loud and build your own talking points.</p></a>
      <a class="card link-card" href="/use-cases/explain-my-screen"><h3>Understand anything on your screen</h3><p>Ask for a plain-language explanation of dense content, on demand.</p></a>
    </div>
    <p class="more"><a class="source" href="/use-cases">See all use cases</a></p>
  </div>
</section>

<section class="pricing" id="pricing">
  <div class="pricing-header">
    <p class="eyebrow">Plans &amp; usage</p>
    <h2>Simple pricing.<br><span>Starting at $9/mo.</span></h2>
    <p class="pricing-sub">Bundled AI is included, so there are no API keys to configure. Every plan unlocks macOS and Windows. One request is one AI answer. Cancel before your next renewal, and get a refund within 7 days of purchase.</p>
  </div>
  <div class="pricing-grid">
    <article class="plan-card">
      <div class="plan-meta"><span class="plan-tier">01 / Starter</span><span class="plan-quota">150 requests / mo</span></div>
      <div class="plan-price"><strong>$9</strong><span>/ month</span></div>
      <p class="plan-cap">For light daily use and one-shot answers.</p>
      <ul>
        <li>One-shortcut screen capture and answer</li>
        <li>Top-aligned teleprompter</li>
        <li>Bundled AI, zero API setup</li>
        <li>macOS and Windows desktop app</li>
      </ul>
      <button type="button" class="plan-btn" data-checkout="starter">Get Starter</button>
      <p class="plan-msg" aria-live="polite"></p>
    </article>
    <article class="plan-card featured">
      <div class="plan-meta"><span class="plan-tier">02 / Pro</span><span class="plan-quota">1,000 requests / mo</span></div>
      <div class="plan-price"><strong>$24</strong><span>/ month</span></div>
      <p class="plan-cap">For daily meetings, presenting and heavier use.</p>
      <ul>
        <li>Everything in Starter</li>
        <li>Priority reasoning and vision models</li>
        <li>Auto-Write into the active field</li>
        <li>Session memory and instant updates</li>
      </ul>
      <button type="button" class="plan-btn primary" data-checkout="pro">Get Pro</button>
      <p class="plan-msg" aria-live="polite"></p>
    </article>
    <article class="plan-card">
      <div class="plan-meta"><span class="plan-tier">03 / Special</span><span class="plan-quota">Custom</span></div>
      <div class="plan-price"><strong>Custom</strong></div>
      <p class="plan-cap">Custom caps, team seats and feature requests.</p>
      <ul>
        <li>Higher monthly caps</li>
        <li>Custom prompts and requested features</li>
        <li>Multi-device and team licensing</li>
        <li>Direct email support and invoicing</li>
      </ul>
      <a class="plan-btn" href="mailto:hello@beinghonest.here?subject=HONEST%20Special%20Plan%20%2F%20Feature%20Request&amp;body=Hi%20HONEST%20team%2C%0A%0AI%27d%20like%20to%20request%20a%20custom%20plan%20or%20feature%20for%20HONEST%3A%0A-%20Estimated%20monthly%20usage%3A%20%0A-%20Requested%20features%3A%20">Request a special plan</a>
      <p class="plan-msg" aria-live="polite"></p>
    </article>
  </div>
  <p id="checkout-status" class="checkout-status" role="status" aria-live="polite"></p>
  <p class="price-note">Prices in US dollars. Payments are processed by Dodo Payments, our merchant of record, and taxes are added where required. Compare with other tools on our <a href="/compare">comparison page</a> (prices checked Dec 7, 2026).</p>
</section>

<section class="section" id="trust">
  <div class="wrap">
    <p class="eyebrow">Trust</p>
    <h2>Private by design, honest about the details</h2>
    <div class="cards">
      <article class="card"><h3>No continuous screen recording</h3><p>HONEST captures one screenshot only when you press the shortcut. There is no always-on screen recording.</p></article>
      <article class="card"><h3>We do not sell your data</h3><p>Prompts and screen content are not sold. Settings and history stay on your computer. Read the <a href="/privacy">privacy policy</a>.</p></article>
      <article class="card"><h3>7-day refund</h3><p>Not for you? Email <a href="mailto:hello@beinghonest.here?subject=HONEST%20refund%20request">hello@beinghonest.here</a> within 7 days of purchase for a refund.</p></article>
      <article class="card"><h3>Secure payments</h3><p>Card details go to Dodo Payments, our merchant of record. HONEST never sees or stores your full card number.</p></article>
      <article class="card"><h3>Use it responsibly</h3><p>{DISCLAIMER} See the <a href="/terms">terms of use</a>.</p></article>
      <article class="card"><h3>Real support</h3><p>Questions or problems? Email <a href="mailto:hello@beinghonest.here?subject=HONEST%20Support">hello@beinghonest.here</a> and a person replies.</p></article>
    </div>
  </div>
</section>

<section class="section" id="compare">
  <div class="wrap">
    <p class="eyebrow">Compared with alternatives</p>
    <h2>Where HONEST fits</h2>
    <p class="answer">HONEST's $9 Starter plan is lower than the standard paid entry price of every AI meeting and interview tool we checked, apart from one first-year annual promotion, and it is a different kind of tool from note-takers. Here is the short version. The <a href="/compare">full comparison</a> lists each price with its source and date.</p>
    <div class="table-wrap"><table class="compare">
      <thead><tr><th scope="col">Tool</th><th scope="col">Paid entry plan shown on its pricing page</th><th scope="col">What it is</th></tr></thead>
      <tbody>
        <tr class="us"><th scope="row">HONEST</th><td>$9/mo Starter (150 requests)</td><td>On-demand AI copilot and teleprompter for Mac and Windows</td></tr>
        <tr><th scope="row">Cluely</th><td>$24.99/mo Pro, billed yearly</td><td>AI assistant with meeting notes</td></tr>
        <tr><th scope="row">Final Round AI</th><td>From $25/mo Pro</td><td>Interview copilot and practice</td></tr>
        <tr><th scope="row">Otter</th><td>$16.99/mo Pro, billed monthly ($8.49/mo first-year annual promo)</td><td>Meeting transcription and notes</td></tr>
        <tr><th scope="row">Fireflies</th><td>$18/mo Pro, billed monthly</td><td>Meeting transcription and notes</td></tr>
        <tr><th scope="row">Granola</th><td>$14/user/mo Business</td><td>Bot-free meeting notes</td></tr>
      </tbody>
    </table></div>
    <p class="fine-print">Prices as listed on each company's public pricing page on Dec 7, 2026, in US dollars. Competitors may offer free plans, annual discounts and different usage limits. HONEST's Starter plan includes 150 requests per month.</p>
  </div>
</section>

<section class="section" id="faq">
  <div class="wrap">
    <p class="eyebrow">FAQ</p>
    <h2>Questions people ask</h2>
    {faq_html(FAQS)}
  </div>
</section>
</main>
{footer()}'''
    return h + body
