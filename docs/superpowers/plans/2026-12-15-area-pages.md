# Area Pages Uniqueness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make each of the 19 Tehran neighborhood pages a genuinely unique local landing page (3-4 real paragraphs + 3 local FAQs + street coverage list), while merging 3 low-demand neighborhoods into their neighbor with 301 redirects, bringing shared text from 63-73% down below 45%.

**Architecture:** Extend the `Area` data model with `coverage` and `faqs`, render them in the existing `/areas/[slug]/` template, remove three entries from the data files and 301 their old slugs in Apache `.htaccess`, then rewrite content in two waves (north first). Uniqueness is enforced by a new audit script that measures shingle overlap against the built `out/` directory.

**Tech Stack:** Next.js 15 static export (`output: 'export'`), TypeScript, Apache `.htaccess` on MihanWebHost, Node 22 audit scripts (no test framework in repo — verification is audit scripts + `npm run build` + the CI `verify-deploy` step).

**Spec:** `docs/superpowers/specs/2026-12-12-area-pages-design.md`

## Global Constraints

- Title ≤ 60 chars, description ≤ 160 chars, exactly one `<h1>`, self-referencing canonical, `index, follow` — enforced by `scripts/audit-meta.mjs` (must stay at 0 issues).
- Shared 6-word shingle ratio per area page ≤ 45%; unique words ≥ 220 — enforced by `scripts/audit-area-content.mjs`.
- No fabricated claims: content may use geography/streets/landmarks, access routes, building context, and capabilities already stated on the site (workshop in Saadat-abad, 3-month written warranty, invoice, free diagnosis when repaired, collection + return for workshop repairs, arrival windows already in data, Bale for estimates). Never invent repair counts, customer counts, or guaranteed times.
- Phone is `09352111146` (Latin digits, single format) — do not restate it inside new paragraphs; it lives in the template.
- Sitemap must have exactly 77 URLs after the 3 merges (currently 80).
- Persian copy must be natural prose, not synonym spinning: each paragraph must add a different fact.
- Deploy = push to `main`; a green run requires `verify-deploy.mjs` to pass in CI.

## Review Focus

1. **Merged page titles exceed 60 chars** (two neighborhood names + brand) — most likely on `sadeghieh` and `ray`. Test: `node scripts/audit-meta.mjs` after each content task; it fails on any `TITLE>60`.
2. **Stale `nearby` arrays pointing at removed slugs** (`majidieh`, `azadi`, `pirouzi`) produce dead internal links — TS does not catch string arrays. Test: `node scripts/audit-area-content.mjs` reports `stale nearby` and exits 1 under `--strict`; grep in Task 2 step 4.
3. **Fabricated local facts slip into new paragraphs** (repair counts, "میزان تقاضا", guaranteed times). Test: Task 3/4/5 review step explicitly checks each paragraph against the allowed-fact list above; any claim not on the list is rewritten.
4. **301s never take effect** because `RedirectMatch` conflicts with the existing `RewriteEngine On` rules or runs in the wrong order. Test: `scripts/verify-deploy.mjs` already fetches `/about/index.html`; add `/areas/majidieh/`, `/areas/azadi/`, `/areas/pirouzi/` (with and without trailing slash) expecting 301, run against live after deploy.
5. **Area index page count/description drift** — `/areas/` renders `areas.length` in its description, so it changes from 19 to 16 automatically; its title/description must stay ≤60/≤160. Test: `node scripts/audit-meta.mjs` (covers `/areas/`).
6. **FAQPage schema emitted from the shared fallback** when a page lacks `faqs` — page would look complete but be duplicate. Test: `scripts/audit-area-content.mjs` counts `<script type="application/ld+json">` FAQPage blocks per area page; `--strict` requires 3 questions from page data.

---

### Task 1: Data model, template rendering, and the uniqueness audit tool

**Files:**
- Modify: `src/data/areas/types.ts:6-19` (Area type)
- Modify: `src/app/areas/[slug]/page.tsx:37-42,86-89,131-135` (FAQ block, intro block)
- Create: `scripts/audit-area-content.mjs`

**Interfaces:**
- Consumes: nothing new; reads built `out/` HTML like `scripts/audit-meta.mjs` does.
- Produces: `Area.coverage?: string[]`, `Area.faqs?: { q: string; a: string }[]` (optional so every intermediate commit still builds; the audit enforces presence). Template renders `area.coverage` chips and uses `area.faqs ?? areaFaqs` (the existing shared `areaFaqs` const) for both `<FaqAccordion withSchema>` and any FAQ schema. Audit script CLI: `node scripts/audit-area-content.mjs [--strict]`, exit 0 by default (report mode), exit 1 under `--strict` when any page violates thresholds.

- [ ] **Step 1: Write the audit script `scripts/audit-area-content.mjs`**

Behavior (mirror the measurement already proven in `out/`): read `out/sitemap.xml`, take every `/areas/<slug>/` URL (excluding `/areas/`), strip tags from the `<article>` element, build 6-word shingles, compute (a) ratio of each page's shingles that also appear in **every** other area page (shared), (b) unique word count = words minus words appearing in ≥2 other pages, (c) count of FAQ `<li>`/question entries and `FAQPage` JSON-LD `mainEntity` length, (d) number of coverage chips rendered (class or section marker added in Step 2), (e) any `href="/areas/<slug>/"` whose slug is not in the sitemap. Print a per-page table; `--strict` exits 1 if shared > 45, unique < 220, faqs ≠ 3, coverage < 4, or stale nearby > 0.

- [ ] **Step 2: Run it in report mode to capture the baseline**

Run: `node scripts/audit-area-content.mjs`
Expected: 19 pages, shared 63–73%, faqs shows the shared 4, no coverage chips. (Baseline recorded in the spec; used to prove improvement later.)

- [ ] **Step 3: Add `coverage` and `faqs` to the `Area` type**

In `src/data/areas/types.ts`, after `intro`:
```ts
/** خیابان‌ها و نشانه‌های واقعی همان محدوده (۴–۷ مورد) */
coverage?: string[];
/** سه پرسش مخصوص همان محله */
faqs?: { q: string; a: string }[];
```

- [ ] **Step 4: Render coverage chips and area FAQs in the template**

In `src/app/areas/[slug]/page.tsx`:
- after the `area.intro.map(...)` block, add a section titled `پوشش این محدوده` rendering `area.coverage` as pill chips (reuse the existing pill classes from the nearby block, `aria-hidden`-safe `<ul>`), wrapped in `<div data-area-coverage>` so the audit can count it.
- replace `faqs={areaFaqs}` with `faqs={area.faqs ?? areaFaqs}`.
- Keep exactly one `<h1>` (the existing one); the coverage heading must be `<h2>` or `<p>`.

- [ ] **Step 5: Build and confirm no visual/regression break**

Run: `npm run build 2>&1 | Select-Object -Last 3` then `node scripts/audit-meta.mjs | Select-Object -First 4`
Expected: build succeeds; audit-meta reports `صفحات: 80`, title/desc ranges unchanged, 0 issues.

- [ ] **Step 6: Commit**

```bash
git add src/data/areas/types.ts "src/app/areas/[slug]/page.tsx" scripts/audit-area-content.mjs
git commit -m "Area pages: add coverage/faqs fields to data model, render street chips + per-area FAQ fallback, add uniqueness audit script"
```

---

### Task 2: Merge 3 neighborhoods with 301 redirects

**Files:**
- Modify: `src/data/areas/east-south.ts` (remove `majidieh`, `pirouzi`; rename `narmak` → «نارمک و مجیدیه», `ray` → «ری و پیروزی»; fix `nearby`)
- Modify: `src/data/areas/central-west.ts` (remove `azadi`; rename `sadeghieh` → «صادقیه و آزادی»; fix `nearby`)
- Modify: `public/.htaccess` (301 rules)
- Modify: `scripts/verify-deploy.mjs` (redirect assertions)

**Interfaces:**
- Consumes: `Area` type from Task 1 (optional `coverage`/`faqs` — this task does not add content yet).
- Produces: 16 areas; slugs `narmak`, `sadeghieh`, `ray` are the surviving targets; removed slugs `majidieh`, `azadi`, `pirouzi` are 301 targets in `.htaccess`. `verify-deploy.mjs` gains a constant `MERGED_SLUGS = ['majidieh', 'azadi', 'pirouzi']` checked against `TARGETS = { majidieh: '/areas/narmak/', azadi: '/areas/sadeghieh/', pirouzi: '/areas/ray/' }`.

- [ ] **Step 1: Remove the three entries and rename the survivors**

`east-south.ts`: delete the objects with `slug: 'majidieh'` and `slug: 'pirouzi'`; set `narmak.name = 'نارمک و مجیدیه'`, `ray.name = 'ری و پیروزی'`. Update their `seoTitle`/`seoDescription` to name both neighborhoods (leave them under 60/160 — `audit-meta` verifies).
`central-west.ts`: delete the object with `slug: 'azadi'`; set `sadeghieh.name = 'صادقیه و آزادی'` and update title/description likewise.

- [ ] **Step 2: Fix every `nearby` array that referenced a removed slug**

Replace: `majidieh` → `narmak`, `azadi` → `sadeghieh`, `pirouzi` → `ray` in the arrays for `tehranpars`, `narmak`, `dolat-abad`, `afsarieh`, `shahran`, `ekbatan` (grep first: `grep -n "majidieh\|azadi\|pirouzi" src/data/areas/*.ts`).

- [ ] **Step 3: Add 301s to `public/.htaccess`**

Append a commented block (place it **after** the HTTPS/www rule and **before** the `<IfModule mod_headers.c>` block):
```apache
# ── ادغام محله‌ها: اسلاگ قدیمی ۳۰۱ به صفحه مقصد ────────────────────────────────
RedirectMatch 301 ^/areas/majidieh/?$ /areas/narmak/
RedirectMatch 301 ^/areas/azadi/?$ /areas/sadeghieh/
RedirectMatch 301 ^/areas/pirouzi/?$ /areas/ray/
```

- [ ] **Step 4: Verify no stale reference remains**

Run: `grep -rn "majidieh\|azadi\|pirouzi" src/ public/.htaccess`
Expected: only the three `RedirectMatch` lines in `.htaccess` (and `azadi` must not appear inside `sadeghieh`'s nearby array).

- [ ] **Step 5: Add redirect assertions to `verify-deploy.mjs`**

Next to the existing `/about/index.html → 301` check, loop `MERGED_SLUGS` and assert `get('/areas/<slug>/')` returns 301 with `location` ending in the target; assert `get('/areas/<slug>')` (no trailing slash) also returns 301. Add `local=16` expectation: compare `sitemapUrls.filter(p => p.startsWith('/areas/')).length` to 16 and fail otherwise.

- [ ] **Step 6: Build and audit**

Run: `npm run build 2>&1 | Select-Object -Last 3; node scripts/audit-meta.mjs | Select-Object -First 4; node scripts/audit-area-content.mjs`
Expected: build green; sitemap now 77 URLs (`audit-meta` reports `صفحات: 77`); area audit reports 16 pages; no stale nearby.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Area pages: merge majidieh->narmak, azadi->sadeghieh, pirouzi->ray with 301 redirects and verify-deploy assertions"
```

---

### Task 3: Content wave 1 — the 7 northern neighborhoods

**Files:**
- Modify: `src/data/areas/west.ts` (`saadat-abad`, `ponak`, `shahrak-gharb`, `jordan`, `vanak`, `tajrish`)
- Modify: `src/data/areas/central-west.ts` (`gisha`)

**Interfaces:**
- Consumes: `Area.coverage`, `Area.faqs` from Task 1.
- Produces: each of the 7 pages passes `--strict` thresholds (shared ≤45%, unique ≥220, faqs = 3, coverage ≥4).

- [ ] **Step 1: Rewrite `intro` to 3–4 paragraphs for each of the 7**

Each page gets paragraphs that each carry a different fact, drawn only from the allowed-fact list. Structure used across pages (content differs per page): (1) geography — which boulevards/streets/landmarks the area contains and which service center it is served from, (2) access — the actual route and the arrival window already declared in `arrival`, (3) building context — what a technician does differently there (elevator/parking constraints, tower access, office vs residential), (4) service fit — which of the four money services suit that building stock, phrased as what the team can do, never as demand statistics.

- [ ] **Step 2: Add `coverage` (4–7 real streets/landmarks) and 3 `faqs` per page**

FAQs must be about that neighborhood (coverage of a nearby landmark, access/parking, on-site vs workshop) and their answers must only restate facts already on the site.

- [ ] **Step 3: Run the uniqueness audit on just these pages**

Run: `node scripts/audit-area-content.mjs`
Expected: the 7 northern pages show shared ≤ 45% and unique ≥ 220; other pages still above 45% (not yet rewritten).

- [ ] **Step 4: Claim review before committing**

Read the 7 rewritten `intro` blocks and 21 FAQ answers one by one. Every factual sentence must be traceable to: geography/streets/landmarks, the route and the `arrival` window already in the data, building access context, or a capability already stated elsewhere on the site (workshop in Saadat-abad, 3-month warranty, invoice, free diagnosis when repaired, collection + return, Bale estimate). Rewrite any sentence that claims repair counts, customer counts, demand levels, or guaranteed timing. Record in the commit message that claims were checked.

- [ ] **Step 5: Run metadata + schema audits**

Run: `node scripts/audit-meta.mjs; node scripts/audit-jsonld.mjs`
Expected: 0 issues, 0 parse errors, sitemap 77 URLs.

- [ ] **Step 6: Commit**

```bash
git add src/data/areas/west.ts src/data/areas/central-west.ts
git commit -m "Area content wave 1 (north Tehran): unique 3-4 paragraphs, street coverage and 3 local FAQs for saadat-abad, ponak, shahrak-gharb, jordan, vanak, tajrish, gisha"
```

---

### Task 4: Content wave 1 — the 3 merged pages

**Files:**
- Modify: `src/data/areas/east-south.ts` (`narmak`, `ray`)
- Modify: `src/data/areas/central-west.ts` (`sadeghieh`)

**Interfaces:**
- Consumes: Task 2 renames (`نارمک و مجیدیه`, `صادقیه و آزادی`, `ری و پیروزی`).
- Produces: merged pages pass `--strict`, and their `coverage`/`intro`/`faqs` cover **both** neighborhood names (a reader landing from the old slug must find the name they searched).

- [ ] **Step 1: Write 3–4 paragraphs + coverage + 3 FAQs for each merged page**

Each page must mention both neighborhoods in the first paragraph and in at least one FAQ; `coverage` lists streets from both. Same allowed-fact list as Task 3, and the same claim review (Task 3 Step 4) applies to these 3 pages.

- [ ] **Step 2: Run audits**

Run: `node scripts/audit-area-content.mjs; node scripts/audit-meta.mjs`
Expected: 10 of 16 pages now pass `--strict`; merged titles ≤ 60 chars (watch `صادقیه و آزادی`).

- [ ] **Step 3: Commit**

```bash
git add src/data/areas/east-south.ts src/data/areas/central-west.ts
git commit -m "Area content wave 1 (merged pages): unique content covering both neighborhoods for narmak+majidieh, sadeghieh+azadi, ray+pirouzi"
```

---

### Task 5: Deploy wave 1 and verify live

**Files:** none new; uses existing CI.

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: green run, live 301s, live sitemap 77.

- [ ] **Step 1: Push and watch the workflow**

Run: `git push origin main` then `gh run watch <id> --exit-status --interval 30`
Expected: `build`, `deploy-host`, `deploy-pages` all `success`, including `Verify deployed build (integrity)`.

- [ ] **Step 2: Confirm redirects and sitemap live**

Run: `curl.exe -s -o NUL -w "%{http_code} %{redirect_url}\n" https://pich-goshti.ir/areas/majidieh/` (and `azadi`, `pirouzi`, each also without trailing slash); `curl.exe -s https://pich-goshti.ir/sitemap.xml | grep -c "<loc>"`
Expected: `301` to `/areas/narmak/`, `/areas/sadeghieh/`, `/areas/ray/`; sitemap count 77.

- [ ] **Step 3: Confirm rewritten pages are live and unique**

Run: `node scripts/audit-area-content.mjs` pointed at live (reuse the local script only if it reads `out/`; otherwise fetch the 7 pages and compare titles) — minimum: fetch `/areas/tajrish/` and `/areas/narmak/` and confirm new titles and `data-area-coverage` present.
Expected: coverage chips and 3 FAQs visible in HTML.

---

### Task 6: Content wave 2 — the remaining 6 pages

**Files:**
- Modify: `src/data/areas/central-west.ts` (`yousef-abad`, `shahran`, `ekbatan`)
- Modify: `src/data/areas/east-south.ts` (`tehranpars`, `dolat-abad`, `afsarieh`)

**Interfaces:**
- Consumes: same fields/rules as Task 3.
- Produces: all 16 pages pass `--strict`.

- [ ] **Step 1: Rewrite the 6 pages** (same paragraph/coverage/FAQ structure, allowed-fact list and claim review as Task 3 Steps 1 and 4).
- [ ] **Step 2: Run `node scripts/audit-area-content.mjs --strict`**
Expected: exit 0, all 16 pages ≤45% shared, ≥220 unique words, 3 FAQs, ≥4 coverage chips, no stale nearby.
- [ ] **Step 3: Run `node scripts/audit-meta.mjs; node scripts/audit-jsonld.mjs`**
Expected: 0 issues, 0 parse errors.
- [ ] **Step 4: Commit**

```bash
git add src/data/areas/central-west.ts src/data/areas/east-south.ts
git commit -m "Area content wave 2: unique 3-4 paragraphs, coverage and 3 local FAQs for yousef-abad, shahran, ekbatan, tehranpars, dolat-abad, afsarieh"
```

---

### Task 7: Final live verification

**Files:** none.

- [ ] **Step 1: Push and watch the workflow** — all jobs green, `verify-deploy` passes.
- [ ] **Step 2: Run the full host audit** `node scripts/audit-host.mjs --quick`
Expected: 12/12 → 200, 0 problems.
- [ ] **Step 3: Run `node scripts/audit-meta.mjs; node scripts/audit-jsonld.mjs` locally on the final build**
Expected: 0 issues / 0 parse errors, sitemap 77 URLs, 13+ distinct lastmod values.
- [ ] **Step 4: Record before/after numbers in the spec doc** (shared % per page, page count 19 → 16, sitemap 80 → 77) and commit the spec update.
