const DEFAULT_BILLING_API = 'https://api.beinghonest.here';
const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedLicense = null;

function getBillingApiBase() {
    return (process.env.HONEST_BILLING_API || DEFAULT_BILLING_API).replace(/\/$/, '');
}

function normalizeLicenseKey(key) {
    return typeof key === 'string' ? key.trim().toUpperCase() : '';
}

function isProPlan(plan) {
    const p = String(plan || '').trim().toLowerCase();
    return p === 'pro' || p === 'enterprise';
}

function getCachedLicense(licenseKey) {
    const key = normalizeLicenseKey(licenseKey);
    if (!key || !cachedLicense || cachedLicense.licenseKey !== key) return null;
    if (Date.now() - cachedLicense.verifiedAt > CACHE_TTL_MS) return null;
    return cachedLicense;
}

async function verifyLicenseKey(licenseKey) {
    const key = normalizeLicenseKey(licenseKey);
    if (!key) {
        cachedLicense = null;
        return { valid: false, error: 'License key is required' };
    }

    const res = await fetch(`${getBillingApiBase()}/api/license/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: key }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        cachedLicense = null;
        return {
            valid: false,
            error: data.error || `License check failed (HTTP ${res.status})`,
        };
    }
    if (data && data.valid) {
        cachedLicense = { ...data, licenseKey: key, verifiedAt: Date.now() };
    } else {
        cachedLicense = null;
    }
    return data;
}

async function requireVerifiedPlan(licenseKey) {
    const key = normalizeLicenseKey(licenseKey);
    if (!key) {
        return { valid: false, error: 'Active HONEST license key required (beinghonest.here/#pricing)' };
    }
    const cached = getCachedLicense(key);
    if (cached && cached.valid) {
        return cached;
    }
    return await verifyLicenseKey(key);
}

async function sendProxiedAiRequest({ licenseKey, messages, model = 'deepseek-chat', temperature = 0.2, maxTokens = 2048 }) {
    const key = normalizeLicenseKey(licenseKey);
    if (!key) {
        return { success: false, error: 'Missing HONEST license key' };
    }

    const res = await fetch(`${getBillingApiBase()}/api/ai/proxy`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
            stream: false,
        }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return {
            success: false,
            status: res.status,
            error: data.error || `AI proxy request failed (HTTP ${res.status})`,
        };
    }

    const text = data?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
        return { success: false, error: 'Empty AI response from server' };
    }

    const remainingHeader = res.headers.get('X-Honest-Remaining');
    const planHeader = res.headers.get('X-Honest-Plan');
    if (cachedLicense && cachedLicense.licenseKey === key) {
        if (remainingHeader !== null) cachedLicense.remaining = Number(remainingHeader);
        if (planHeader) cachedLicense.plan = planHeader;
        cachedLicense.verifiedAt = Date.now();
    }
    return {
        success: true,
        text,
        model: data.model || model,
        plan: planHeader || cachedLicense?.plan || 'starter',
        remaining: remainingHeader !== null ? Number(remainingHeader) : null,
    };
}

module.exports = {
    getBillingApiBase,
    normalizeLicenseKey,
    isProPlan,
    getCachedLicense,
    verifyLicenseKey,
    requireVerifiedPlan,
    sendProxiedAiRequest,
};
