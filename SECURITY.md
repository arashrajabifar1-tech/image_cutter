# Security Policy — Image Studio

## Reporting
Do not post API keys, provider responses containing personal data, exploit details or private images in public Issues. Use GitHub private vulnerability reporting in the Security tab if enabled; otherwise share only a high-level, non-sensitive description publicly.

## API secrets
Provider credentials must stay in server-side Vercel environment variables. Never put `POLLINATIONS_API_KEY`, access tokens or private credentials in HTML, browser JavaScript, README files or commits.

## Image privacy
Treat uploaded photographs as potentially sensitive. Do not attach private images to public bug reports. Be explicit when a feature sends image bytes to an external provider and verify the user's intent before processing.

## Rate limits and provider costs
The in-memory per-function rate limiter is best-effort and is not a global quota. Use platform-level or shared rate limiting before production traffic. A mock test does not establish free, unlimited or live provider inference.

## Scope
Automated unit and browser tests do not constitute a penetration test or a formal security audit.
