const storage = require('../storage');

const PROFILE_LABELS = {
    interview: 'Job Interview',
    coding: 'Coding & Technical Interview',
    versatile_exam: 'Versatile Question Master',
    exam: 'Exam Assistant',
    sales: 'Sales Call',
    meeting: 'Business Meeting',
    presentation: 'Presentation',
    negotiation: 'Negotiation',
};

function buildSessionTranscriptText(session, maxChars = 12000) {
    if (!session) return '';
    const lines = [];
    for (const turn of session.conversationHistory || []) {
        if (turn.transcription) lines.push(`User: ${turn.transcription.trim()}`);
        if (turn.ai_response) lines.push(`Assistant: ${turn.ai_response.trim()}`);
    }
    for (const entry of session.screenAnalysisHistory || []) {
        if (entry.response) lines.push(`[Screen Analysis]: ${entry.response.trim()}`);
    }
    const joined = lines.join('\n\n');
    return joined.length > maxChars ? `${joined.slice(0, maxChars)}\n\n[Truncated]` : joined;
}

function buildFallbackMeetingNotes(session) {
    const profileLabel = PROFILE_LABELS[session?.profile] || session?.profile || 'Session';
    const dateStr = session?.createdAt ? new Date(session.createdAt).toLocaleString('en-US') : new Date().toLocaleString('en-US');
    const turns = session?.conversationHistory || [];
    const screens = session?.screenAnalysisHistory || [];

    const keyPoints = [];
    for (const turn of turns.slice(0, 6)) {
        const snippet = (turn.transcription || turn.ai_response || '').replace(/\s+/g, ' ').trim();
        if (snippet) keyPoints.push(`- ${snippet.slice(0, 140)}${snippet.length > 140 ? '…' : ''}`);
    }
    for (const entry of screens.slice(0, 6)) {
        const snippet = (entry.response || '').replace(/\s+/g, ' ').trim();
        if (snippet) keyPoints.push(`- ${snippet.slice(0, 140)}${snippet.length > 140 ? '…' : ''}`);
    }

    return [
        `## Summary`,
        `${profileLabel} on ${dateStr} (${turns.length} conversation turns, ${screens.length} screen captures).`,
        ``,
        `## Key Takeaways`,
        keyPoints.length ? keyPoints.join('\n') : '- No captured turns or screen analyses in this session.',
        ``,
        `## Action Items`,
        `- [ ] Review key takeaways and follow up on next steps`,
    ].join('\n');
}

async function callOpenAiCompatible(endpoint, apiKey, model, prompt) {
    const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages: [
                {
                    role: 'system',
                    content:
                        'You create clean, concise, structured Meeting Notes in Markdown with three sections: ## Summary, ## Key Takeaways, and ## Action Items (with `- [ ]` checkboxes). Do not invent facts not present in the session.',
                },
                { role: 'user', content: prompt },
            ],
            temperature: 0.3,
        }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (data?.choices?.[0]?.message?.content || '').trim();
}

async function callGeminiSummary(apiKey, prompt) {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.3 },
            }),
        }
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return (data?.candidates?.[0]?.content?.parts || [])
        .map(p => p.text || '')
        .join('')
        .trim();
}

async function summarizeSessionNotes(sessionId) {
    const session = storage.getSession(sessionId);
    if (!session) {
        return { success: false, error: 'Session not found' };
    }

    const transcript = buildSessionTranscriptText(session);
    if (!transcript.trim()) {
        return { success: false, error: 'This session has no conversation or screen captures to summarize yet.' };
    }

    const profileLabel = PROFILE_LABELS[session.profile] || session.profile || 'Session';
    const prompt = [
        `Summarize this ${profileLabel} session into concise, actionable Meeting Notes.`,
        `Use exactly these Markdown headings:`,
        `## Summary`,
        `## Key Takeaways`,
        `## Action Items`,
        ``,
        `Session Transcript:`,
        transcript,
    ].join('\n');

    const creds = storage.getCredentials() || {};
    const geminiKey = storage.getApiKey?.() || creds.gemini;

    const candidates = [
        creds.deepseek && (() => callOpenAiCompatible('https://api.deepseek.com/chat/completions', creds.deepseek, 'deepseek-chat', prompt)),
        creds.groq && (() => callOpenAiCompatible('https://api.groq.com/openai/v1/chat/completions', creds.groq, 'llama-3.3-70b-versatile', prompt)),
        creds.openrouter && (() => callOpenAiCompatible('https://openrouter.ai/api/v1/chat/completions', creds.openrouter, 'openai/gpt-4o-mini', prompt)),
        creds.openai && (() => callOpenAiCompatible('https://api.openai.com/v1/chat/completions', creds.openai, 'gpt-4o-mini', prompt)),
        creds.xai && (() => callOpenAiCompatible('https://api.x.ai/v1/chat/completions', creds.xai, 'grok-3-mini', prompt)),
        geminiKey && (() => callGeminiSummary(geminiKey, prompt)),
    ].filter(Boolean);

    for (const run of candidates) {
        try {
            const text = await run();
            if (text) {
                const notes = storage.saveSessionNotes(sessionId, {
                    content: text,
                    updatedAt: Date.now(),
                    generatedBy: 'ai',
                });
                return { success: true, notes };
            }
        } catch (err) {
            console.warn('[MeetingNotes] Provider failed, trying next:', err.message);
        }
    }

    const fallbackText = buildFallbackMeetingNotes(session);
    const notes = storage.saveSessionNotes(sessionId, {
        content: fallbackText,
        updatedAt: Date.now(),
        generatedBy: 'local-summary',
    });
    return { success: true, notes };
}

module.exports = {
    buildSessionTranscriptText,
    buildFallbackMeetingNotes,
    summarizeSessionNotes,
};
