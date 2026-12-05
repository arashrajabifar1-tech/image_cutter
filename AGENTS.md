# Agent guide — Tizandish Image Studio

## Project facts
- Browser-first image editor; inspect README for the exact current version and deployment setup.
- Keep the lightweight client-side workflow and local-first file handling.
- The v3.4.0 viewpoint API is experimental and requires server-side provider configuration; do not imply it is live or free/unlimited.

## Required safeguards
- Never put provider keys or secrets in HTML, JavaScript bundles, Git history or client-visible configuration.
- Preserve original image files; transformations must create new outputs.
- Validate MIME and file signatures, enforce input/output size limits and handle malformed images safely.
- Keep camera permissions opt-in and stop media tracks when the camera panel closes.
- Treat HEIC/TIFF/RAW support as format- and browser-dependent; do not overstate compatibility.
- Respect image metadata/privacy and explain when canvas conversion strips EXIF/GPS or color profiles.

## Quality gate
1. Run the repository's API unit tests and inline-script syntax checks.
2. Run Playwright browser tests for import, crop, compare, export and mobile touch interactions.
3. Verify PNG/JPEG/WebP/AVIF outputs by reading them back.
4. Test HEIC/TIFF with real sample files on supported devices.
5. Verify the deployed environment has required server variables before enabling experimental AI controls.

Never claim live AI inference passed when only a mock or unit test ran.
