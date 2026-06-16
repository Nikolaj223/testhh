# Security and reliability notes

This is a static test-task landing page, so it has no server-side payment or CRM integration. The demo still includes the parts that matter for a safe funnel prototype:

- no third-party JavaScript;
- strict CSP in the source HTML;
- external assets are limited to the source landing image hosts;
- user input is never written with `innerHTML`;
- form fields have `maxlength` limits;
- a honeypot field blocks the simplest automated spam;
- submitted contact is masked before local storage;
- a local fingerprint prevents duplicate demo submissions;
- the form does not transmit personal data to any external endpoint.

Production notes for a real launch:

- send the fingerprint as an `Idempotency-Key` to the CRM/webhook endpoint;
- validate and normalize every field again on the backend;
- add server-side rate limiting by IP, contact and fingerprint;
- keep CSRF protection for any cookie-authenticated form flow;
- use a retry queue with timeout/backoff for CRM/webhook delivery;
- store raw contact only in the CRM or backend storage with access control and audit logs;
- keep analytics/pixels behind consent and avoid leaking form values into URLs.
