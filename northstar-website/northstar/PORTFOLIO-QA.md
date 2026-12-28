# Northstar portfolio QA review

Review scope: source inspection of the GitHub branch, plus owner-reported live checks and a public check of the deployed home page. This is a fictional portfolio demo, not a production HVAC business.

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

## Automated checks
- GitHub Actions run 52300407634 completed successfully on the QA branch.
- Package installation, backend test suite, and production build all passed.
- The run tested the project source at commit 30ed264; the later QA document commit does not change application code.

## Remaining verification limits
- The live home page is publicly accessible and clearly labels Northstar, its phone/email, sample rating, testimonials and project gallery as fictional/demo content.
- The exact live Netlify deployment was not proven to be built from the QA branch; GitHub branch changes do not automatically prove the live deployment contains them.
- No independent Lighthouse run, external vulnerability scan, or cross-browser/device lab test is claimed.
- Netlify Blobs persistence, scheduled purge, and edge rate limiting require confirmation in the actual Netlify project dashboard; owner has confirmed form submission behaviour but not the Netlify storage dashboard settings.
- Because this is a demo, do not use real customer information. No real business should rely on this backend without operational notification, retention/privacy review, and production configuration.

## Portfolio conclusion
The project is suitable to show as a fictional HVAC website demo based on the owner-reported device and interaction checks, source review, and passing automated test/build job. Keep it clearly labelled as a demo. This review is not a security certification or a claim of 100% defect-free software.
