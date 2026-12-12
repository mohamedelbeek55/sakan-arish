# Backup & Restore Guide — Sakan Arish

## 1. Automated Weekly Backup (`.github/workflows/weekly-backup.yml`)

The workflow runs every Sunday at `03:00 UTC` (and can also be triggered manually via `workflow_dispatch`):

1. **Private repo guard:** The workflow fails immediately if run on a public GitHub repository. Keep the repository **private** (or run the backup workflow from a separate private ops repository — see Section 3 below).
2. **Matching `pg_dump` version:** Detects the Supabase Postgres major version via `SHOW server_version_num;` and installs the matching `postgresql-client-<PG_MAJOR>` from PGDG before dumping.
3. **Database dump:** Runs `pg_dump --format=custom --no-owner --no-privileges --schema=public` against `SUPABASE_DB_URL`.
4. **Storage backup:** Runs `scripts/backup-storage.mjs` to download all files from the `property-images` bucket.
5. **Encryption:** Compresses the dump + images into a `.tar.gz` archive and encrypts it with **AES-256 (`gpg --symmetric`)**, then deletes the unencrypted temporary files before uploading the `.gpg` archive as a private GitHub Actions artifact (90-day retention).

### Required GitHub Repository Secrets

| Secret | Description |
|---|---|
| `SUPABASE_DB_URL` | Direct/Session Postgres connection string (`postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres?sslmode=require`) |
| `SUPABASE_URL` | Project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (used **only** in CI to read all storage objects; never add to Vercel/Next.js) |
| `BACKUP_ENCRYPTION_PASSPHRASE` | Strong random passphrase used to encrypt/decrypt the `.gpg` archive |

---

## 2. How to Restore from a Backup

### Step 1: Download & Decrypt
1. Download `sakan-arish-backup-YYYYMMDD-HHMMSS.tar.gz.gpg` from **GitHub Actions → Weekly Encrypted Backup → Artifacts**.
2. Decrypt and extract locally:
   ```bash
   gpg --decrypt --output backup.tar.gz sakan-arish-backup-YYYYMMDD-HHMMSS.tar.gz.gpg
   mkdir -p restore-tmp
   tar -xzf backup.tar.gz -C restore-tmp
   ```

### Step 2: Restore Postgres Database
1. Ensure the target Supabase project has `supabase/migration.sql` applied (or restore into a clean `public` schema).
2. Restore tables and data:
   ```bash
   pg_restore \
     --dbname="$TARGET_SUPABASE_DB_URL" \
     --clean \
     --if-exists \
     --no-owner \
     --no-privileges \
     restore-tmp/db.dump
   ```

### Step 3: Restore Storage Images
Re-upload the files from `restore-tmp/property-images/` into the `property-images` bucket in Supabase Storage (preserving relative paths such as `properties/<filename>.webp` and `properties/<filename>_thumb.webp`).

### Step 4: Clean Up
Delete `backup.tar.gz` and `restore-tmp/` from your local machine after verifying the restored project.

---

## 3. Running Backups from a Separate Private Repo (If the App Repo Is Public)

If your main Sakan Arish GitHub repository is **public**, do **not** run backups in it (the workflow guard will block it). Instead:

1. Create a new **private** repository (e.g., `sakan-arish-backups`).
2. Add only these 3 files to the private repo:
   - `.github/workflows/weekly-backup.yml`
   - `scripts/backup-storage.mjs`
   - `package.json` + `package-lock.json` (or install `@supabase/supabase-js` directly in the workflow)
3. Configure the 4 required GitHub Secrets (`SUPABASE_DB_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BACKUP_ENCRYPTION_PASSPHRASE`) in the **private** repository settings.
4. Remove or disable `.github/workflows/weekly-backup.yml` from the public app repository.
5. Trigger a manual run (`workflow_dispatch`) in the private repo and confirm the encrypted `.gpg` artifact appears under Actions → Artifacts.

---

## 4. Restore Test (Run Monthly on a Disposable Test Project)

Never assume a backup works until you have tested restoring it:

1. Download the latest `sakan-arish-backup-*.tar.gz.gpg` artifact.
2. Decrypt and extract it into a temporary directory:
   ```bash
   gpg --decrypt --output backup.tar.gz sakan-arish-backup-YYYYMMDD-HHMMSS.tar.gz.gpg
   mkdir -p restore-test && tar -xzf backup.tar.gz -C restore-test
   ```
3. Verify the dump archive is readable without errors:
   ```bash
   pg_restore --list restore-test/db.dump | head -n 40
   ```
4. Restore into a **dedicated test/disposable Supabase or local Postgres database** (never production):
   ```bash
   pg_restore \
     --dbname="$TEST_DB_URL" \
     --clean \
     --if-exists \
     --no-owner \
     --no-privileges \
     restore-test/db.dump
   ```
5. Verify row counts match expected data:
   ```sql
   SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS row_count
   FROM information_schema.tables
   WHERE table_schema = 'public'
   ORDER BY table_name;
   ```
6. Spot-check at least 2–3 image files in `restore-test/property-images/` open cleanly and are non-empty.
7. Delete `backup.tar.gz` and `restore-test/` locally once verification passes.
