# Architecture
- Keep the site static vanilla HTML/CSS/JavaScript and isolate newsletter behavior in its shared script; this preserves the existing pages.
- Use Node Vercel functions with native fetch and a Redis REST store; serverless memory cannot persist consent or coordinate rate limits.
- Use Brevo's native DOI endpoint only, never direct contact creation or automatic updates; marketing enrollment must follow provider-controlled confirmation.
- Keep all private configuration server-side and require configuration before enabling the form; an unconfigured deployment must not report successful delivery.
