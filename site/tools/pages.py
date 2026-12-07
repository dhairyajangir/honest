from common import *

UC = {
 "sales-calls": dict(
  title="AI Copilot for Sales Calls & Client Meetings | HONEST",
  desc="Use HONEST on sales calls and client meetings: capture a shared slide or pricing page, get a fast answer, and keep talking points near your camera. Mac and Windows.",
  h1="An AI copilot for sales calls and client meetings",
  short="Sales calls & client meetings",
  intro="HONEST helps you stay prepared on sales calls and client meetings. Press one shortcut to capture a shared slide, a proposal or a pricing page, get a quick explanation or draft reply in a private overlay, and keep your key talking points scrolling near your camera. It runs on your Mac or Windows PC, with no bot joining the call.",
  why=[("Answer the question you were just asked","Capture a prospect's slide, spreadsheet or email thread and ask for a plain-language summary, a calculation check or a draft reply."),
       ("Keep your talking points close","Scroll key points past your camera so you can keep eye contact instead of looking away to a second window."),
       ("No bot in the room","HONEST is a desktop app. Nothing joins the call, so your clients see only what you choose to share."),
       ("Predictable cost","Starter is $9 a month for 150 requests and Pro is $24 for 1,000, so you can budget a week of calls without per-seat surprises.")],
  steps=["Open HONEST before your call and add any instructions that suit your role in Customize.","During the call, press Cmd+Enter (Ctrl+Enter on Windows) when you want help with what is on your screen.","Read the answer in the overlay or send it to the teleprompter, then respond in your own words."],
  faqs=[("Can HONEST join my sales calls like a note-taker bot?","No. HONEST is a desktop app that helps on demand. It does not join calls or record them. If you need automatic transcripts and CRM notes, a note-taker such as Otter, Fireflies or Granola is a better fit."),
        ("Do I have to tell clients I am using AI?","Follow your employer's policy and local rules about AI tools and recording. Some companies and regions require disclosure. HONEST is a productivity tool, and you stay responsible for how you use it."),
        ("Is my clients' information kept private?","HONEST captures a screenshot only when you press the shortcut, reads text on your device where supported, and sends only the prompt you start through our encrypted proxy. We do not sell prompts or screen content. Check your own company's data rules before capturing confidential material."),
        ("How many requests does a week of calls use?","Each AI answer is one request. Starter includes 150 per month and Pro includes 1,000 per month, so most people can match a plan to how often they ask for help.")],
  rel=["teleprompter-app-mac-windows","explain-my-screen","non-native-english-speakers"]),
 "teleprompter-app-mac-windows": dict(
  title="Teleprompter App for Mac & Windows with AI | HONEST",
  desc="HONEST is a teleprompter app for Mac and Windows with AI. A top-aligned teleprompter keeps answers and talking points near your camera for presentations, webinars and videos.",
  h1="A teleprompter app for Mac and Windows, with AI built in",
  short="Presentations, webinars & videos",
  intro="HONEST includes a teleprompter that scrolls answers and talking points in a single line at the top of your screen, right next to your camera. You can pause, change speed from 0.75x to 2.5x and replay. It works on macOS and Windows, which makes it practical for presentations, webinars, public speaking and recorded video.",
  why=[("Eyes near the camera","A top-aligned line keeps your gaze close to the lens, which reads as natural eye contact on video calls and recordings."),
       ("Speed you control","Play, pause and replay, with speed from 0.75x to 2.5x, so the pace matches how you speak."),
       ("AI-written talking points","Ask for an outline, a tighter phrasing or an answer to an audience question, and send it straight to the teleprompter."),
       ("One app on Mac and Windows","The same teleprompter works on Apple Silicon Macs and Windows x64 PCs, with keyboard shortcuts for both.")],
  steps=["Press Cmd+Shift+T (Ctrl+Shift+T on Windows) to toggle the full-width teleprompter.","Ask HONEST for the talking points or answer you need, or capture your slide with Cmd+Enter.","Use play, pause, speed and replay to follow along while you speak."],
  faqs=[("Can I load my own script into HONEST's teleprompter?","HONEST's teleprompter is built around answers and talking points generated in the app, and you can steer them with your own instructions in Customize. If your main need is a long fixed script with voice-following scroll, a dedicated teleprompter such as PromptSmart may suit you better. Many people use HONEST when they want AI help plus a teleprompter in one place."),
        ("Is the teleprompter visible to my audience?","The overlay is designed to stay out of screen-share capture, so your text should not appear on a shared screen. Test it with your meeting tool first and follow the rules that apply to your event."),
        ("Does it work for recording YouTube or training videos?","Yes. Position the HONEST window near your camera, set your speed and read naturally. Pause and replay make it easy to redo a line without losing your place."),
        ("What does the teleprompter cost?","The teleprompter is included with every HONEST plan, starting at $9 per month. The app is free to download.")],
  rel=["sales-calls","interview-practice","non-native-english-speakers"]),
 "non-native-english-speakers": dict(
  title="AI Assistant for Non-Native English Speakers at Work | HONEST",
  desc="HONEST helps non-native English speakers prepare for meetings: rephrase, draft replies and check wording on demand, on Mac and Windows. Private, from $9/mo.",
  h1="An AI assistant for non-native English speakers in meetings and email",
  short="Non-native English speakers",
  intro="Working in your second or third language takes extra effort. HONEST lets you capture a message or a slide with one shortcut, then ask for a clearer rephrasing, a short draft reply or a plain explanation of unfamiliar wording. You choose what to send, you read the suggestion in a private overlay, and you answer in your own voice.",
  why=[("Understand faster","Capture a dense paragraph or an unfamiliar phrase and ask for a simple explanation without leaving your meeting window."),
       ("Say it more clearly","Paste or capture your draft and ask for a more natural, polite or concise version before you send or speak."),
       ("Practice before the call","Rehearse your answers out loud and use the teleprompter to check pacing and pronunciation of key phrases."),
       ("On your terms","Nothing runs in the background. HONEST helps only when you press the shortcut.")],
  steps=["Open HONEST and add a short instruction such as your role, tone and preferred level of English in Customize.","Press the shortcut to capture a message, slide or draft, then ask what you need.","Read the suggestion, adjust it, and write or speak it in your own words."],
  faqs=[("Does HONEST translate between languages?","You can ask HONEST to explain, rephrase or translate text you capture, using the bundled AI. Quality depends on the language and the text, so check anything important."),
        ("Is it okay to use AI to polish my English at work?","Many workplaces welcome it for drafting and clarity, and some have rules. Check your employer's policy, and review everything before you send it."),
        ("Will colleagues see my suggestions?","The overlay is designed to stay out of screen-share capture. Please still use HONEST openly where your team's norms expect it."),
        ("What does it cost?","Plans start at $9 per month for 150 requests, with a 7-day refund if it is not right for you.")],
  rel=["sales-calls","interview-practice","explain-my-screen"]),
 "interview-practice": dict(
  title="AI Interview Practice & Preparation on Mac & Windows | HONEST",
  desc="Prepare for job interviews with HONEST: draft and rehearse your own answers, practise out loud with the teleprompter, and build confidence. Honest use only. From $9/mo.",
  h1="Prepare for job interviews with an AI practice partner",
  short="Interview preparation",
  intro="HONEST is a good place to prepare for interviews before the day. Use it to draft answers from your own experience, tighten them with AI, then rehearse out loud with the teleprompter until the stories feel natural. It is for practice and preparation. Use it live only where the interviewer and the rules allow AI assistance.",
  why=[("Turn experience into stories","Ask for a clear structure for your examples, such as situation, action and result, using your real background."),
       ("Rehearse out loud","Send your talking points to the teleprompter and speak them at your own pace until they sound like you."),
       ("Practice common questions","Ask HONEST to play interviewer for a role you are targeting, then refine your answers."),
       ("Affordable prep","At $9 a month, you can prepare for a whole round of interviews and cancel when you are done.")],
  steps=["Write down two or three real examples for the role you want, then ask HONEST to help structure each one.","Use the teleprompter to rehearse them out loud at different speeds.","Review what felt unclear and rewrite it in your own words before the interview."],
  faqs=[("Can HONEST give me answers during a live interview?","HONEST does not endorse using AI to deceive an interviewer. Interviews often have rules about outside help. Use HONEST to prepare and practise, and only use it live if the interviewer explicitly allows it."),
        ("Does HONEST help with coding interviews?","It can explain a problem you capture and help you practise your approach beforehand. Follow the rules of any assessment you take, and never use it where AI help is prohibited."),
        ("Is HONEST an interview-only tool?","No. It is a general meeting copilot and teleprompter. Interview preparation is one of several uses."),
        ("How is this different from interview-specific tools?","Tools such as Final Round AI focus on interviews and cost more per month. HONEST is broader and starts at $9 per month, with fewer interview-specific features.")],
  rel=["teleprompter-app-mac-windows","non-native-english-speakers","sales-calls"]),
 "explain-my-screen": dict(
  title="Explain Anything on Your Screen with AI | HONEST for Mac & Windows",
  desc="Capture anything on your screen with one shortcut and get a plain-language explanation. HONEST helps with dense documents, dashboards and meetings on Mac and Windows.",
  h1="Understand anything on your screen, on demand",
  short="Understand your screen",
  intro="Dense spreadsheets, long documents, unfamiliar dashboards and fast-moving slides are hard to follow in real time. HONEST captures what is on your screen with one shortcut, reads the text on your device and gives you a short, plain-language explanation in a private overlay. It can also help people who prefer reading support or extra time to process information.",
  why=[("Plain-language answers","Ask what a chart means, what a clause says or what to check next, and get a concise answer."),
       ("Only when you ask","HONEST captures a single screenshot when you press the shortcut. It does not record your screen continuously."),
       ("Reading and recall support","Re-read an explanation at your own pace, or send it to the teleprompter and follow along line by line."),
       ("Works across your apps","It reads whatever is on your screen, so you do not need plugins for each tool.")],
  steps=["Bring up the content you want help with.","Press Cmd+Enter (Ctrl+Enter on Windows) to capture it.","Read the explanation in the overlay and ask a follow-up if you need more detail."],
  faqs=[("Does HONEST read my screen all the time?","No. It captures one screenshot only when you press the shortcut, and there is no continuous screen recording."),
        ("Where does the text recognition happen?","On your device where the operating system supports it, using macOS Vision or Windows OCR. Only the prompt you start is sent through our encrypted proxy to an AI provider."),
        ("Can I rely on the explanations?","AI answers can be incomplete or wrong. Check anything important, especially legal, medical or financial content."),
        ("Is it an accessibility tool?","It can support reading and comprehension, but it is a general productivity tool and not a certified assistive technology.")],
  rel=["sales-calls","non-native-english-speakers","teleprompter-app-mac-windows"]),
}

def uc_page(slug):
    d = UC[slug]; path = f"/use-cases/{slug}"
    crumbs = [("Home", "/"), ("Use cases", "/use-cases"), (d["short"], path)]
    webpage = {"@context": "https://schema.org", "@type": "WebPage", "@id": SITE + path + "#webpage", "url": SITE + path, "name": d["title"],
               "description": d["desc"], "inLanguage": "en", "isPartOf": {"@id": SITE + "/#website"},
               "about": {"@type": "SoftwareApplication", "name": "HONEST", "url": SITE + "/"}, "dateModified": TODAY}
    h = head(d["title"], d["desc"], path, [webpage, faq_ld(d["faqs"]), crumbs_ld(crumbs)])
    why = ''.join(f'<article class="card"><h3>{esc(a)}</h3><p>{esc(b)}</p></article>' for a, b in d["why"])
    steps = ''.join(f'<li><p>{esc(s)}</p></li>' for s in d["steps"])
    rel = ''.join(f'<li><a href="/use-cases/{r}">{esc(UC[r]["short"])}</a></li>' for r in d["rel"])
    body = f'''<body>
{NAV}
<main class="doc">
  {breadcrumb_html(crumbs)}
  <p class="eyebrow">Use case</p>
  <h1>{esc(d["h1"])}</h1>
  <p class="answer">{esc(d["intro"])}</p>
  <div class="cta-row"><a class="download" data-platform="mac" href="{MAC}"><span><small>Download for</small><strong>macOS</strong></span></a> <a class="download" data-platform="windows" href="{WIN}"><span><small>Download for</small><strong>Windows</strong></span></a></div>
  <p class="fine-print">Free to download. Plans from $9/month with a 7-day refund. <a href="/#pricing">See pricing</a>.</p>
  <h2>Why people use HONEST for this</h2>
  <div class="cards">{why}</div>
  <h2>How it works</h2>
  <ol class="steps steps-doc">{steps}</ol>
  <h2>Frequently asked questions</h2>
  {faq_html(d["faqs"])}
  <h2>Responsible use</h2>
  <p>{esc(DISCLAIMER)} See our <a href="/terms">terms of use</a> and <a href="/privacy">privacy policy</a>.</p>
  <h2>Related use cases</h2>
  <ul class="related">{rel}<li><a href="/compare">How HONEST compares with other tools</a></li></ul>
</main>
{footer()}'''
    return h + body

def hub():
    path = "/use-cases"; title = "HONEST Use Cases: Meetings, Presenting, Practice & More"
    desc = "See how people use HONEST, an AI meeting copilot and teleprompter for Mac and Windows: sales calls, presentations, non-native English support, interview practice and more."
    crumbs = [("Home", "/"), ("Use cases", path)]
    items = ''.join(f'<a class="card link-card" href="/use-cases/{s}"><h3>{esc(d["short"])}</h3><p>{esc(d["desc"])}</p></a>' for s, d in UC.items())
    coll = {"@context": "https://schema.org", "@type": "CollectionPage", "url": SITE + path, "name": title, "description": desc, "isPartOf": {"@id": SITE + "/#website"}}
    h = head(title, desc, path, [coll, crumbs_ld(crumbs)])
    return h + f'''<body>
{NAV}
<main class="doc">
  {breadcrumb_html(crumbs)}
  <p class="eyebrow">Use cases</p>
  <h1>What you can do with HONEST</h1>
  <p class="answer">HONEST is an AI meeting copilot and teleprompter for macOS and Windows. These are the situations where people reach for it: preparing for and running meetings, presenting with confidence, writing and speaking in a second language, practising interviews and making sense of dense content on screen.</p>
  <div class="cards">{items}</div>
  <p class="fine-print">{esc(DISCLAIMER)}</p>
</main>
{footer()}'''

# ---------- compare ----------
CMP_FAQS = [
 ("Is HONEST cheaper than Cluely?", "On the entry paid plans shown on each company's pricing page on Dec 7, 2026, yes: HONEST Starter is $9 per month, and Cluely Pro is listed at $24.99 per month billed yearly ($299.88). Cluely also has a free plan with limited usage, and its paid plan lists unlimited AI responses, while HONEST Starter includes 150 requests per month."),
 ("Is HONEST cheaper than Final Round AI?", "On Dec 7, 2026, Final Round AI listed Pro from $25 per month and says live sessions need a paid subscription with no free trial. HONEST Starter is $9 per month. The two products focus on different things: Final Round is interview-specific, and HONEST is a general meeting copilot and teleprompter."),
 ("How does HONEST differ from Otter, Fireflies and Granola?", "Otter, Fireflies and Granola are meeting note-takers that transcribe and summarise calls. HONEST helps on demand: you capture your screen with a shortcut, get an answer, and use a teleprompter. They solve different problems, and some people use both."),
 ("Does HONEST have a free plan?", "The app is free to download, but using the bundled AI needs a paid plan starting at $9 per month. Several competitors offer free plans with limits."),
 ("Where do these prices come from?", "Each price comes from the vendor's public pricing page, opened on Dec 7, 2026. Vendors change prices often, so please confirm on their site before you buy."),
]

def compare():
    path = "/compare"; title = "HONEST vs Cluely, Final Round AI, Otter, Fireflies & Granola: Price Comparison"
    desc = "Dated, sourced price comparison of HONEST ($9/mo) with Cluely, Final Round AI, Otter, Fireflies, Granola and PromptSmart. Checked Dec 7, 2026 from public pricing pages."
    crumbs = [("Home", "/"), ("Compare", path)]
    art = {"@context": "https://schema.org", "@type": "Article", "headline": "HONEST vs Cluely, Final Round AI, Otter, Fireflies and Granola", "description": desc,
           "datePublished": TODAY, "dateModified": TODAY, "author": {"@id": SITE + "/#org"}, "publisher": {"@id": SITE + "/#org"},
           "mainEntityOfPage": SITE + path, "image": SITE + "/assets/og-card.png"}
    h = head(title, desc, path, [art, faq_ld(CMP_FAQS), crumbs_ld(crumbs)])
    rows = [
     ("HONEST","https://beinghonest.here/#pricing","$9/mo Starter (150 requests/mo); $24/mo Pro (1,000/mo)","Monthly, cancel before renewal","None (free download, paid plan needed for AI)","On-demand AI copilot + teleprompter. Mac and Windows."),
     ("Cluely","https://cluely.com/pricing","Pro $24.99/mo, billed yearly at $299.88 (regular price shown as $66.99). Pro + Undetectability $79.99/mo billed yearly","Yearly","Free Starter with limited AI responses and meeting notes","AI assistant with meeting notes. Pro lists unlimited AI responses."),
     ("Final Round AI","https://www.finalroundai.com/pricing","Pro from $25+/mo","Monthly (savings up to 40% on longer plans)","Free app for goal setup. Live CoPilot needs Pro, no free trial","Interview-focused copilot, mock interviews and debriefs."),
     ("Otter","https://otter.ai/pricing","Pro $16.99/mo billed monthly ($8.49/mo effective with annual billing, first-time subscribers). Business $30 monthly or $24 annual","Monthly or annual","Free Basic with 300 monthly transcription minutes","Meeting transcription and notes, joins Zoom, Teams and Meet."),
     ("Fireflies","https://fireflies.ai/pricing","Pro $18/seat/mo monthly ($10 billed annually). Business $29 monthly ($19 annual)","Monthly or annual","Free plan","Meeting transcription, summaries and analytics."),
     ("Granola","https://www.granola.ai/pricing","Business $14/user/mo. Enterprise $35/user/mo","Per user per month","Free Basic with 30 days of history","Bot-free AI meeting notes."),
     ("PromptSmart","https://promptsmart.com/pricing","See vendor pricing page (plans: Starter Pack, Teams, Enterprise). Offers a 7-day free trial","See vendor","7-day trial","Dedicated teleprompter with voice-following scroll."),
    ]
    tr = ''
    for n, u, p, b, f, w in rows:
        cls = ' class="us"' if n == "HONEST" else ''
        link = esc(n) if n == "HONEST" else f'<a href="{u}" rel="nofollow noopener" target="_blank">{esc(n)}</a>'
        tr += f'<tr{cls}><th scope="row">{link}</th><td>{esc(p)}</td><td>{esc(b)}</td><td>{esc(f)}</td><td>{esc(w)}</td></tr>'
    return h + f'''<body>
{NAV}
<main class="doc">
  {breadcrumb_html(crumbs)}
  <p class="eyebrow">Comparison &middot; prices checked Dec 7, 2026</p>
  <h1>HONEST vs Cluely, Final Round AI, Otter, Fireflies and Granola</h1>
  <p class="answer"><strong>HONEST Starter costs $9 per month, which is lower than the standard entry paid plans we found for Cluely, Final Round AI, Otter, Fireflies and Granola on Dec 7, 2026.</strong> The one lower listed price we found is Otter's first-year annual promotion at $8.49 per month, for first-time subscribers. The tools differ a lot in what they do, so cheaper is not the whole story. This page lists each price with its source and says plainly where HONEST is a better or worse fit.</p>
  <h2>Price comparison</h2>
  <div class="table-wrap"><table class="compare compare-wide">
    <thead><tr><th scope="col">Tool</th><th scope="col">Paid price shown (USD)</th><th scope="col">Billing</th><th scope="col">Free option</th><th scope="col">What it is</th></tr></thead>
    <tbody>{tr}</tbody>
  </table></div>
  <p class="fine-print">Source: each vendor's public pricing page, opened on Dec 7, 2026 (linked in the table). Prices change often, and promotions such as Otter's first-time annual price apply only to some buyers. We are not affiliated with any company listed. Names are trademarks of their owners.</p>

  <h2>Where HONEST is a good fit</h2>
  <ul class="plain">
    <li><strong>Lower starting price.</strong> $9 per month for Starter is lower than the standard paid prices above (Otter's first-year annual promotion is the one exception we found).</li>
    <li><strong>One tool for answers and a teleprompter.</strong> Capture your screen, get an answer and read it near your camera.</li>
    <li><strong>Desktop-native, no bot.</strong> Nothing joins your call. It runs on macOS (Apple Silicon) and Windows (x64).</li>
    <li><strong>Privacy basics.</strong> One screenshot per shortcut press, on-device text recognition where supported, no continuous screen recording, and an Emergency Erase shortcut.</li>
    <li><strong>A clear refund.</strong> Email within 7 days of purchase for a refund.</li>
  </ul>
  <h2>Where another tool may be better</h2>
  <ul class="plain">
    <li><strong>You need full meeting transcripts, summaries and CRM sync.</strong> Choose a note-taker such as Otter, Fireflies or Granola.</li>
    <li><strong>You want unlimited AI responses.</strong> Cluely's paid plan lists unlimited responses. HONEST Starter includes 150 requests per month and Pro includes 1,000.</li>
    <li><strong>You want a dedicated interview platform.</strong> Final Round AI offers mock interviews, debriefs and interview-specific modes that HONEST does not.</li>
    <li><strong>You need a long fixed script with voice-following scroll.</strong> PromptSmart is a dedicated teleprompter.</li>
    <li><strong>You need team admin, SSO or compliance certifications.</strong> The larger note-takers publish enterprise and compliance features. HONEST offers custom plans by email.</li>
  </ul>

  <h2>HONEST vs Cluely</h2>
  <p>Both are desktop AI assistants. Cluely's pricing page lists a free Starter plan, a Pro plan at $24.99 per month billed yearly and a higher tier at $79.99 per month billed yearly that adds hiding from screen-sharing software. HONEST has one simple paid path: $9 per month for Starter or $24 per month for Pro, billed monthly. HONEST's overlay is designed to stay out of screen-share capture on every plan, and it asks you to follow the rules that apply to you.</p>
  <h2>HONEST vs Final Round AI</h2>
  <p>Final Round AI is built around interview preparation, practice and live interview guidance, and lists Pro from $25 per month. HONEST is a general meeting copilot and teleprompter that starts at $9 per month. If you only need interview-specific practice tools, Final Round is purpose-built. If you want one lightweight tool for meetings, presenting and prep, HONEST costs less to start.</p>
  <h2>HONEST vs Otter, Fireflies and Granola</h2>
  <p>These products record or capture meeting audio to produce transcripts and notes. HONEST does something different: it helps in the moment, when you press a shortcut. They pair well. A note-taker records what was said, and HONEST helps you respond and present.</p>

  <h2>Frequently asked questions</h2>
  {faq_html(CMP_FAQS)}
  <div class="cta-row"><a class="download" data-platform="mac" href="{MAC}"><span><small>Download for</small><strong>macOS</strong></span></a> <a class="download" data-platform="windows" href="{WIN}"><span><small>Download for</small><strong>Windows</strong></span></a></div>
  <p class="fine-print">Spotted a price that is out of date? Email <a href="mailto:hello@beinghonest.here?subject=Comparison%20correction">hello@beinghonest.here</a> and we will fix it.</p>
</main>
{footer(cta=False)}'''

def notfound():
    h = head("Page not found | HONEST", "The page you were looking for does not exist.", "/404", noindex=True)
    return h + f'''<body>
{NAV}
<main class="doc nf">
  <p class="eyebrow">404</p>
  <h1>That page does not exist.</h1>
  <p class="answer">Try the <a href="/">HONEST homepage</a>, see <a href="/#pricing">pricing</a>, or browse <a href="/use-cases">use cases</a>.</p>
</main>
{footer(cta=False)}'''
