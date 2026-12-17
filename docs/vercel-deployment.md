# Vercel deployment

The Flask entry point is `run:app`. Import the repository root with the Flask preset and use the default build settings. Vercel normally exposes `VERCEL=1`. Set it explicitly if automatic system environment variables are disabled.

Set these production environment variables in Vercel:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL, with TLS as required by the provider |
| `SECRET_KEY` | A unique, long random value |
| `AUTO_SEED` | `0` |
| `SESSION_COOKIE_SECURE` | `1` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials for persistent uploads |

Keep the default runtime paths on Vercel so the instance, upload and résumé directories use the platform's temporary directory. Existing files shipped in `instance/uploads` remain available through the read-only media fallback. Upload any other local images to Cloudinary and update their references in the CMS or arrange to include the approved public files with the deployment. Local résumé files should be re-uploaded through the admin on Vercel. Check that your Cloudinary account allows public delivery of the uploaded PDF. Database migration carries over the references but does not copy files.

## Transfer existing records

1. Back up the SQLite database and any local media privately. Use a consistent SQLite backup and keep it out of Git. The database contains account password hashes and may contain contact messages. Use a dedicated production PostgreSQL database you control.
2. Run a read-only preview from the repository root. It checks the source schema and foreign keys and prints counts without showing record contents.

   ```powershell
   .venv\Scripts\python.exe -m scripts.migrate_sqlite_to_postgres --sqlite instance/portfolio.sqlite3
   ```

3. Create the destination schema with the existing Flask migrations. Set `DATABASE_URL` in your local shell to the **direct** PostgreSQL URL for the empty target. Set `AUTO_SEED=0` so nothing populates the tables before the transfer.

   ```powershell
   $env:AUTO_SEED = '0'
   .venv\Scripts\python.exe -m flask --app run:app db upgrade
   ```

4. Set `PORTFOLIO_MIGRATION_DATABASE_URL` in your local shell to that same direct connection URL. Run the import using the backup as the source if you made one. Run the final import before opening the new site to traffic. The utility transfers all portfolio tables, preserves primary keys and relationships, verifies row counts, and resets PostgreSQL sequences. The copy is one transaction and refuses a destination with existing portfolio rows.

   ```powershell
   .venv\Scripts\python.exe -m scripts.migrate_sqlite_to_postgres --sqlite instance/portfolio.sqlite3 --apply
   ```

5. Deploy only after reviewing the records and environment. On the Vercel URL, verify CSS, scripts, fonts, images, the project slides, admin sign-in, Cloudinary uploads, and a contact submission received in the admin inbox. Test on a staging environment with a separate database when possible. The default rate limiter is per process. Use shared rate-limit storage if you need limits enforced across Vercel instances.
6. Add `ravi.printeze.in` in the portfolio project's **Domains** settings. At the DNS provider for `printeze.in`, add the CNAME Vercel provides for host `ravi`. Wait for verification and HTTPS, then check the site through the custom URL.

References: [Flask on Vercel](https://vercel.com/docs/frameworks/backend/flask), [PostgreSQL on Vercel](https://vercel.com/docs/postgres), [Vercel custom domains](https://vercel.com/docs/domains/set-up-custom-domain).
