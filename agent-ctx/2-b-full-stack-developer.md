# Task 2-b — Contacts CRM View

**Agent**: full-stack-developer
**Task**: Build `/home/z/my-project/src/components/views/contacts-view.tsx` — the Contacts CRM view for FlowWA.

## Work Log
1. Read prior worklog (Task 1) — emerald/zinc palette, dark default, single-route SPA, `useApp()` nav store, shared types in `@/lib/types`, contacts API at `/api/contacts` with GET (q/tag), POST (single or bulk), PATCH, DELETE.
2. Inspected existing scaffolding: `src/lib/store.ts`, `src/lib/types.ts` (Contact shape), `src/lib/serialize.ts` (serializeContact), `src/app/api/contacts/route.ts` + `[id]/route.ts`, `src/app/globals.css` (scroll-thin, glass, gradient-mesh utilities), `dashboard-view.tsx` for design language reference, shadcn UI exports for sheet/dialog/tabs/dropdown/table.
3. Wrote `contacts-view.tsx` — single file, ~900 LOC, fully functional CRM:
   - **Header**: title + subtitle + Import / Export CSV / Add Contact buttons.
   - **Stats row**: 4 stat cards (Total, With email, Opted-out, Tagged) with emerald/teal/rose/amber accents.
   - **Toolbar**: debounced search (300ms) hitting `?q=`, tag-filter dropdown with per-tag counts, result count, animated bulk-action bar (AnimatePresence height animation).
   - **Table**: checkbox (bulk select), gradient avatar initials + name + email, phone (mono), company, tags (badges w/ overflow), last activity (relative), messages, agent, opt-out badge overlay on avatar, row hover/selected states, row click → Sheet, per-row dropdown (View / Open conversation / Delete).
   - **Sheet** (right side): avatar + name + phone header, Open conversation button (calls `setView('inbox')`), stat strip (messages, last active, added date), inline-editable profile fields (name, phone, email, company), assigned agent (read-only), editable tags (add via Enter or button, remove via X), opt-out switch (PATCH), notes textarea + Save button, footer Delete contact.
   - **Bulk actions**: Delete N (with confirm), Add tag (dialog w/ input), Export selected.
   - **Import dialog**: Tabs (Paste numbers / CSV), live preview table with status badges (Valid / Invalid / Duplicate / Opted-out — opt-out detected against existing contacts), header auto-detect for CSV, count summary, import only valid rows → POST bulk → toast → refresh.
   - **Add Contact dialog**: name, phone (mono, validated), email, company, tags (comma), notes.
   - **Export CSV**: client-side Blob download with BOM for Excel UTF-8.
   - **Loading skeleton** (table-shape), **empty state** with Import/Add CTAs.
   - **Avatar gradient**: deterministic `hsl(hash%360) 65% 50%` → `hsl((+40)%360) 60% 42%`.
   - framer-motion subtle row fade-in, motion.tr used directly (preserves shadcn border styling via explicit classes), AnimatePresence for bulk bar.
4. Ran `bun run lint` → passes clean. Confirmed dev log shows successful compile (`✓ Compiled in 903ms`).

## Stage Summary
- File written to `src/components/views/contacts-view.tsx`, exported `ContactsView()`.
- All API contracts honored: GET list with q+tag, POST single/bulk, PATCH partial, DELETE.
- Long table wrapped in `max-h-[60vh] overflow-y-auto scroll-thin` with sticky header.
- Premium emerald/teal palette, dark-mode theme tokens throughout, rounded-xl, p-5/p-6 spacing, gap-4.
- Responsive: stats grid `grid-cols-2 lg:grid-cols-4`, toolbar stacks on mobile, sheet full-width on mobile / max-w-md on desktop.
- No TODOs, no tests, no new routes — only the one view file.
