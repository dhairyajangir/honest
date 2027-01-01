# Security Policy

## Reporting a vulnerability

Please report security issues privately through GitHub Private Vulnerability
Reporting instead of opening a public issue.

1. Open this repository on GitHub.
2. Go to the **Security** tab.
3. Choose **Report a vulnerability**.

Direct report form: https://github.com/dhairyajangir/honest/security/advisories/new

Include the affected version, your platform (macOS, Windows, or Linux), and
steps to reproduce if you can.

We will acknowledge your report and let you know the next steps. Please give
us a reasonable chance to fix the issue before disclosing it publicly.

Do not file public issues, pull requests, or screenshots that contain API keys,
tokens, or other secrets. If a secret is exposed, rotate it immediately and
then report the incident privately.

## Secret scanning

This repository uses GitHub secret scanning. If you believe a credential was
committed, rotate it first, then report the leak through Private Vulnerability
Reporting so the history can be reviewed.

Never commit `.env` files, provider API keys, signing certificates, or Worker
secrets. Local BYOK keys belong in the OS credential store via Electron
`safeStorage`, not in the git tree or packaged app.

## Supported versions

Security fixes are applied to the latest released version of HONEST.

## Support

Product questions and bug reports belong in
[GitHub Issues](https://github.com/dhairyajangir/honest/issues).
