const REPO_OWNER = 'dhairyajangir';
const REPO_NAME = 'honest-releases';
const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
const LATEST_RELEASE_URL = `${REPO_URL}/releases/latest`;

const config = {
  repo: REPO_URL,
  mac: `${REPO_URL}/releases/download/v1.6.2/honest-1.6.2-arm64.dmg`,
  windows: `${REPO_URL}/releases/download/v1.6.2/honest-1.6.2.Setup.exe`,
  linux: `${REPO_URL}/releases/download/v1.6.2/honest-1.6.2-x64.AppImage`,
  release: `${REPO_URL}/releases`,
  docs: `${REPO_URL}#readme`,
  contribute: `${REPO_URL}/pulls`,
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

for (const platform of ['mac', 'windows', 'linux']) {
  configure(`[data-platform="${platform}"]`, config[platform], true);
}

// Put the visitor's OS download button first
const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
if (/win/i.test(platform)) {
  const windowsBtn = document.querySelector('.hero .downloads [data-platform="windows"]');
  if (windowsBtn && windowsBtn.parentElement) {
    windowsBtn.parentElement.prepend(windowsBtn);
  }
} else if (/linux/i.test(platform) && !/android/i.test(platform)) {
  const linuxBtn = document.querySelector('.hero .downloads [data-platform="linux"]');
  if (linuxBtn && linuxBtn.parentElement) {
    linuxBtn.parentElement.prepend(linuxBtn);
  }
}

// Resolve direct installer assets from the public release manifest
fetch('./latest.json', { cache: 'no-store' })
  .then(res => (res.ok ? res.json() : null))
  .then(release => {
    if (!release || !Array.isArray(release.assets)) return;
    const macAsset = release.assets.find(a => /\.dmg$/i.test(a.name)) || release.assets.find(a => /darwin.*\.zip$/i.test(a.name));
    const winAsset = release.assets.find(a => /Setup\.exe$/i.test(a.name)) || release.assets.find(a => /\.exe$/i.test(a.name));
    const linuxAsset = release.assets.find(a => /\.AppImage$/i.test(a.name));
    if (macAsset?.url) configure('[data-platform="mac"]', macAsset.url, true);
    if (winAsset?.url) configure('[data-platform="windows"]', winAsset.url, true);
    if (linuxAsset?.url) configure('[data-platform="linux"]', linuxAsset.url, true);
    if (statusEl && release.version) {
      statusEl.textContent = `Latest release: v${release.version}`;
    }
  })
  .catch(() => {});

// Click-to-copy terminal install command (macOS + Windows + Linux)
const CLI_COMMANDS = {
  mac: 'curl -fsSL https://beinghonest.here/install.sh | sh',
  windows: 'irm https://beinghonest.here/install.ps1 | iex',
  linux: 'curl -fsSL https://beinghonest.here/install-linux.sh | sh',
};
let activeCliOs = /win/i.test(platform)
  ? 'windows'
  : /linux/i.test(platform) && !/android/i.test(platform)
    ? 'linux'
    : 'mac';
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

// Checkout buttons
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
