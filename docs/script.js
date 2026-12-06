const REPO_OWNER = 'dhairyajangir';
const REPO_NAME = 'honest-releases';
const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
const LATEST_RELEASE_URL = `${REPO_URL}/releases/latest`;

const config = {
  repo: REPO_URL,
  mac: `${REPO_URL}/releases/download/v1.5.10/honest-1.5.10-arm64.dmg`,
  windows: `${REPO_URL}/releases/download/v1.5.10/honest-1.5.10.Setup.exe`,
  release: `${REPO_URL}/releases`,
  docs: `${REPO_URL}#readme`,
  contribute: `${REPO_URL}/pulls`,
  privacy: './privacy.html',
  terms: './terms.html',
  license: './legal.html',
};

const statusEl = document.getElementById('status');

function configure(selector, url, isDownload = false) {
  document.querySelectorAll(selector).forEach(link => {
    if (url) {
      link.href = url;
      if (isDownload) {
        link.setAttribute('download', '');
        link.removeAttribute('target');
      } else if (/^https?:\/\//.test(url)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    }
  });
}

for (const key of ['repo', 'release', 'docs', 'contribute', 'privacy', 'terms', 'license']) {
  configure(`[data-${key}]`, config[key]);
}
for (const platform of ['mac', 'windows']) {
  configure(`[data-platform="${platform}"]`, config[platform], true);
}

// Put the visitor's OS download button first
const platform = navigator.userAgentData?.platform || navigator.platform || '';
if (/win/i.test(platform)) {
  const windowsBtn = document.querySelector('.downloads [data-platform="windows"]');
  if (windowsBtn && windowsBtn.parentElement) {
    windowsBtn.parentElement.prepend(windowsBtn);
  }
}

// Resolve direct installer assets from the public release manifest
fetch('./latest.json', { cache: 'no-store' })
  .then(res => (res.ok ? res.json() : null))
  .then(release => {
    if (!release || !Array.isArray(release.assets)) return;
    const macAsset = release.assets.find(a => /\.dmg$/i.test(a.name)) || release.assets.find(a => /darwin.*\.zip$/i.test(a.name));
    const winAsset = release.assets.find(a => /Setup\.exe$/i.test(a.name)) || release.assets.find(a => /\.exe$/i.test(a.name));
    if (macAsset?.url) configure('[data-platform="mac"]', macAsset.url, true);
    if (winAsset?.url) configure('[data-platform="windows"]', winAsset.url, true);
    if (statusEl && release.version) {
      statusEl.textContent = `Latest release: v${release.version}`;
    }
  })
  .catch(() => {});

// Click-to-copy terminal install command (macOS + Windows)
const CLI_COMMANDS = {
  mac: 'curl -fsSL https://beinghonest.here/install.sh | sh',
  windows: 'irm https://beinghonest.here/install.ps1 | iex',
};
let activeCliOs = /win/i.test(platform) ? 'windows' : 'mac';
const brewBtn = document.querySelector('[data-copy-brew]');
const cliCodeEl = document.querySelector('[data-cli-code]');
const cliTabs = document.querySelectorAll('[data-cli-tab]');

function setCliOs(os) {
  if (!CLI_COMMANDS[os]) return;
  activeCliOs = os;
  if (cliCodeEl) cliCodeEl.textContent = CLI_COMMANDS[os];
  cliTabs.forEach(tab => {
    const isActive = tab.getAttribute('data-cli-tab') === os;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
}

cliTabs.forEach(tab => {
  tab.addEventListener('click', () => setCliOs(tab.getAttribute('data-cli-tab')));
});
setCliOs(activeCliOs);

if (brewBtn) {
  const copyLabel = brewBtn.querySelector('.brew-copy');
  brewBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(CLI_COMMANDS[activeCliOs]);
      if (copyLabel) copyLabel.textContent = 'Copied';
      setTimeout(() => {
        if (copyLabel) copyLabel.textContent = 'Copy';
      }, 1800);
    } catch (_) {}
  });
}

const API_BASE = 'https://api.beinghonest.here';

// Stripe Checkout buttons
const checkoutStatus = document.getElementById('checkout-status');
document.querySelectorAll('[data-checkout]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const plan = btn.getAttribute('data-checkout');
    const cardMsg = btn.closest('.plan-card')?.querySelector('.plan-msg');
    const setMsg = text => {
      if (cardMsg) cardMsg.textContent = text;
      if (checkoutStatus) checkoutStatus.textContent = text;
    };
    setMsg(`Opening checkout for ${plan}...`);
    btn.disabled = true;
    try {
      const res = await fetch(`${API_BASE}/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setMsg(data.error || 'Checkout unavailable right now.');
    } catch (_) {
      setMsg('Checkout connecting — retry in a moment or email hello@beinghonest.here.');
    } finally {
      btn.disabled = false;
    }
  });
});

const supportForm = document.getElementById('support-form');
if (supportForm) {
  const supportStatus = document.getElementById('support-status');
  const submitBtn = supportForm.querySelector('.support-submit');
  supportForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('support-email')?.value.trim() || '';
    const subject = document.getElementById('support-subject')?.value.trim() || '';
    const message = document.getElementById('support-message')?.value.trim() || '';
    if (supportStatus) supportStatus.textContent = 'Sending...';
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch(`${API_BASE}/api/support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, subject, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (supportStatus) supportStatus.textContent = data.message || 'Sent! We will reply to your email shortly.';
        supportForm.reset();
      } else if (supportStatus) {
        supportStatus.textContent = data.error || 'Could not send — please email hello@beinghonest.here.';
      }
    } catch (_) {
      if (supportStatus) supportStatus.textContent = 'Could not reach server — please email hello@beinghonest.here.';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// Reveal oversized closing-credits wordmark on scroll
const wordmark = document.querySelector('.wordmark');
if (wordmark && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          wordmark.classList.add('revealed');
        }
      });
    },
    { threshold: 0.2 }
  );
  observer.observe(wordmark);
} else if (wordmark) {
  wordmark.classList.add('revealed');
}
