# Deployment

Netlify configuration currently uses `npm run build`, publish `dist`, functions `netlify/functions`; local dev port 8888 proxies Vite 5173. Production SPA deep-link fallback is still outstanding. Generate a production-only `_redirects` file in `dist` containing `/* /index.html 200` after Vite build, or use an equivalent verified deployment configuration. Do not reintroduce the earlier local catch-all interference. This document does not apply that configuration change.

Before publishing: review staged files and secrets, finalize dependency review, confirm production routing, commit to GitHub, connect Netlify, set the four server-only credentials for Functions and deploy. Verify direct URL refresh on all routes, function responses, CSV, error states, production quota protection and deployed performance. Do not publish actual keys in docs or screenshots. Keep demo disclaimer visible. No live URL is claimed until deployment is confirmed.
