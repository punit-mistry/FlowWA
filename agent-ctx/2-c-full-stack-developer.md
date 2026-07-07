# Task 2-c — Bulk Messaging view

Agent: full-stack-developer
Task: Build Bulk Messaging view (rich composer + live WhatsApp preview)

## What I built
- `/home/z/my-project/src/components/views/messaging-view.tsx` — single "use client" file, named export `MessagingView`, ~900 LOC.
- Replaced the placeholder `Loading messaging…` stub.

## Architecture
- Two-column responsive grid (`lg:grid-cols-[1fr_380px] items-start`).
- LEFT column: Recipients panel → Message composer → Send options → Validation summary → Send button.
- RIGHT column: sticky live WhatsApp phone preview (`lg:sticky lg:top-6`).
- Collapses to single column on mobile (preview below composer).

## Key features
1. **Recipients panel** — Tabs (Paste numbers / CSV). Paste parses comma/newline phones into "Recipient N" placeholders; CSV parses `Name,Phone,Email,Company` header. Live count pills (Total/Valid/Dup/Bad). Scrollable parsed preview (`max-h-48 overflow-y-auto scroll-thin`) with avatar, name, mono phone, status badge. Validation: regex `^\+?\d{10,15}$`, duplicate detection by normalized phone, simulated opt-out via hash.
2. **Message composer** — Toolbar with Bold/Italic/Strike/Mono/Line-break (inserts WhatsApp markdown `*`, `_`, `~`, `` ` `` at selection), emoji Popover (50 emojis, 10-col grid), attachment DropdownMenu (Image/Video/Document/Audio). Large textarea with cursor-restoring inserts. Attachment chip card. Variable chips bar: `{{name}}` `{{phone}}` `{{email}}` `{{company}}` `{{date}}` `{{time}}`.
3. **Send options** — Segmented control (ToggleGroup) Instant/Scheduled/Recurring. Instant → min/max delay Sliders (1000-10000ms). Scheduled → datetime-local input. Recurring → frequency Select + time input. Campaign name input. AnimatePresence crossfade between modes.
4. **Validation summary** — Green when ready (CheckCircle2, "Ready to send to N valid recipients" + contextual details). Amber when blocked (AlertTriangle, bullet warnings).
5. **Send button** — Disabled when blocked; gradient emerald→teal; POSTs `/api/campaigns` with filtered valid recipients; success toast "Campaign started" with action "View monitoring" → `setView('campaigns')`.
6. **Live WhatsApp preview** — 320px phone mockup with frame, notch, status bar (time + Signal/Wifi/Battery), WhatsApp chat header (gradient avatar + name + "online" + theme toggle + Video/Phone/MoreVertical icons), chat area (dark/light) with encryption notice + date chip, outbound emerald bubble with tail, WhatsApp formatting rendered (`*bold*`/`_italic_`/`~strike~`/`` `mono` ``), variable interpolation from first valid recipient (fallback Vikram Patel), attachment renders (image promo card / video play overlay / PDF card / audio waveform), timestamp + CheckCheck read receipts, decorative input bar with Mic button. Dark/light toggle (button on phone header + external button). Updates instantly via useMemo.

## Design language
- Premium SaaS, emerald/teal primary, NO indigo/blue (read receipts use `text-teal-50` instead of WhatsApp blue).
- `rounded-xl` cards, `p-5`, theme tokens only, dark mode default.
- Lucide icons throughout, framer-motion subtle (header fade-in, attachment chip height animation, mode crossfade, bubble entrance).
- Responsive (mobile-first; preview stacks below on small screens).

## Validation
- `bun run lint` → 0 errors / 0 warnings.
- Dev log shows clean recompile and `GET / 200`.

## API contract honored
`POST /api/campaigns` body `{name, message, recipients:[{name,phone,email,company}], schedule?, delayMin, delayMax, mediaType?, mediaUrl?}` — server simulates progress for instant campaigns.

## Notes for downstream agents
- This view navigates to `campaigns` view via `setView('campaigns')` after a successful send. The campaigns view should display the newly created campaign.
- The view assumes a connected WhatsApp session exists (the API returns 400 otherwise — handled with a sonner error toast).
- Pre-filled sample data (CSV recipients + Diwali message) makes the preview immediately impressive on first render; user can Reset to clear.
