# Production checklist

- [ ] Review the QA findings and approve any accepted risk before committing or deploying.
- [ ] Verify that Flask uses run:app, Python 3.12 and equivalent dependency declarations in both manifests. Confirm click imports in the deployment logs.
- [ ] Confirm Vercel environment variable presence without exposing values. Check a unique SECRET_KEY, PostgreSQL DATABASE_URL, AUTO_SEED=0, secure cookie settings, Cloudinary upload credentials and shared limiter configuration.
- [ ] Verify the configured Neon database over a read-only connection. Record Alembic revision and expected content counts. Take a private backup before an approved migration.
- [ ] Use the guarded migration utility and a dedicated empty destination for a fresh transfer. Keep existing production tables intact.
- [ ] Check public routes, asset delivery, canonical metadata, robots and sitemap. Validate the alternate URL without changing apex records.
- [ ] Test approved staging contact submission and inspect the admin inbox. Verify admin login, logout and cookies using a dedicated account.
- [ ] Upload representative JPEG, PNG, WebP and a test PDF to an authorized Cloudinary test folder. Verify browser delivery, replacement and persistence after staging redeploy. Remove only explicitly approved assets.
- [ ] Confirm HTTPS certificate, redirect, custom domain and the expected Vercel target. Verify independent PrintEze availability through a single read-only check.
- [ ] Review runtime errors, Lighthouse results, accessibility and dependency advisories. Re-run the final test matrix after deploying approved fixes.
