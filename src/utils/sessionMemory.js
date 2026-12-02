const STOP_WORDS = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'was', 'were',
    'what', 'when', 'where', 'which', 'who', 'why', 'how', 'can', 'could', 'would',
    'should', 'have', 'has', 'had', 'from', 'into', 'about', 'there', 'their', 'they',
    'them', 'then', 'than', 'been', 'being', 'will', 'just', 'like', 'make', 'more',
    'some', 'such', 'only', 'also', 'very', 'much', 'most', 'each', 'other', 'explain',
    'describe', 'tell', 'answer', 'question', 'exactly', 'screen', 'text', 'following',
]);

function cleanSnippet(text, maxLen = 140) {
    if (!text || typeof text !== 'string') return '';
    const cleaned = text
        .replace(/```[\s\S]*?```/g, ' [code] ')
        .replace(/[*_`>#]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (cleaned.length <= maxLen) return cleaned;
    return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function extractTopTopics(turns, maxTopics = 8) {
    const counts = new Map();
    for (const turn of turns) {
        const combined = `${turn.transcription || ''} ${turn.ai_response || ''}`.toLowerCase();
        const tokens = combined.match(/[a-z][a-z0-9.+#_-]{2,24}/g) || [];
        for (const tok of tokens) {
            if (STOP_WORDS.has(tok) || /^\d+$/.test(tok)) continue;
            counts.set(tok, (counts.get(tok) || 0) + 1);
        }
    }
    return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxTopics)
        .map(([word]) => word);
}

/**
 * Builds a compact adaptive memory block from previous sessions so responses
 * become better tailored to the user's domain and style over repeated uses.
 *
 * @param {Array<object>} sessions Full session objects (newest first)
 * @param {object} [options]
 * @returns {string}
 */
function buildAdaptiveSessionMemory(sessions, { profile = null, maxChars = 1000, maxTurns = 6 } = {}) {
    if (!Array.isArray(sessions) || sessions.length === 0) return '';

    const matching = sessions.filter(s => s && Array.isArray(s.conversationHistory) && s.conversationHistory.length > 0);
    if (matching.length === 0) return '';

    const prioritized = profile
        ? [
              ...matching.filter(s => s.profile === profile),
              ...matching.filter(s => s.profile !== profile),
          ]
        : matching;

    const collectedTurns = [];
    for (const session of prioritized) {
        const turns = session.conversationHistory;
        for (let i = turns.length - 1; i >= 0; i--) {
            const t = turns[i];
            if (t && (t.transcription || t.ai_response)) {
                collectedTurns.push(t);
            }
            if (collectedTurns.length >= maxTurns) break;
        }
        if (collectedTurns.length >= maxTurns) break;
    }

    if (collectedTurns.length === 0) return '';

    const topics = extractTopTopics(collectedTurns);
    const lines = [];
    lines.push('<learned_session_memory>');
    lines.push(`Adapted from ${matching.length} past session(s). Keep answers consistent with the user's domain and concise spoken style.`);
    if (topics.length > 0) {
        lines.push(`Recurring topics: ${topics.join(', ')}`);
    }

    let currentLen = lines.join('\n').length;
    for (const turn of collectedTurns) {
        const q = cleanSnippet(turn.transcription || '', 90);
        const a = cleanSnippet(turn.ai_response || '', 130);
        if (!a) continue;
        const entry = q ? `- Q: "${q}" -> A: "${a}"` : `- Past answer: "${a}"`;
        if (currentLen + entry.length + 30 > maxChars) break;
        lines.push(entry);
        currentLen += entry.length + 1;
    }

    lines.push('</learned_session_memory>');
    return lines.join('\n');
}

function getLearnedContextForProfile(profile = null) {
    try {
        const storage = require('../storage');
        const metas = storage.getAllSessions();
        if (!Array.isArray(metas) || metas.length === 0) return '';

        const loaded = metas
            .filter(m => m && (m.messageCount || 0) > 0)
            .slice(0, 8)
            .map(m => storage.getSession(m.sessionId))
            .filter(Boolean);

        return buildAdaptiveSessionMemory(loaded, { profile });
    } catch (_) {
        return '';
    }
}

function getMemoryStats() {
    try {
        const storage = require('../storage');
        const metas = storage.getAllSessions();
        if (!Array.isArray(metas)) return { sessionCount: 0, turnCount: 0 };
        const nonEmpty = metas.filter(m => m && (m.messageCount || 0) > 0);
        const turnCount = nonEmpty.reduce((sum, m) => sum + (m.messageCount || 0), 0);
        return { sessionCount: nonEmpty.length, turnCount };
    } catch (_) {
        return { sessionCount: 0, turnCount: 0 };
    }
}

module.exports = {
    cleanSnippet,
    extractTopTopics,
    buildAdaptiveSessionMemory,
    getLearnedContextForProfile,
    getMemoryStats,
};
