# CareBridge AccessOS — AI-Native Patient Access Resolution Platform

**One conversation. Multiple healthcare workflows. Verified resolution.**

Interactive prototype demonstrating cross-EHR patient access orchestration across **Scheduling, Pharmacy Refill Coordination, Billing Inquiries, Insurance Eligibility & Prior Authorization, and Referrals** for a regional multi-site health system (`~12 clinics`, `3 mock EHR instances`, `1 CCaaS desk`).

> **Disclaimer:** Synthetic data, simulated integrations. No real PHI, EHRs, or payer credentials are used.

## Key Experiences

- **Patient Experience**: Omnichannel **SMS**, **Web Chat**, and **Voice Call** flows for synthetic patient Sarah Mitchell (`PT10245`) featuring 11-state execution, independent backend readback verification, Resolution Ledger, encrypted document upload links, and natural-language scheduling.
- **Staff Operations (`Agent View` & Live Queue)**: Incoming escalation inbox cards, two-stage Voice Call & Web Chat transfer pickup assigned to team-prefixed agents (`<Team Name> — Ujjwal`), `Voicebot:` / `AI Bot:` → Escalation Handoff → `Agent:` real-time transcripts, SMS-to-caller dispatch on Voice queues, Medical Chart & Live Record Lookup, on-behalf slot booking, department escalation, and `Previous Interaction History (With Transcripts)`.
- **Manager & Gates**: Verified Resolution Rate headline KPIs (baseline vs. current), Secondary Diagnostics, Multi-EHR breakdown, and 7 granular performance filters.
- **Architecture & Moats**: 8-layer platform architecture, **AI Control Center** (7 domain agent prompts), compounding defensibility moats, and interactive 4-endpoint Developer Console.

## Local Development & Build

```powershell
npm install
npm run dev          # Local development server
npm run build        # Type-check + production bundle -> dist/
npm run build:html   # Single-file portable HTML -> standalone/index.html
npm run lint         # Run oxlint checks
```

## Included Deliverables

- `carebridge-prototype.html` — Portable standalone HTML build of the full interactive application
- `CareBridge-AccessOS-Executive-Deck.pptx` — Executive slide deck
