const DEFAULT_BILLING_API = 'https://api.beinghonest.here';

function getBillingApiBase() {
    return (process.env.HONEST_BILLING_API || DEFAULT_BILLING_API).replace(/\/$/, '');
}

function normalizeLicenseKey(key) {
    return typeof key === 'string' ? key.trim().toUpperCase() : '';
}

async function verifyLicenseKey(licenseKey) {
    const key = normalizeLicenseKey(licenseKey);
    if (!key) {
        return { valid: false, error: 'License key is required' };
    }

    const res = await fetch(`${getBillingApiBase()}/api/license/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: key }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return {
            valid: false,
            error: data.error || `License check failed (HTTP ${res.status})`,
        };
    }
    return data;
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
    return {
        success: true,
        text,
        model: data.model || model,
        remaining: remainingHeader !== null ? Number(remainingHeader) : null,
    };
}

module.exports = {
    getBillingApiBase,
    normalizeLicenseKey,
    verifyLicenseKey,
    sendProxiedAiRequest,
};
