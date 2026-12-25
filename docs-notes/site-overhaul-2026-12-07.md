# Site overhaul, Dec 7 2026
Source of truth now: /workspace/honest-site (tools/build.py generates /workspace/honest-site/public). Deployed to Cloudflare Pages project "honest" via `wrangler pages deploy public --project-name honest --branch main` (CLOUDFLARE_ACCOUNT_ID=7f4b966067a4f0dbcf770a1fd9ca8ab9). NOT yet committed to dhairyajangir/honest docs/ (repo docs/ is stale; a later deploy from it would revert changes).
WAF: custom rule 66136410a6b3428a910b43c370ee74db (block dotfiles/secret files), rate limit rule d09d143e12c44e668e63e42cc9009a9e (40 req/10s/IP on api.beinghonest.here/api/*).
Pricing sources checked 2026-12-07: cluely.com/pricing, finalroundai.com/pricing, otter.ai/pricing, fireflies.ai/pricing, granola.ai/pricing, promptsmart.com/pricing.
