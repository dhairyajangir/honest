// Build-time global API keys injected by CI from GitHub Actions Secrets.
// Keep empty in version control so secrets are never committed to the repository.
module.exports = {
    deepseekApiKey: '',
    geminiApiKeys: [],
    groqApiKey: '',
    openrouterApiKey: '',
    xaiApiKey: '',
};
