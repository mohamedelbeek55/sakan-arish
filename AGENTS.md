# AGENTS.md — Sakan Arish (سكن طلاب العريش)

Read this first. `README.md` holds setup steps, routes and the design system (colors, RTL, Cairo font); follow it for any UI work.

## Product
- Student housing listings in Arish, Egypt: Sinai University (المساعيد, `al_masaeed`) and Arish University (الضاحية, `al_dahiya`).
- Students browse and filter without accounts and contact via WhatsApp. All messages go to the platform admin's number, not to the owner.
- One admin (the project owner, Mohamed) manages listings at `/admin`.
- Stage: preparing the first production launch for real users. UI is Arabic (Egyptian, friendly), RTL.

## Stack
Next.js 16 (App Router, server actions, `proxy.ts`), React 19, TypeScript, Tailwind v4, shadcn/Radix, Zod, Supabase (Postgres, Auth, Storage, RLS). Schema and policies: `supabase/migration.sql`. Deployed at https://sakan-arish.vercel.app

Key files: `lib/properties-store.ts`, `lib/auth.ts`, `lib/utils.ts`, `lib/monitoring.ts`, `app/actions/property.ts`, `components/admin/PropertyForm.tsx`, `components/home/HomeListingsClient.tsx`.

## Owner decisions
- Launch announcement: a Facebook post inviting property owners and brokers in Arish to list their housing.
- At launch, owners/brokers do NOT fill a web form. They contact on WhatsApp (`/list-your-property` directs them to WhatsApp with clear guidance), and the admin adds the listing from the dashboard.
- Business model: support both direct property owners and real estate brokers (`provider_type`: `owner` / `broker`), with zero platform fees for students and a fixed 500 EGP success fee paid by the listing provider (owner or broker) only when a rental agreement is completed.
- Images stay in **Supabase Storage** for now (with client-side WebP compression: `1280px` full + `480px` `_thumb.webp`).
- Frontend visual redesign comes later. Do not redesign now.

## Proposed / Infrastructure notes
- Stay on Vercel + Supabase; no own server.
- Note on commercial use: once earning revenue, Vercel Hobby is not allowed (upgrade to Vercel Pro or move hosting).
- Legal check: taking a per-rental fee may fall under Egypt's real-estate brokerage law (Law 21/2022 and amendments) — verify with a local lawyer.
- Slogan: «سكنك في العريش.. شوفه على حقيقته قبل ما تروح».

## Tasks, in order
### 1. Security (launch blockers)
- [x] `lib/auth.ts`: fail closed when `ADMIN_EMAIL` is missing (`CONFIG_ERROR` returned instead of passing authenticated users).
- [x] WhatsApp number: remove the `201012345678` fallback (`lib/utils.ts`, `components/property/PropertyCard.tsx`, `components/shared/Footer.tsx`, `app/list-your-property/page.tsx`). When `NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER` is missing, disable/hide CTAs safely.
- [x] RLS: drop `Public submissions insert` in `supabase/migration.sql`, migrate legacy `properties.owner_phone` idempotently into `property_private` before dropping legacy columns, and restrict `property_clicks` direct inserts via rate-limited `public.log_property_click` RPC.
- [x] `next.config.ts`: derive Supabase Storage `remotePatterns` hostname dynamically and add security headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- [x] Server-side URL validation for `youtube_video_url` and `maps_url` (`https:` + allowed hosts only) in `app/actions/property.ts`.
- [x] Strict anon-key RLS verification script (`scripts/verify-rls.mjs`) seeding/checking/cleaning real rows on a **test** project only.
- [ ] Run `scripts/verify-rls.mjs` against a dedicated test Supabase project (not production).
- [ ] Upgrade `next` (`16.4.3` → `16.5.1+`) to resolve the moderate `npm audit` advisory.
- [ ] Verify in the Supabase dashboard: sign-up disabled, admin MFA & strong password, auth rate limits, updated `supabase/migration.sql` applied, admin present in `public.admins`.
- [ ] Confirm Vercel env vars are set (`ADMIN_EMAIL`, `NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`).
- [ ] In-memory rate limits in `app/api/client-error` and `app/actions/property.ts` are per-instance on serverless (DB RPC protects `property_clicks` bursts).

### 2. Performance & Caching
- [x] Scope `proxy.ts` and `lib/supabase/middleware.ts` auth checks strictly to `/admin/:path*` so public pages do not call Supabase Auth.
- [x] Separate cookie-free `createPublicClient()` in `lib/supabase/server.ts` and enable cached public reads (`unstable_cache` + `revalidate = 300` + `updateTag("properties")` / `revalidatePath` in admin actions).
- [x] Cached public reads throw on DB errors (never cache `[]` or `null`), showing `app/error.tsx`.
- [x] Make `/` static (`revalidate = 300`) with hero (`h1`, intro) and default unfiltered listings rendered in initial HTML; client-side filtering/sorting via `HomeListingsClient.tsx` keeps filter URLs working.
- [x] Eliminate duplicate `getAllProperties()` query in `app/page.tsx`, narrow public `SELECT` columns, and aggregate admin click counts in SQL (`public.get_property_click_counts` RPC).
- [x] Images stay in Supabase Storage: generate `1280px` + `480px _thumb.webp` on upload, set `sizes` / `loading="lazy"`, and use `unoptimized` for precompressed Supabase `.webp` files to keep Vercel transformations minimal.
- [x] Delete removed images (and `_thumb.webp` thumbnails) from Supabase Storage during listing edit and full delete.

### 3. Honest content & Business Model
- [x] `app/property/[id]/page.tsx`: remove assumed data («موقف سرفيس 2 دقيقة», «قريب جداً», «طابق مناسب», default «مفروش بالكامل» description, unbacked housing rules). Hide fields when empty, fix `deposit === 0` wording («بدون تأمين»), match utilities text to admin form, and remove hardcoded Wi-Fi/AC badges on `PropertyCard.tsx`.
- [x] Replace «تواصل مع المالك» / «صاحب السكن المعتمد» / «بدون سماسرة» wording across `app/page.tsx`, `app/property/[id]/page.tsx`, `components/shared/Navbar.tsx`, `components/shared/Footer.tsx`, and `app/layout.tsx`: inquiries go to platform admin, free for students, supporting both direct owners and brokers (`provider_type`).
- [x] Show verified/inspected claims only when `last_verified_at` is set.
- [x] Sidebar label «سعر السرير / الشهر» replaced with dynamic `getRentalTypePriceLabel(p.rental_type)`.
- [x] `app/list-your-property/page.tsx`: simplified to direct WhatsApp guidance welcoming both owners and brokers (500 EGP fixed success fee after rental, free for students).

### 4. Operations & Cleanup
- [x] Weekly encrypted backup workflow (`.github/workflows/weekly-backup.yml` + `scripts/backup-storage.mjs` + `docs/BACKUP_AND_RESTORE.md`) with private-repo guard, matching `pg_dump` major version detection, AES-256 encryption, and restore test instructions.
- [x] Basic free-tier error monitoring (`lib/monitoring.ts`, `instrumentation.ts`, hardened `app/api/client-error/route.ts` with rate limit + real streamed body limit + `allowed_mentions: { parse: [] }`, `app/error.tsx`, `app/global-error.tsx`).
- [x] Removed unused submissions UI, server actions, and store (`app/admin/dashboard/submissions/*`, `app/actions/submission.ts`, `lib/submissions-store.ts`) and dead `getAdminEmail()` helper (DB table `public.submissions` intentionally kept).
- [ ] Confirm whether the GitHub repo is private; if public, move the backup workflow to a separate private repo and configure the 4 backup secrets.
- [ ] Run a real restore test (documented in `docs/BACKUP_AND_RESTORE.md`).
- [ ] Optional: configure `ERROR_WEBHOOK_URL` and custom domain.

### Later
- Frontend redesign. WhatsApp bot via WhatsApp Business Platform if volume justifies it.

## WhatsApp Business Templates
### Greeting Message (أول رسالة تلقائية)
```
أهلاً بيك في «سكن طلاب العريش» 👋

لو إنت طالب وبتدور على سكن:
ابعتلي (كود السكن) أو قولي محتاج سكن فين (المساعيد / الضاحية) وشباب ولا بنات، وهبعتلك المتاح فوراً.

لو إنت صاحب سكن أو وسيط عقاري وعايز تعرض مكانك:
ابعت كلمة «عرض سكن» وهرد عليك بالتفاصيل المطلوبة في ثواني 🏠
```

### Owner / Broker Intake Quick Reply (الرد السريع لعرض سكن)
```
أهلاً بحضرتك 👋
عشان ننزل السكن للطلاب بسرعة، ابعتلنا التفاصيل دي (ممكن كتابة أو فويس نوت سريع):
📍 المنطقة (المساعيد / الضاحية) والمكان فين بالظبط (أو لوكيشن):
👥 السكن لمين (طلاب ولا طالبات):
🛏️ التأجير (بالسرير / بالغرفة / شقة كاملة) وكام مكان فاضي:
💰 الإيجار الشهري كام، وشامل الفواتير ولا لأ (والتأمين إن وجد):
🏠 الدور، والمرافق الموجودة (واي فاي، تكييف، سخان، غسالة...):
🤝 حضرتك المالك مباشرة ولا وسيط عقاري؟
📸 ابعت صور حقيقية للسكن (لحد 10 صور أو فيديو قصير) — ورقمك بيُحفظ للإدارة فقط ومش بيظهر للطلاب.
```

## Rules for agents
- Never put `SUPABASE_SERVICE_ROLE_KEY` in client code or commit any secret.
- Never expose `owner_phone` publicly (lives in `property_private`).
- Keep admin checks in every server action and keep RLS enabled.
- One task at a time; run `npm run build` after changes; tick the box here when done.
- Do not invent listing data or marketing claims.
- This file records a review of the main code, not a run of the app or a check of the live Supabase settings.
