# Northstar portfolio QA review

Review scope: source inspection of the GitHub branch, plus owner-reported live checks. This is a fictional portfolio demo, not a production HVAC business.

## Owner-reported live checks
- Desktop and mobile: working.
- Form submissions: working; the site identifies them as demo submissions.
- ZIP checker: working.
- Map: working.
- General performance: owner reports good.

## Source-reviewed
- Two server-side form types share validation rules between browser and server.
- The submit function requires POST, same-site Origin, JSON, bounded request size, a honeypot, minimum elapsed time, and validates allowed fields before storage.
- Netlify edge rate limiting is configured for 8 requests per minute per IP/domain.
- Stored submissions are marked demo: true; the response only confirms success after storage resolves.
- A daily scheduled function removes stored submissions older than 30 days.
- Security headers include a restrictive Content Security Policy, nosniff, Referrer Policy, frame protection, and a restrictive Permissions Policy.
- HTML pages include page titles, descriptions, canonical URLs, and social metadata.
- The demo pages use noindex, nofollow, which is appropriate for a fictional portfolio site; the sitemap and robots file are present.
- Local font files are included and preloaded on the home page.
- The production build script replaces the canonical placeholder URL with Netlify's site URL during Netlify builds.

## Remaining verification limits
- GitHub Actions test/build results must be checked after this review commit.
- Live Netlify deployment must be checked separately; GitHub branch changes do not automatically prove the live deployment contains them.
- No independent Lighthouse run, external vulnerability scan, or cross-browser/device lab test is claimed.
- Netlify Blobs persistence, scheduled purge, and edge rate limiting require confirmation in the actual Netlify project dashboard.
- Because this is a demo, do not use real customer information. No real business should rely on this backend without operational notification, retention/privacy review, and production configuration.

## Portfolio conclusion
The project can be presented as a fictional HVAC website demo once the automated test/build job passes and the deployed site is confirmed to match the reviewed branch. It must remain clearly labelled as a demo. This review is not a security certification or a claim of 100% defect-free software.
