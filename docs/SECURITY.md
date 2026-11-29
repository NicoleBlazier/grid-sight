# Security

Keep ERCOT_USERNAME, ERCOT_PASSWORD, ERCOT_SUBSCRIPTION_KEY and EIA_API_KEY exclusively server-side. Do not prefix secrets with VITE_. Commit only empty `.env.example`; ignore `.env`, `.env.*`, build artifacts, local tooling and logs. Never expose raw upstream error bodies or request URLs containing credentials.

November 29 audit: `npm audit --omit=dev` reported zero known vulnerabilities; full audit reported 12 moderate findings in Netlify CLI dependency tree (glob/minimatch and inherited findings). Do not force the proposed downgrade to CLI 13.0.0; review compatible updates and reassess before deployment. Development/build tooling risk remains. Audit results are point-in-time, not a guarantee.

Local ignore verification passed for `.env` and `.idea/`. Before committing, inspect staged filenames and run a secret scan including documentation, fixtures and generated files. Credential-name grep is preliminary only. Verify trusted client IP, upstream errors and production-wide rate limits; instance-local limits do not enforce account-wide quotas. No public authentication endpoint is intended.
