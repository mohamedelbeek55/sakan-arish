#!/usr/bin/env node
/**
 * Downloads all files from the Supabase `property-images` bucket into a local directory.
 * Intended ONLY for CI/offline backup jobs (never imported by the Next.js app).
 *
 * Required env vars:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   BACKUP_STORAGE_DIR (default: ./backup-tmp/property-images)
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const outDir = process.env.BACKUP_STORAGE_DIR?.trim() || "./backup-tmp/property-images";
const bucket = "property-images";

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function listAllFiles(prefix = "") {
  const files = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });

    if (error) {
      throw new Error(`Failed listing "${prefix}": ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const item of data) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        // Folder entry
        const nested = await listAllFiles(fullPath);
        files.push(...nested);
      } else {
        files.push(fullPath);
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return files;
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const files = await listAllFiles("");
  console.log(`Found ${files.length} file(s) in bucket "${bucket}".`);

  for (const filePath of files) {
    const { data, error } = await supabase.storage.from(bucket).download(filePath);
    if (error || !data) {
      throw new Error(`Failed downloading "${filePath}": ${error?.message || "empty"}`);
    }

    const destPath = path.join(outDir, filePath);
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    const buffer = Buffer.from(await data.arrayBuffer());
    fs.writeFileSync(destPath, buffer);
  }

  console.log(`Downloaded ${files.length} file(s) to ${outDir}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
