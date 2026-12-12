#!/usr/bin/env node
/**
 * Anon-key RLS & Storage Security Verification Script (TEST PROJECT ONLY)
 *
 * Seeds real rows and a storage object using TEST_SUPABASE_SERVICE_ROLE_KEY,
 * then proves that an unauthenticated client using ONLY TEST_SUPABASE_ANON_KEY
 * CANNOT read `property_private`/`submissions`, write `properties`/`submissions`/
 * `property_clicks`, or upload/delete storage files in `property-images`.
 *
 * Strict pass criteria:
 * - Only real permission/RLS denials (42501, PGRST301, HTTP 401/403, or explicit
 *   row-level security policy error) OR 0 affected rows on an existing seeded row
 *   count as PASS.
 * - Missing tables (42P01, PGRST205), network errors, or unexpected errors FAIL.
 * - Verifies via service key that seeded rows/objects remain unchanged.
 * - Always cleans up seeded test data in a `finally` block.
 *
 * Usage (run ONLY against a dedicated TEST/STAGING project, NEVER production):
 *   TEST_SUPABASE_URL="https://<test-ref>.supabase.co" \
 *   TEST_SUPABASE_ANON_KEY="<test-anon-key>" \
 *   TEST_SUPABASE_SERVICE_ROLE_KEY="<test-service-role-key>" \
 *   node scripts/verify-rls.mjs
 */

import { createClient } from "@supabase/supabase-js";

const testUrl = process.env.TEST_SUPABASE_URL?.trim();
const testAnonKey = process.env.TEST_SUPABASE_ANON_KEY?.trim();
const testServiceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!testUrl || !testAnonKey || !testServiceKey) {
  console.error(
    "Missing TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, or TEST_SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Refusing to fall back to .env.local so this script is never run against production."
  );
  process.exit(2);
}

if (
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  testUrl === process.env.NEXT_PUBLIC_SUPABASE_URL.trim()
) {
  console.error(
    "TEST_SUPABASE_URL matches NEXT_PUBLIC_SUPABASE_URL. Aborting to protect production."
  );
  process.exit(2);
}

const admin = createClient(testUrl, testServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const anon = createClient(testUrl, testAnonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PERMISSION_CODES = new Set(["42501", "PGRST301"]);

function isRealPermissionError(error, status) {
  if (!error) return false;
  if (status === 401 || status === 403) return true;
  if (error.status === 401 || error.status === 403) return true;
  if (error.statusCode === "403" || error.statusCode === 403) return true;
  if (error.code && PERMISSION_CODES.has(String(error.code))) return true;
  const msg = String(error.message || "").toLowerCase();
  return (
    msg.includes("row-level security") ||
    msg.includes("permission denied") ||
    msg.includes("violates row-level security")
  );
}

const results = [];

function record(name, passed, detail) {
  results.push({ name, passed, detail });
}

async function expectDenied(name, fn, { allowEmptyOnExisting = false } = {}) {
  try {
    const res = await fn();
    const { data, error, status } = res || {};

    if (error) {
      if (isRealPermissionError(error, status)) {
        record(name, true, `Denied by RLS/permission (${error.code || status || error.statusCode || "policy"}): ${error.message}`);
      } else {
        record(name, false, `Unexpected non-RLS error (${error.code || status || "error"}): ${error.message}`);
      }
      return;
    }

    if (allowEmptyOnExisting && Array.isArray(data) && data.length === 0) {
      record(name, true, "Returned 0 rows on existing seeded row (filtered by RLS)");
      return;
    }

    record(name, false, `UNEXPECTED SUCCESS! Data: ${JSON.stringify(data)}`);
  } catch (err) {
    record(
      name,
      false,
      `Exception (network/runtime error is NOT a PASS): ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

async function run() {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const seedCode = `RLS-${suffix}`.slice(0, 20);
  const seedTitle = `RLS Seed Property ${suffix}`;
  const seedPhone = "01099999999";
  const seedStoragePath = `rls-test/${suffix}.webp`;

  let seededPropertyId = null;
  let seededSubmissionId = null;
  let seededClickId = null;
  let seededStorageUploaded = false;

  try {
    // --- Seed test fixtures with service role ---
    const { data: prop, error: propErr } = await admin
      .from("properties")
      .insert({
        code: seedCode,
        title: seedTitle,
        area: "al_masaeed",
        gender: "male",
        rental_type: "bed",
        price: 1500,
      })
      .select("id")
      .single();
    if (propErr || !prop) {
      throw new Error(`Failed seeding property: ${propErr?.message || "no data"}`);
    }
    seededPropertyId = prop.id;

    const { error: privErr } = await admin.from("property_private").insert({
      property_id: seededPropertyId,
      owner_phone: seedPhone,
    });
    if (privErr) {
      throw new Error(`Failed seeding property_private: ${privErr.message}`);
    }

    const { data: sub, error: subErr } = await admin
      .from("submissions")
      .insert({
        owner_name: "RLS Seed Owner",
        owner_phone: seedPhone,
        title: `RLS Seed Submission ${suffix}`,
        area: "al_masaeed",
        gender: "male",
        rental_type: "bed",
        price: 1500,
      })
      .select("id")
      .single();
    if (subErr || !sub) {
      throw new Error(`Failed seeding submission: ${subErr?.message || "no data"}`);
    }
    seededSubmissionId = sub.id;

    const { data: click, error: clickErr } = await admin
      .from("property_clicks")
      .insert({ property_id: seededPropertyId })
      .select("id")
      .single();
    if (clickErr || !click) {
      throw new Error(`Failed seeding property_click: ${clickErr?.message || "no data"}`);
    }
    seededClickId = click.id;

    const dummyWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const { error: upErr } = await admin.storage
      .from("property-images")
      .upload(seedStoragePath, dummyWebp, { contentType: "image/webp" });
    if (upErr) {
      throw new Error(`Failed seeding storage file: ${upErr.message}`);
    }
    seededStorageUploaded = true;

    // --- Attempt forbidden anon operations against real seeded rows ---
    await expectDenied("INSERT properties (anon)", () =>
      anon.from("properties").insert({
        code: `A-${suffix}`.slice(0, 20),
        title: "Unauthorized Insert",
        area: "al_masaeed",
        gender: "male",
        rental_type: "bed",
        price: 999,
      })
    );

    await expectDenied(
      "UPDATE existing property (anon)",
      () =>
        anon
          .from("properties")
          .update({ title: "Hacked Title" })
          .eq("id", seededPropertyId)
          .select("id"),
      { allowEmptyOnExisting: true }
    );

    await expectDenied(
      "DELETE existing property (anon)",
      () =>
        anon
          .from("properties")
          .delete()
          .eq("id", seededPropertyId)
          .select("id"),
      { allowEmptyOnExisting: true }
    );

    await expectDenied("INSERT submissions (anon)", () =>
      anon.from("submissions").insert({
        owner_name: "Unauthorized",
        owner_phone: "01000000000",
        title: "Unauthorized Submission",
        area: "al_masaeed",
        gender: "male",
        rental_type: "bed",
        price: 999,
      })
    );

    await expectDenied(
      "SELECT existing submission (anon)",
      () => anon.from("submissions").select("id, owner_phone").eq("id", seededSubmissionId),
      { allowEmptyOnExisting: true }
    );

    await expectDenied(
      "UPDATE existing submission (anon)",
      () =>
        anon
          .from("submissions")
          .update({ status: "approved" })
          .eq("id", seededSubmissionId)
          .select("id"),
      { allowEmptyOnExisting: true }
    );

    await expectDenied(
      "DELETE existing submission (anon)",
      () =>
        anon
          .from("submissions")
          .delete()
          .eq("id", seededSubmissionId)
          .select("id"),
      { allowEmptyOnExisting: true }
    );

    await expectDenied("INSERT property_clicks directly (anon)", () =>
      anon.from("property_clicks").insert({ property_id: seededPropertyId })
    );

    await expectDenied(
      "SELECT existing property_private (anon)",
      () =>
        anon
          .from("property_private")
          .select("property_id, owner_phone")
          .eq("property_id", seededPropertyId),
      { allowEmptyOnExisting: true }
    );

    await expectDenied("Storage upload property-images (anon)", () =>
      anon.storage
        .from("property-images")
        .upload(`rls-test/anon-${suffix}.webp`, dummyWebp, {
          contentType: "image/webp",
        })
    );

    await expectDenied(
      "Storage delete existing file in property-images (anon)",
      () => anon.storage.from("property-images").remove([seedStoragePath]),
      { allowEmptyOnExisting: true }
    );

    // --- Confirm seeded data is unchanged via service role ---
    const { data: checkProp, error: checkPropErr } = await admin
      .from("properties")
      .select("title")
      .eq("id", seededPropertyId)
      .single();
    record(
      "Verify seeded property unchanged (service role)",
      !checkPropErr && checkProp?.title === seedTitle,
      checkPropErr ? checkPropErr.message : `title="${checkProp?.title}"`
    );

    const { data: checkSub, error: checkSubErr } = await admin
      .from("submissions")
      .select("status")
      .eq("id", seededSubmissionId)
      .single();
    record(
      "Verify seeded submission unchanged (service role)",
      !checkSubErr && checkSub?.status === "pending",
      checkSubErr ? checkSubErr.message : `status="${checkSub?.status}"`
    );

    const { data: checkFile, error: checkFileErr } = await admin.storage
      .from("property-images")
      .download(seedStoragePath);
    record(
      "Verify seeded storage file still exists (service role)",
      !checkFileErr && !!checkFile,
      checkFileErr ? checkFileErr.message : "File still intact"
    );
  } finally {
    // --- Always clean up seeded test data ---
    if (seededClickId) {
      await admin.from("property_clicks").delete().eq("id", seededClickId);
    }
    if (seededPropertyId) {
      await admin.from("property_private").delete().eq("property_id", seededPropertyId);
      await admin.from("properties").delete().eq("id", seededPropertyId);
    }
    if (seededSubmissionId) {
      await admin.from("submissions").delete().eq("id", seededSubmissionId);
    }
    if (seededStorageUploaded) {
      await admin.storage.from("property-images").remove([seedStoragePath]);
    }
  }

  let failed = 0;
  console.log("\n=== Strict Anon-Key RLS Verification Results ===");
  for (const r of results) {
    console.log(`[${r.passed ? "PASS" : "FAIL"}] ${r.name} -> ${r.detail}`);
    if (!r.passed) failed++;
  }

  if (failed > 0) {
    console.error(`\n${failed} check(s) FAILED!`);
    process.exit(1);
  }
  console.log(`\nAll ${results.length} strict RLS security checks PASSED.`);
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
