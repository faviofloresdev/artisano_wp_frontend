# Error and connection states

The public site provides localized 404 pages for missing routes/products and
invalid locale paths, service states for CMS/catalog connection failures and
invalid upstream responses, and segment/global fallbacks for unexpected renders.
The administrator has its own render fallback. Global documents use text branding
and local CSS, and do not depend on CMS images, authentication or cart providers.

Retry refreshes the current route; the global fallback reloads the document.
Home/shop links and a direct telephone link remain available. Error copy never
prints exception messages, stack traces, request details or environment values.
Known technical failures are handled as service states, not missing products.
Offline events show a connection notice without discarding the current form.
Unavailable editorial responses carry an internal unavailable flag, so an outage
cannot be mistaken for an intentionally empty or unpublished page.

Next streaming may already have sent HTTP 200 before a nested error/404 occurs;
the UI still displays the correct state and full error pages include noindex.
Unmatched global routes return the framework's 404 status. A frontend server that
cannot be reached cannot serve its own custom document; reverse-proxy failures
must be handled by the deployment separately.

Run `node --test tests/site/service-errors-browser.test.cjs` with the normal local
backend available on 18338. The test builds a separate production copy under the
workspace tmp directory, simulates failed upstream connections through a local
gateway, and never stops or changes the user's running frontend/backend. It
checks ES/EN at 320/390/1440, recovery, invalid locales, offline detection,
partial catalog outages and segment/admin/root render failures. Synthetic crash
fixtures exist only in the temporary copy, not in the shipped routes.
