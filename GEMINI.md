# CareBridge AccessOS — Project Memory & Architecture Guide

## Product & UX Overview
- **Prototype**: AI-native Patient Access Resolution Platform (**CareBridge AccessOS**) styled in Midnight Navy, Cobalt & Cyan healthcare SaaS palette (`#0B1E40`, `#0052CC`, `#00A8B5`, `#5B47FB`, `#F4F6FA` — CSS tokens `--color-brand-*`). Keep all UI copy, comments, styles, and docs strictly vendor-neutral.
- **Simulation & Safety Rules**: Explicit `"Synthetic data, simulated integrations."` persistent banner on all screens. Patient focus: **Sarah Mitchell (`PT10245`)** across regional post-M&A footprint (12 clinics, 3 mock EHRs: EHR-A Epic Downtown, EHR-B Cerner Westside, EHR-C athenaNorth, 1 CCaaS desk). Executive deck lives separately in `CareBridge-AccessOS-Executive-Deck.pptx`.
- **Top Navigation Tabs** (`src/App.tsx`):
  1. `Overview` (`landing`)
  2. `Patient Experience` (`patient` — default landing screen)
  3. `Staff Operations` (`staff` — keep exact top tab name)
  4. `Manager & Gates` (`manager`)
  5. `Architecture & Moats` (`architecture`)

## Implemented Architecture & Conventions
- **State Store** (`src/store/PlatformContext.tsx`):
  - Single shared in-memory state (`createInitialPlatformState` in `src/data/mockData.ts`) with `Reset Demo`.
  - **11-state workflow engine** requiring backend verification (POST + GET readback) before marking `Verified Resolved` or appending to the Resolution Ledger / Verification Receipt.
  - **Verification Reuse & Secure Links**: Verify once per authenticated session, issue encrypted secure upload links for sensitive docs instead of raw SMS/chat uploads, and bypass verification immediately for emergencies.
  - **Omnichannel & Escalation Rules**:
    - SMS escalations route to Voice Call; typing in a Voice Queue composer sends an **SMS directly to the caller's phone number**.
    - Web Chat supports bidirectional live agent exchange and explicit department escalation (`connectWebChatSpecialist`).
    - AI-managed sessions remain read-only for staff until escalated.
- **Patient Experience** (`src/views/PatientExperienceView.tsx`):
  - Supports **SMS** (native numbered `1/2/3` replies), **Web Chat** (rich cards, bottom portal nav, Department Escalation bar), and **Voice Call** (incoming specialist call ring/pickup, live waveform, initiate call, specialist routing).
  - Natural-language appointment search supports department/doctor/date/timing extraction, cancellation checks, alternative slots, and new-patient fresh session reset.
- **Staff Operations / Agent View** (`src/views/StaffDashboardView.tsx`):
  - Default sidebar tab is **`Agent View`** (`workspace`), alongside **`Live Queue (Escalated)`** (scannable inbox cards showing latest message preview & channel), `Overview`, `Tasks & Workflows`, `Escalations`, and `Supervisor Sampling Audit`.
  - **Assigned Agent Convention**: **Ujjwal** handles escalations with his team name displayed in front (`<Team Name> — Ujjwal`, resolved via `formatUjjwalAgent(teamOrCategory, fallbackCategory)` in `PlatformContext.tsx`).
  - **Agent Console (`AgentCallSimulationPanel`)**: Two-stage incoming pickup (`Incoming Voice Call` / `Incoming Web Chat Escalation`) transitioning into a connected workspace with symmetric structured transcript turns (`Voicebot:` / `AI Bot:` / `Patient:` → `Escalation Handoff` divider → `Agent:` / `Patient:`), direct department escalation controls for both Chat & Voice, and 5 operational tabs (`1. Medical Records & EHR`, `2. Update Verification & Case`, `3. Live Record Lookup` rendered as plain administrative cards synced from `{selectedQueue.ehrSource}`, `4. Book Slot for Patient` dispatching patient confirmations, and `5. Trigger Action`).
  - **Case History Panel**: Every queue case displays **`Previous Interaction History (With Transcripts)`** at the bottom with Mode of Contact, Status, Date & Timestamp, and expandable Transcripts.
- **Manager & Gates** (`src/views/ManagerDashboardView.tsx`):
  - 4 headline metrics (baseline vs. current), Secondary Diagnostics, Multi-EHR & Domain breakdowns with **7 granular filters** (Date Window, EHR Instance, Clinic Site, Workflow Domain, Channel, Resolution Mode, Priority Tier). *(Release Readiness & 90-Day Plan intentionally removed.)*
- **Architecture & Moats** (`src/views/ArchitectureControlView.tsx`):
  - 8-Layer Architecture, **AI Control Center (7 Prompts)** (`SYSTEM_PROMPTS` covering Global, Scheduling, Pharmacy, Billing, Eligibility & PA, Referrals, Human Escalation) with Expand All/Collapse All, Defensibility & Moats, and 4-Endpoint Developer Console.

## Build, Verification & Environment Commands
- **Shell**: Windows PowerShell 5.1 (`;` instead of `&&`, check `$LASTEXITCODE`).
- **Standard Verification Pipeline**:
  1. `npm run build` (`tsc -b && vite build`)
  2. `npm run lint` (`oxlint` — expect `0` errors; 1 pre-existing warning on `usePlatform` export in `src/store/PlatformContext.tsx`)
  3. `npm run build:html; Copy-Item "standalone/index.html" "carebridge-prototype.html" -Force`
- **Deliverable**: Keep standalone bundle [carebridge-prototype.html](carebridge-prototype.html) updated alongside source edits (`standalone/` is gitignored intermediate output).
- **Repository & Live Publishing**:
  - **GitHub Repo**: `https://github.com/ujjwalkshukla/ai-patient-access-platform` (Public; source on `main`, built static site on `gh-pages` with `.nojekyll`).
  - **Live URL**: `https://ujjwalkshukla.github.io/ai-patient-access-platform/` (`vite.config.ts` uses `base: './'` for subpath-safe asset loading; `gh` CLI `repo` scope pushes directly to `gh-pages` without needing Actions `workflow` scope).
