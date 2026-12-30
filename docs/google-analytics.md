# Google Analytics 4

Analytics is disabled while `GOOGLE_ANALYTICS_ID` is empty. No Google tag is loaded without a valid measurement ID and explicit analytics consent. External-content consent does not grant analytics consent. The administrator is excluded.

To activate later:

1. Create a GA4 web data stream for the current website origin.
2. Disable Enhanced Measurement in that stream. The application sends its own page views; automatic history, form, search and outbound-link measurement must remain disabled to avoid duplicate views and collecting form or URL values.
3. Update the published Spanish and English privacy notices to describe optional Google Analytics, its provider, purpose and withdrawal through Cookie preferences. No advertising features are enabled.
4. Set `GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX` in the frontend hosting environment and redeploy.
5. With analytics cookies accepted, verify page views in GA4 Realtime. Verify that Necessary only and revocation stop collection.

The integration measures public page visits only. It omits query strings, fragments, product slugs, order identifiers and form values, and keeps advertising consent denied. It does not send purchase or revenue events.

Consent and tracking checks: `node --test tests/site/cookie-consent.test.cjs tests/site/google-analytics.test.cjs`.
