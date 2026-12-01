# Contributing to Image Studio

Thanks for helping improve Image Studio.

## Bug reports
Include the browser and OS, viewport size, image format and approximate dimensions, the exact tool/mode used, and reproducible steps. Use synthetic or public-domain test images whenever possible.

## Local checks

```bash
node --test tests/viewpoint-api.test.cjs
node tests/check-inline-script.cjs
npm install --no-save @playwright/test
npx playwright install chromium
npx playwright test
```

The API unit tests and mocked browser tests do not prove that a live provider accepts a request or that a Vercel deployment has valid environment variables.

## Performance and privacy
Test large images on mobile-class hardware. Do not add analytics, uploads or remote processing without clearly documenting the data sent and the user's consent. Avoid committing user photographs or image fixtures that contain personal information.

## Assets and dependencies
Only add assets with redistribution permission. Pin test/runtime dependencies where practical and keep third-party notices intact.
