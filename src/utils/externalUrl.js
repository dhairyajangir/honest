const ALLOWED_HTTPS_HOSTS = new Set([
    'beinghonest.here',
    'www.beinghonest.here',
    'github.com',
    'console.groq.com',
]);

function isAllowedExternalUrl(raw) {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2048) return false;
    let parsed;
    try {
        parsed = new URL(trimmed);
    } catch {
        return false;
    }
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'mailto:') {
        return parsed.pathname.includes('@') && !/[\r\n]/.test(parsed.pathname);
    }
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_HTTPS_HOSTS.has(parsed.hostname.toLowerCase());
}

module.exports = {
    isAllowedExternalUrl,
};
