from common import *

TITLE = "HONEST: Open-source AI meeting copilot and teleprompter"
DESC = "HONEST is a free, MIT-licensed AI meeting copilot and teleprompter for macOS, Windows, and Linux. Bring your own API keys or run Local AI."

FAQS = [
 ("What is HONEST?", "HONEST is a free, open-source desktop AI meeting copilot, teleprompter, and meeting-notes tool for macOS, Windows, and Linux. Press one shortcut to capture your screen, read it on your device, and get a fast AI answer in a small overlay using your own API keys or Local AI."),
 ("Which platforms does HONEST support?", "macOS on Apple Silicon, Windows on x64, and Linux on x64 (AppImage). All three are native desktop apps, so there is no browser extension or meeting bot to install."),
 ("How much does HONEST cost?", "HONEST is 100% free and open source under the MIT License. Bring your own API key and pay only your provider's direct usage cost, or run Local AI offline for free."),
 ("Which AI providers are supported?", "Google Gemini (with multi-key rotation), Groq, OpenRouter, DeepSeek, xAI, OpenAI, and offline Local AI."),
 ("How private is HONEST?", "HONEST captures a single screenshot only when you press the shortcut. Requests go directly from your device to your chosen AI provider, or stay offline in Local AI mode. Settings stay on your computer, and Emergency Erase wipes them in one shortcut."),
 ("How is HONEST different from Otter, Fireflies or Granola?", "Those tools are meeting note-takers that transcribe calls. HONEST helps on demand: you capture your screen, get an answer, and can read from a teleprompter. It does not send a bot into your call."),
 ("Will HONEST show up when I share my screen?", "The overlay is designed to stay out of screen-share capture. Please use HONEST in line with your employer, school, exam and meeting rules."),
 ("Can I use HONEST for exams or to deceive an interviewer?", "No. HONEST does not endorse that. It is built for legitimate work such as preparing for meetings, presenting, recording videos and practising interviews. You are responsible for following the rules that apply to you."),
 ("Does HONEST work offline?", "Yes. On-device text recognition and Local AI mode run on your hardware."),
]

def build():
    ld_app = {"@context": "https://schema.org", "@type": "SoftwareApplication", "@id": SITE + "/#app", "name": "HONEST",
        "alternateName": "HONEST AI meeting copilot", "operatingSystem": "macOS, Windows, Linux",
        "applicationCategory": "BusinessApplication", "applicationSubCategory": "AI meeting copilot and teleprompter",
        "url": SITE + "/", "downloadUrl": SITE + "/#download", "screenshot": SITE + "/assets/og-card.png",
        "description": DESC, "license": "https://opensource.org/licenses/MIT",
        "featureList": ["One-shortcut screen capture and AI answer", "Top-aligned teleprompter", "On-device text recognition", "BYOK and Local AI", "Native macOS, Windows, and Linux app", "Emergency Erase of local data"],
        "publisher": {"@id": SITE + "/#org"},
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock"}}
    h = head(TITLE, DESC, "/", [ORG, WEBSITE, ld_app, faq_ld(FAQS)])
    body = f'''<body>
<div class="hero-stage" data-ascii-waves>
{NAV}
<div class="hero-main">
<section class="hero" id="download">
  <p class="eyebrow">AI meeting copilot &amp; teleprompter &middot; macOS, Windows &amp; Linux</p>
  <h1>An AI copilot for<br>your meetings,<br><span>honestly.</span></h1>
  <p class="subtitle">HONEST turns your screen into a fast answer with one shortcut, and keeps answers and talking points near your camera with a built-in teleprompter. Free, open source, and private by design.</p>
  <div class="downloads">
    <a class="download" data-platform="mac" href="{MAC}"><span><small>Download for</small><strong>macOS</strong></span></a>
    <a class="download" data-platform="windows" href="{WIN}"><span><small>Download for</small><strong>Windows</strong></span></a>
    <a class="download" data-platform="linux" href="{LINUX}"><span><small>Download for</small><strong>Linux</strong></span></a>
  </div>
  <p class="cta-sub">MIT licensed &middot; BYOK or Local AI &middot; no HONEST subscription</p>
  <div class="cli-wrap">
    <div class="cli-tabs" role="tablist" aria-label="CLI installer platform">
      <button type="button" class="cli-tab active" data-cli-tab="mac" role="tab" aria-selected="true">macOS</button>
      <button type="button" class="cli-tab" data-cli-tab="windows" role="tab" aria-selected="false">Windows</button>
      <button type="button" class="cli-tab" data-cli-tab="linux" role="tab" aria-selected="false">Linux</button>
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
    <p class="answer"><strong>HONEST is a free, open-source desktop AI meeting copilot and teleprompter for macOS, Windows, and Linux.</strong> Press one shortcut to capture your screen, read it on your device, and get a quick AI answer in a small private overlay using your own API keys or Local AI.</p>
    <ul class="facts">
      <li><strong>Platforms</strong> macOS (Apple Silicon), Windows (x64), and Linux (x64 AppImage)</li>
      <li><strong>Price</strong> Free and open source (MIT)</li>
      <li><strong>Privacy</strong> On-demand capture only. Requests go to your chosen provider</li>
      <li><strong>Setup</strong> Download, add your API key or Local AI model, press the shortcut</li>
    </ul>
  </div>
</section>

<section class="section" id="features">
  <div class="wrap">
    <p class="eyebrow">Features</p>
    <h2>Built for speed, built to stay out of your way</h2>
    <div class="cards">
      <article class="card"><h3>One shortcut, one answer</h3><p>Press Cmd+Enter (Ctrl+Enter on Windows and Linux) to capture what is on your screen and get an answer. Text is read on your device first.</p></article>
      <article class="card"><h3>A teleprompter that keeps your eyes up</h3><p>A top-aligned teleprompter scrolls answers and talking points near your camera, with play, pause, speed and replay.</p></article>
      <article class="card"><h3>Private overlay</h3><p>A low-contrast floating window that stays out of the Dock and app switcher and is designed to stay out of screen-share capture.</p></article>
      <article class="card"><h3>BYOK and Local AI</h3><p>Use Gemini, Groq, OpenRouter, DeepSeek, xAI, or OpenAI with your own keys, or run Local AI offline.</p></article>
      <article class="card"><h3>Native on Mac, Windows, and Linux</h3><p>A real desktop app with one-click in-app updates and CLI installers for all three platforms.</p></article>
      <article class="card"><h3>Erase in one shortcut</h3><p>Emergency Erase wipes local settings, keys and history and quits the app.</p></article>
    </div>
  </div>
</section>

<section class="section" id="how-it-works">
  <div class="wrap">
    <p class="eyebrow">How it works</p>
    <h2>From screen to answer in three steps</h2>
    <ol class="steps">
      <li><h3>Install</h3><p>Download HONEST for macOS, Windows, or Linux, or run the one-line installer.</p></li>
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
      <a class="card link-card" href="/use-cases/teleprompter-app-mac-windows"><h3>Presentations, webinars &amp; videos</h3><p>A teleprompter that sits by your camera.</p></a>
      <a class="card link-card" href="/use-cases/non-native-english-speakers"><h3>Non-native English speakers</h3><p>Rephrase, draft and check your wording before you speak.</p></a>
      <a class="card link-card" href="/use-cases/interview-practice"><h3>Interview preparation</h3><p>Practise answers out loud and build your own talking points.</p></a>
      <a class="card link-card" href="/use-cases/explain-my-screen"><h3>Understand anything on your screen</h3><p>Ask for a plain-language explanation of dense content, on demand.</p></a>
    </div>
    <p class="more"><a class="source" href="/use-cases">See all use cases</a></p>
  </div>
</section>

<section class="section" id="trust">
  <div class="wrap">
    <p class="eyebrow">Trust</p>
    <h2>Private by design, open source to inspect</h2>
    <div class="cards">
      <article class="card"><h3>No continuous screen recording</h3><p>HONEST captures one screenshot only when you press the shortcut.</p></article>
      <article class="card"><h3>Your keys, your data</h3><p>Prompts go directly from your device to your chosen AI provider, or stay offline in Local AI mode. Read the <a href="/privacy">privacy policy</a>.</p></article>
      <article class="card"><h3>100% Free &amp; Open Source</h3><p>Licensed under the MIT License. No paywalls, subscriptions, or usage caps from HONEST.</p></article>
      <article class="card"><h3>Use it responsibly</h3><p>{DISCLAIMER} See the <a href="/terms">terms of use</a>.</p></article>
      <article class="card"><h3>Community support</h3><p>Questions, bug reports, or contributions belong in <a href="{ISSUES}">GitHub Issues</a>.</p></article>
    </div>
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
