# Incident Response

Short, practical procedure for security incidents (data exposure, account takeover, leaked key, outage with data risk).

## 1. Severities

| Level | Example | Target first response |
| --- | --- | --- |
| SEV1 | Cross-tenant data exposure, leaked service key, database compromise | Immediately |
| SEV2 | One account compromised, leaked AI/email key, payment webhook forgery | Within hours |
| SEV3 | Spam abuse, single failed integration, minor bug with no data risk | 1-2 business days |

## 2. Steps (do them in order)

1. **Detect & record.** Note time, reporter, what was observed. Keep a running log in one file.
2. **Contain.**
   - Rotate exposed keys immediately (Supabase anon/service, Resend, AI, payment) in the provider dashboards and update the deployment environment.
   - Force sign-out of affected sessions (`scope: global`), reset passwords.
   - If tenant isolation is in doubt: take the affected deployment offline or restrict access before investigating.
3. **Preserve evidence.** Do not delete logs. Export Supabase auth logs, `audit_logs`, `payment_webhook_events` and relevant server logs.
4. **Assess impact.** Which businesses, which data, how many people, was it read or modified? Check RLS was enabled on affected tables.
5. **Fix.** Patch the cause (code, policy, key), add a regression test where possible, deploy.
6. **Notify.**
   - Affected business owners: clear, plain language, no hiding.
   - Regulators/authorities where required by applicable law (e.g. CERT-In reporting timelines and DPDP obligations) - with legal advice.
   - Never notify with invented facts; say what is known and what is not.
7. **Review.** Within a week: root cause, what worked, what changes are needed, update this document and `SECURITY.md`.

## 3. Useful commands / locations

- Supabase dashboard → Auth logs, Database logs, API logs.
- `audit_logs` (per business: actor, action, entity, timestamp).
- `payment_webhook_events` (signature_verified, status, errors).
- Deployment provider logs (request errors; they contain no secrets by design).

## 4. Contact

Security issues are reported through the contact page with subject "Security". A dedicated security email and phone will be published once the domain and legal entity are configured - they are deliberately not invented here.
