# Security audit

This assessment used source review, approved public HTTP checks, and isolated regression tests. It did not attempt vulnerability exploitation or authorize production writes.

- Sign-in uses password hashes and clears session state before authenticating. The login query now matches normalized identities literally. Local tests exercise login, protected pages, logout and external redirect rejection.
- Admin pages now send noindex and no-store in local code. Public CSP, HSTS, frame protection, MIME sniff prevention, referrer and permissions policies were present on both deployed hosts. The deployed login response used Secure, HttpOnly and SameSite=Lax session flags.
- SQLAlchemy handles application query binding. Jinja autoescaping covers rendered user text; the message detail explicitly escapes content before formatting line breaks. CSRF is supplied by Flask-WTF. Existing contact tests exercise validation and persistence. Full production rate-limit enforcement is unverified.
- The app validates image bytes with Pillow, uses generated file names and checks local paths. Hosted uploads require Cloudinary. Signature-only PDF validation and incomplete asset replacement cleanup remain open. Fully validate the upload and delivery lifecycle on staging before approval.
- A high-signal pattern scan across local reachable Git refs found no matching tracked paths for common private key, AWS key, GitHub token and Neon credential patterns. This is not a complete secret scan. No credential value was printed.
- A read-only Cloudinary authentication ping succeeded using local settings. No conclusion is made about the values configured in Vercel.
- No critical exploit was demonstrated. Consult the [tracker](BUG_TRACKER.md) for remediation and the dependency results below. Production authorization, media persistence and distributed limits still need verification.

## Dependency scan

The original runtime requirements produced 80 advisory rows across Flask 3.1.2, Pillow 11.3.0 and python-dotenv 1.1.1. There were 61 unique advisory IDs across those packages. Counts are package findings, not confirmed application exploitability. Dependencies were updated to Flask 3.1.3, Pillow 13.0.0 and python-dotenv 1.2.2 in both manifests. The post-update pip-audit resolved the revised requirements and reported **no known vulnerabilities**. The final Flask suite ran against the patched packages. See the [Flask advisory](https://github.com/pallets/flask/security/advisories/GHSA-68rp-wp8r-4726), [Pillow release](https://pypi.org/project/pillow/13.0.0/), and the before/after JSON under `output/master-qa/`. The deployed dependency versions have not been independently verified.
