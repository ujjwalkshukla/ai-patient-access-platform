import PptxGenJS from 'pptxgenjs';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'CareBridge AccessOS';
pptx.company = 'CareBridge Health Systems (Synthetic Demo)';
pptx.subject = 'AI-Native Patient Access Resolution Platform';
pptx.title = 'CareBridge AccessOS — Executive Strategy Deck';

const C = {
  navy: '0F2744',
  navyLight: '183B66',
  teal: '0D9488',
  tealDark: '0F766E',
  tealBg: 'F0FDFA',
  tealBorder: '5EEAD4',
  slate900: '0F172A',
  slate700: '334155',
  slate600: '475569',
  slate200: 'E2E8F0',
  slate100: 'F1F5F9',
  slate50: 'F8FAFC',
  amber: 'D97706',
  amberBg: 'FFFBEB',
  amberBorder: 'FCD34D',
  amberDark: '92400E',
  red: 'DC2626',
  redBg: 'FEF2F2',
  redBorder: 'FCA5A5',
  redDark: '991B1B',
  blue: '2563EB',
  blueBg: 'EFF6FF',
  white: 'FFFFFF'
};

const FONT = 'Segoe UI';

function addHeader(slide, tag, title, subtitle, slideNum) {
  // Top persistent synthetic disclaimer bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.3,
    fill: { color: 'FEF3C7' },
    line: { color: 'FCD34D', width: 0.5 }
  });
  slide.addText('Synthetic data, simulated integrations. — Regional multi-site prototype (12 clinics, 3 mock EHRs, 1 CCaaS desk)', {
    x: 0.5,
    y: 0.03,
    w: 12.3,
    h: 0.24,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.amberDark,
    align: 'center'
  });

  // Tag pill
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 0.48,
    w: 3.1,
    h: 0.3,
    rectRadius: 0.15,
    fill: { color: C.tealBg },
    line: { color: C.tealBorder, width: 1 }
  });
  slide.addText(tag.toUpperCase(), {
    x: 0.65,
    y: 0.51,
    w: 3.0,
    h: 0.24,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.tealDark,
    align: 'center'
  });

  // Title & Subtitle
  slide.addText(title, {
    x: 0.6,
    y: 0.85,
    w: 12.1,
    h: 0.48,
    fontFace: FONT,
    fontSize: 23,
    bold: true,
    color: C.navy
  });
  slide.addText(subtitle, {
    x: 0.6,
    y: 1.32,
    w: 12.1,
    h: 0.32,
    fontFace: FONT,
    fontSize: 12,
    color: C.slate600
  });

  // Divider
  slide.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 1.7,
    w: 12.133,
    h: 0,
    line: { color: C.slate200, width: 1 }
  });

  // Footer
  slide.addText(`CareBridge AccessOS  |  Slide ${slideNum} of 9`, {
    x: 0.6,
    y: 7.12,
    w: 12.133,
    h: 0.25,
    fontFace: FONT,
    fontSize: 9.5,
    color: C.slate600,
    align: 'right'
  });
}

// ============================================================
// SLIDE 1: Title & 60-Second Value Proposition
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.navy };

  // Synthetic banner
  s.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.32,
    fill: { color: 'FEF3C7' }
  });
  s.addText('Synthetic data, simulated integrations. — Interactive Prototype & Strategy Deck', {
    x: 0.5,
    y: 0.04,
    w: 12.3,
    h: 0.24,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: C.amberDark,
    align: 'center'
  });

  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.7,
    y: 0.75,
    w: 4.3,
    h: 0.34,
    rectRadius: 0.17,
    fill: { color: C.navyLight },
    line: { color: C.teal, width: 1 }
  });
  s.addText('CAREBRIDGE ACCESSOS  •  AI-NATIVE PATIENT ACCESS', {
    x: 0.75,
    y: 0.8,
    w: 4.2,
    h: 0.24,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: '5EEAD4',
    align: 'center'
  });

  s.addText('One conversation.\nMultiple healthcare workflows.\nVerified resolution.', {
    x: 0.7,
    y: 1.3,
    w: 11.9,
    h: 1.85,
    fontFace: FONT,
    fontSize: 36,
    bold: true,
    color: C.white,
    breakLine: true
  });

  s.addText(
    'End-to-end administrative workflow orchestration across Scheduling, Pharmacy, Billing, Eligibility, Prior Authorization, and Referrals—backed by independent verification.',
    {
      x: 0.7,
      y: 3.3,
      w: 11.5,
      h: 0.6,
      fontFace: FONT,
      fontSize: 14,
      color: 'CBD5E1'
    }
  );

  // Two 60-second value boxes
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.7,
    y: 4.2,
    w: 5.8,
    h: 2.35,
    rectRadius: 0.12,
    fill: { color: C.navyLight },
    line: { color: C.teal, width: 1.2 }
  });
  s.addText('60-SECOND VALUE  •  PATIENT ACCESS HEAD', {
    x: 0.95,
    y: 4.4,
    w: 5.3,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: '5EEAD4'
  });
  s.addText(
    'Cut patient contacts per resolved need from 3.1 to 1.14 and recover 78.5% of cancelled clinic slots without adding call-center headcount.\n\nEvery escalation arrives on your coordinator’s desk with verified identity, EHR payloads, and a recommended next action—eliminating repeat explanations.',
    {
      x: 0.95,
      y: 4.78,
      w: 5.3,
      h: 1.6,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.white
    }
  );

  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.83,
    y: 4.2,
    w: 5.8,
    h: 2.35,
    rectRadius: 0.12,
    fill: { color: '111827' },
    line: { color: '38BDF8', width: 1.2 }
  });
  s.addText('60-SECOND VALUE  •  CHIEF INFORMATION OFFICER (CIO)', {
    x: 7.08,
    y: 4.4,
    w: 5.3,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: '7DD3FC'
  });
  s.addText(
    'Unify 3 post-M&A EHRs behind a deterministic Policy Gateway in 90 days—with zero direct LLM database access and mandatory backend GET verification.\n\nBuilt on a 4-rung release ladder so autonomy unlocks strictly when escalation recall (>=99.5%) and write-back verification (>=98.5%) clear gates.',
    {
      x: 7.08,
      y: 4.78,
      w: 5.3,
      h: 1.6,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.white
    }
  );

  s.addText('CareBridge AccessOS  |  Slide 1 of 9', {
    x: 0.7,
    y: 7.05,
    w: 11.9,
    h: 0.25,
    fontFace: FONT,
    fontSize: 9.5,
    color: '94A3B8',
    align: 'right'
  });
}

// ============================================================
// SLIDE 2: Insight & Market Gap
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Insight & Market Gap',
    'The Containment Trap: Answering Is Not Resolving',
    'Legacy chatbots and IVRs optimize for deflecting conversations, leaving underlying healthcare workflows broken.',
    2
  );

  // Before Card
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.95,
    w: 5.9,
    h: 4.85,
    rectRadius: 0.12,
    fill: { color: C.redBg },
    line: { color: C.redBorder, width: 1.5 }
  });
  s.addText('BEFORE ACCESSOS (FRAGMENTED ACCESS)', {
    x: 0.9,
    y: 2.2,
    w: 5.3,
    h: 0.3,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.redDark
  });
  s.addText('3 calls. 3 holds.\n3 re-explanations.', {
    x: 0.9,
    y: 2.55,
    w: 5.3,
    h: 0.85,
    fontFace: FONT,
    fontSize: 24,
    bold: true,
    color: C.redDark
  });
  s.addText(
    '• Chatbots answer surface FAQs but fail to book slots, check pharmacy queues, or sync referrals.\n\n• Post-M&A patients bounce between Epic, Cerner, and athena portals with zero shared context.\n\n• Legacy contact centers count “chat containment” even when 40%+ of patients call back within 7 days.\n\n• Unverified booking claims cause silent no-shows and patient trust erosion.',
    {
      x: 0.9,
      y: 3.55,
      w: 5.3,
      h: 3.0,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.slate900
    }
  );

  // After Card
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.83,
    y: 1.95,
    w: 5.9,
    h: 4.85,
    rectRadius: 0.12,
    fill: { color: C.tealBg },
    line: { color: C.teal, width: 1.5 }
  });
  s.addText('WITH CAREBRIDGE ACCESSOS', {
    x: 7.13,
    y: 2.2,
    w: 5.3,
    h: 0.3,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.tealDark
  });
  s.addText('1 continuous thread.\nBackend-verified done.', {
    x: 7.13,
    y: 2.55,
    w: 5.3,
    h: 0.85,
    fontFace: FONT,
    fontSize: 24,
    bold: true,
    color: C.navy
  });
  s.addText(
    '• Event-driven EHR cancellation recovery engages waitlisted patients proactively via SMS.\n\n• Identity & context persist across SMS, Web Chat, Voice fallback, and all 3 EHR instances.\n\n• Every write executes with an idempotency key + independent GET verification before confirming.\n\n• North Star outcome: Verified Resolution Rate with a strict 7-day no-repeat-contact rule.',
    {
      x: 7.13,
      y: 3.55,
      w: 5.3,
      h: 3.0,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.slate900
    }
  );
}

// ============================================================
// SLIDE 3: Target Beachhead Segment
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Target Segment',
    'Beachhead: Regional Multi-Site Health System Post-M&A',
    '~12 clinics, 3 fragmented EHR instances after M&A, and 1 legacy contact center.',
    3
  );

  const cards = [
    { label: 'CLINIC FOOTPRINT', val: '12 Outpatient & Specialty Clinics', sub: 'Across 4 regional care sites' },
    { label: 'EHR LANDSCAPE', val: '3 EHR Instances Post-M&A', sub: 'EHR-A Epic • EHR-B Cerner • EHR-C athena' },
    { label: 'CONTACT CENTER', val: '1 Legacy CCaaS Desk', sub: '~3,400 monthly calls, 3+ handoffs per issue' }
  ];

  cards.forEach((c, i) => {
    const x = 0.6 + i * 4.12;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.95,
      w: 3.9,
      h: 1.45,
      rectRadius: 0.1,
      fill: { color: C.slate50 },
      line: { color: C.slate200, width: 1 }
    });
    s.addText(c.label, {
      x: x + 0.2,
      y: 2.1,
      w: 3.5,
      h: 0.25,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: C.tealDark
    });
    s.addText(c.val, {
      x: x + 0.2,
      y: 2.4,
      w: 3.5,
      h: 0.4,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.navy
    });
    s.addText(c.sub, {
      x: x + 0.2,
      y: 2.88,
      w: 3.5,
      h: 0.3,
      fontFace: FONT,
      fontSize: 11,
      color: C.slate600
    });
  });

  // Why start here
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 3.7,
    w: 5.9,
    h: 3.1,
    rectRadius: 0.12,
    fill: { color: C.tealBg },
    line: { color: C.teal, width: 1.2 }
  });
  s.addText('✔  WHY WE START HERE', {
    x: 0.85,
    y: 3.92,
    w: 5.4,
    h: 0.3,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.tealDark
  });
  s.addText(
    'Post-M&A regional systems suffer acute cross-EHR fragmentation where scheduling, labs, pharmacy, and billing sit in disconnected databases.\n\nUnlike single-EHR clinics, EHR-native portals cannot bridge across Epic, Cerner, and athena—yet regional systems move fast enough to deploy in 90 days.',
    {
      x: 0.85,
      y: 4.35,
      w: 5.4,
      h: 2.2,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.slate900
    }
  );

  // Who we skip
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.83,
    y: 3.7,
    w: 5.9,
    h: 3.1,
    rectRadius: 0.12,
    fill: { color: C.amberBg },
    line: { color: C.amberBorder, width: 1.2 }
  });
  s.addText('✕  WHO WE DELIBERATELY DO NOT TARGET FIRST', {
    x: 7.08,
    y: 3.92,
    w: 5.4,
    h: 0.3,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.amberDark
  });
  s.addText(
    '• Single-clinic independent practices: Low cross-system orchestration pain; easy to serve with basic scheduling widgets.\n\n• Mega-academic medical centers (>100 clinics): 18–24 month procurement and committee cycles slow early verification-data compounding.\n\nFocus keeps our 90-day Go-Live crisp and repeatable.',
    {
      x: 7.08,
      y: 4.35,
      w: 5.4,
      h: 2.2,
      fontFace: FONT,
      fontSize: 12.5,
      color: C.slate900
    }
  );
}

// ============================================================
// SLIDE 4: End-to-End Storyboard & Provocations
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'End-to-End Storyboard',
    'Sarah Mitchell (PT10245): One Thread Across 7 Access Moments',
    'Demonstrating proactive recovery, waitlist transparency, async Verification Receipts, and Voice fallback.',
    4
  );

  const steps = [
    {
      num: '01',
      title: 'Proactive Slot Recovery',
      body: 'EHR-A cancellation triggers SMS offer for Thu, Jan 7, 2027 at 10:30 AM. Confirmed only after independent GET readback.'
    },
    {
      num: '02',
      title: 'Access Explains Itself',
      body: 'Transparent card: “You’re 3rd for Cardiology. 2 slots are held for urgent cases. We’ll text the moment one opens.”'
    },
    {
      num: '03',
      title: 'Cross-Domain Thread',
      body: 'Same SMS/Web session resolves Atorvastatin refill, $120 billing breakdown, BlueCross PA, and Cardiology referral.'
    },
    {
      num: '04',
      title: '“Call-Back Already Did Work”',
      body: 'Sarah steps away; AI syncs outside lipid panel (EHR-B → EHR-A) and sends a “Done” Verification Receipt.'
    },
    {
      num: '05',
      title: 'Resolution Ledger',
      body: 'Signature running ledger of verified items (✔ Appointment, ✔ Refill, ✔ Referral, ✔ Lab Sync) with confirming system.'
    },
    {
      num: '06',
      title: 'Voice Fallback & CCaaS',
      body: 'After 2h SMS silence, Voice AI calls with full SMS history and warm-transfers (CCaaS-88401) into Staff Desk.'
    }
  ];

  steps.forEach((st, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * 4.12;
    const y = 1.95 + row * 2.48;

    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w: 3.9,
      h: 2.25,
      rectRadius: 0.1,
      fill: { color: idx === 3 || idx === 4 ? C.tealBg : C.slate50 },
      line: { color: idx === 3 || idx === 4 ? C.teal : C.slate200, width: 1.2 }
    });
    s.addText(st.num, {
      x: x + 0.2,
      y: y + 0.15,
      w: 0.6,
      h: 0.3,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.tealDark
    });
    s.addText(st.title, {
      x: x + 0.2,
      y: y + 0.45,
      w: 3.5,
      h: 0.35,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.navy
    });
    s.addText(st.body, {
      x: x + 0.2,
      y: y + 0.85,
      w: 3.5,
      h: 1.25,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.slate700
    });
  });
}

// ============================================================
// SLIDE 5: Defensibility & Moat
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Defensibility & Moat',
    'What We Build On: Compounding Cross-EHR Moats vs. Nice-to-Haves',
    'Thin conversational wrappers are commoditized; multi-EHR state & verification data compound with every resolved request.',
    5
  );

  // True Moats (Left 3 stacked)
  s.addText('TRUE COMPOUNDING MOATS', {
    x: 0.6,
    y: 1.88,
    w: 7.4,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.tealDark
  });

  const moats = [
    {
      title: '1. Cross-EHR Unified Patient Context',
      desc: 'Resolves identity, appointments, labs, and channel preferences across Epic Downtown, Cerner Westside, and athenaNorth post-M&A.'
    },
    {
      title: '2. Accumulated Verification & Write-Back Data',
      desc: 'Every verified outcome vs. 409/504 failure creates proprietary reliability telemetry per clinic, payer, and EHR endpoint.'
    },
    {
      title: '3. Deterministic Workflow State Ownership',
      desc: '11-state execution machine with idempotency keys, 7-day no-repeat tracking, and 4-rung autonomy release gates.'
    }
  ];

  moats.forEach((m, i) => {
    const y = 2.25 + i * 1.55;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y,
      w: 7.4,
      h: 1.38,
      rectRadius: 0.1,
      fill: { color: C.tealBg },
      line: { color: C.teal, width: 1.3 }
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.55,
      y: y + 0.16,
      w: 1.25,
      h: 0.28,
      rectRadius: 0.14,
      fill: { color: C.tealDark }
    });
    s.addText('TRUE MOAT', {
      x: 6.55,
      y: y + 0.18,
      w: 1.25,
      h: 0.24,
      fontFace: FONT,
      fontSize: 8.5,
      bold: true,
      color: C.white,
      align: 'center'
    });
    s.addText(m.title, {
      x: 0.85,
      y: y + 0.16,
      w: 5.5,
      h: 0.32,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.navy
    });
    s.addText(m.desc, {
      x: 0.85,
      y: y + 0.55,
      w: 6.9,
      h: 0.7,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.slate700
    });
  });

  // Nice-to-Have / Commoditized (Right column)
  s.addText('COMMODITIZED / NICE-TO-HAVE', {
    x: 8.35,
    y: 1.88,
    w: 4.38,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.slate600
  });

  const commoditized = [
    {
      title: 'Conversational UI / LLM Wrapper',
      desc: 'Chat bubbles and prompt wrappers are easily copied—they create zero durable value without verified EHR execution.'
    },
    {
      title: 'Single-EHR Point Widget',
      desc: 'EHR-native widgets work inside one database but break whenever care spans post-M&A clinics, retail pharmacies, or payers.'
    }
  ];

  commoditized.forEach((c, i) => {
    const y = 2.25 + i * 2.3;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.35,
      y,
      w: 4.38,
      h: 2.1,
      rectRadius: 0.1,
      fill: { color: C.slate100 },
      line: { color: C.slate200, width: 1 }
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 11.15,
      y: y + 0.16,
      w: 1.38,
      h: 0.28,
      rectRadius: 0.14,
      fill: { color: C.slate200 }
    });
    s.addText('NICE-TO-HAVE', {
      x: 11.15,
      y: y + 0.18,
      w: 1.38,
      h: 0.24,
      fontFace: FONT,
      fontSize: 8.5,
      bold: true,
      color: C.slate700,
      align: 'center'
    });
    s.addText(c.title, {
      x: 8.55,
      y: y + 0.55,
      w: 3.95,
      h: 0.35,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: C.slate900
    });
    s.addText(c.desc, {
      x: 8.55,
      y: y + 0.95,
      w: 3.95,
      h: 1.0,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.slate600
    });
  });
}

// ============================================================
// SLIDE 6: Metric Hierarchy (4 Headline KPIs + Baseline vs Current)
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Metric Hierarchy',
    '4 Headline Metrics (Baseline vs. Current) + Secondary Diagnostics',
    'Verified Resolution requires independent backend verification AND zero repeat contacts within 7 days.',
    6
  );

  const kpis = [
    {
      title: '1. Verified Resolution Rate (7d)',
      cur: '84.3%',
      base: 'Baseline: 38.4%',
      delta: '+45.9 pts',
      note: 'Backend readback + 7-day no-repeat',
      hero: true
    },
    {
      title: '2. Contacts per Resolved Need',
      cur: '1.14',
      base: 'Baseline: 3.10',
      delta: '-63% contacts',
      note: 'Single cross-channel thread',
      hero: false
    },
    {
      title: '3. Slot Recovery Rate',
      cur: '78.5%',
      base: 'Baseline: 24.0%',
      delta: '+54.5 pts',
      note: 'Proactive EHR cancellation fill',
      hero: false
    },
    {
      title: '4. Safe Escalation & Time to Human',
      cur: '100% / 1m 48s',
      base: 'Baseline: 81% / 14m 20s',
      delta: '+19 pts recall',
      note: 'Clinical & billing safety routing',
      hero: false
    }
  ];

  kpis.forEach((k, i) => {
    const x = 0.6 + i * 3.08;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.95,
      w: 2.9,
      h: 2.55,
      rectRadius: 0.12,
      fill: { color: k.hero ? C.navy : C.slate50 },
      line: { color: k.hero ? C.teal : C.slate200, width: 1.4 }
    });
    s.addText(k.title, {
      x: x + 0.18,
      y: 2.12,
      w: 2.54,
      h: 0.42,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: k.hero ? '5EEAD4' : C.slate700
    });
    s.addText(k.cur, {
      x: x + 0.18,
      y: 2.65,
      w: 2.54,
      h: 0.55,
      fontFace: FONT,
      fontSize: 25,
      bold: true,
      color: k.hero ? C.white : C.navy
    });
    s.addText(`${k.base}  (${k.delta})`, {
      x: x + 0.18,
      y: 3.3,
      w: 2.54,
      h: 0.35,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: k.hero ? '5EEAD4' : C.tealDark
    });
    s.addText(k.note, {
      x: x + 0.18,
      y: 3.82,
      w: 2.54,
      h: 0.45,
      fontFace: FONT,
      fontSize: 10,
      color: k.hero ? 'CBD5E1' : C.slate600
    });
  });

  // Secondary Diagnostics Strip
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 4.8,
    w: 12.13,
    h: 2.0,
    rectRadius: 0.12,
    fill: { color: C.white },
    line: { color: C.slate200, width: 1 }
  });
  s.addText('SECONDARY DIAGNOSTICS (SUPPORTING HEALTH & MULTI-EHR TELEMETRY)', {
    x: 0.85,
    y: 4.98,
    w: 11.6,
    h: 0.28,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    color: C.navy
  });

  const diag = [
    'First Contact Resolution: 82.6% (vs 51.2% baseline)',
    'Patient Effort / CSAT: 4.8 / 5.0 (vs 3.6 baseline)',
    'Booking Correctness: 99.7% (vs 94.1% baseline)',
    'EHR-A Epic: 86.4% VRR  |  EHR-B Cerner: 83.1%  |  EHR-C athena: 81.2%'
  ];
  diag.forEach((d, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.85 + col * 5.9,
      y: 5.38 + row * 0.65,
      w: 5.65,
      h: 0.5,
      rectRadius: 0.08,
      fill: { color: C.slate50 },
      line: { color: C.slate200, width: 0.8 }
    });
    s.addText(`• ${d}`, {
      x: 1.0,
      y: 5.47 + row * 0.65,
      w: 5.35,
      h: 0.32,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.slate900
    });
  });
}

// ============================================================
// SLIDE 7: Release Gates & Autonomy Ladder
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Release Gates & Autonomy Ladder',
    'Earned Autonomy Across 4 Rungs + Visible HITL Controls',
    'Each workflow unlocks autonomy only after clearing Escalation Recall, Booking Correctness, Hallucination & Write-Back gates.',
    7
  );

  // 4-Rung Ladder visual bar
  const rungs = ['1. Shadow', '2. Assisted', '3. Supervised Autonomy', '4. Expanded Autonomy'];
  rungs.forEach((r, i) => {
    const x = 0.6 + i * 3.08;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.9,
      w: 2.9,
      h: 0.45,
      rectRadius: 0.08,
      fill: { color: i >= 2 ? C.navy : C.slate100 },
      line: { color: i >= 2 ? C.teal : C.slate200, width: 1 }
    });
    s.addText(r, {
      x,
      y: 1.98,
      w: 2.9,
      h: 0.3,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: i >= 2 ? C.white : C.slate900,
      align: 'center'
    });
  });

  // Table
  const rows = [
    [
      { text: 'Workflow', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Current Rung', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Esc. Recall (>=99.5%)', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Booking (>=99.0%)', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Hallucination (<0.5%)', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Write Verify (>=98.5%)', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      { text: 'Gate Status', options: { bold: true, fill: { color: C.navy }, color: C.white } }
    ],
    ['Eligibility', 'Expanded autonomy', '100.0% ✔', 'N/A', '0.02% ✔', '99.6% ✔', 'Ready to Advance'],
    ['Scheduling', 'Supervised autonomy', '100.0% ✔', '99.7% ✔', '0.05% ✔', '99.2% ✔', 'Ready to Advance'],
    ['Pharmacy', 'Supervised autonomy', '100.0% ✔', 'N/A', '0.09% ✔', '98.9% ✔', 'Ready to Advance'],
    ['Referrals', 'Assisted', '99.6% ✔', '98.4% ✕', '0.14% ✔', '97.8% ✕', 'Hold at Rung'],
    ['Prior Auth', 'Assisted', '100.0% ✔', 'N/A', '0.11% ✔', '98.1% ✕', 'Hold at Rung'],
    ['Billing', 'Shadow', '99.8% ✔', 'N/A', '0.18% ✔', '96.4% ✕', 'Hold at Rung']
  ];

  s.addTable(rows, {
    x: 0.6,
    y: 2.55,
    w: 12.13,
    colW: [1.65, 2.05, 1.75, 1.7, 1.75, 1.75, 1.48],
    rowH: 0.52,
    fontFace: FONT,
    fontSize: 10.5,
    border: { pt: 0.75, color: C.slate200 },
    valign: 'middle',
    align: 'left'
  });

  // HITL footnote
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 6.32,
    w: 12.13,
    h: 0.58,
    rectRadius: 0.08,
    fill: { color: C.tealBg },
    line: { color: C.tealBorder, width: 1 }
  });
  s.addText(
    'Visible HITL Controls: Every step is tagged Auto / Needs approval / Human only, and Supervisors audit a 10% random sample of autonomous write-backs.',
    {
      x: 0.8,
      y: 6.45,
      w: 11.7,
      h: 0.32,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: C.tealDark
    }
  );
}

// ============================================================
// SLIDE 8: 90-Day Go-Live Plan
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    '90-Day Go-Live Plan',
    'Phased Rollout Across 12 Clinics, 3 Post-M&A EHRs & 1 Contact Center',
    'Disciplined progression from read-only baseline to multi-site verified autonomy.',
    8
  );

  const phases = [
    {
      days: 'DAYS 1–20',
      title: '1. Integration & Baseline',
      body: 'Connect 3 EHR adapters + CCaaS warm transfer; establish 7-day repeat-contact baseline.',
      gate: 'Exit: Read-only context unified'
    },
    {
      days: 'DAYS 21–40',
      title: '2. Shadow Mode',
      body: 'Agents classify intents & draft actions silently without patient delivery.',
      gate: 'Exit: Recall >=99.5%, Halluc. <0.5%'
    },
    {
      days: 'DAYS 41–60',
      title: '3. Assisted Mode',
      body: 'Coordinators approve AI-drafted actions & structured handoffs in Staff Desk.',
      gate: 'Exit: 100% HITL write audit'
    },
    {
      days: 'DAYS 61–75',
      title: '4. Limited Autonomy',
      body: 'Unlock Supervised Autonomy for Scheduling, Eligibility & Rx in 4 pilot clinics.',
      gate: 'Exit: 10% sampling audit active'
    },
    {
      days: 'DAYS 76–90',
      title: '5. Expansion',
      body: 'Roll out across all 12 clinics, enable Voice fallback, and track 7-day VRR.',
      gate: 'Exit: Regional SLA sign-off'
    }
  ];

  phases.forEach((p, idx) => {
    const x = 0.6 + idx * 2.47;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 2.05,
      w: 2.3,
      h: 4.65,
      rectRadius: 0.12,
      fill: { color: idx === 4 ? C.navy : C.slate50 },
      line: { color: idx === 4 ? C.teal : C.slate200, width: 1.2 }
    });
    s.addText(p.days, {
      x: x + 0.16,
      y: 2.25,
      w: 1.98,
      h: 0.28,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: idx === 4 ? '5EEAD4' : C.tealDark
    });
    s.addText(p.title, {
      x: x + 0.16,
      y: 2.6,
      w: 1.98,
      h: 0.55,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: idx === 4 ? C.white : C.navy
    });
    s.addText(p.body, {
      x: x + 0.16,
      y: 3.3,
      w: 1.98,
      h: 2.2,
      fontFace: FONT,
      fontSize: 11.5,
      color: idx === 4 ? 'E2E8F0' : C.slate700
    });
    s.addShape(pptx.ShapeType.line, {
      x: x + 0.16,
      y: 5.75,
      w: 1.98,
      h: 0,
      line: { color: idx === 4 ? '334155' : C.slate200, width: 1 }
    });
    s.addText(p.gate, {
      x: x + 0.16,
      y: 5.88,
      w: 1.98,
      h: 0.65,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: idx === 4 ? '5EEAD4' : C.navy
    });
  });
}

// ============================================================
// SLIDE 9: Risks & Trade-Offs
// ============================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.white };
  addHeader(
    s,
    'Risks & Deliberate Trade-Offs',
    'Explicit Product Choices to Protect Clinical Safety, Trust & Speed',
    'We trade vanity automation rates for zero unverified write-backs and zero missed urgent signals.',
    9
  );

  const tradeoffs = [
    {
      title: '1. Over-Escalate Rather Than Miss Urgent Signals',
      tradeoff:
        'We accept a higher initial human escalation rate rather than ever risking an unflagged chest-pain emergency or medication-hold clinical question.',
      mitigation:
        '100% clinical escalation recall target + structured handoff packets keep staff handle time under 4 minutes.'
    },
    {
      title: '2. Slower Rollout in Exchange for Verified Write-Backs',
      tradeoff:
        'Requiring Shadow + Assisted release gates and independent GET readbacks delays Day-1 full automation across all 6 domains.',
      mitigation:
        'Unlocks high-confidence Eligibility & Scheduling first within 60 days while keeping Billing disputes Human-only.'
    },
    {
      title: '3. Narrow Launch Scope in Exchange for Deployment Speed',
      tradeoff:
        'Targeting 8–20 clinic post-M&A regional systems trades away mega-academic initial contract size to win 90-day live production.',
      mitigation:
        'Accumulated multi-EHR verification telemetry builds a repeatable moat for larger enterprise health system expansion.'
    }
  ];

  tradeoffs.forEach((t, i) => {
    const x = 0.6 + i * 4.12;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 2.0,
      w: 3.9,
      h: 4.8,
      rectRadius: 0.12,
      fill: { color: C.amberBg },
      line: { color: C.amberBorder, width: 1.4 }
    });
    s.addText(t.title, {
      x: x + 0.22,
      y: 2.22,
      w: 3.46,
      h: 0.65,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.navy
    });
    s.addText('DELIBERATE TRADE-OFF', {
      x: x + 0.22,
      y: 3.0,
      w: 3.46,
      h: 0.24,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      color: C.amberDark
    });
    s.addText(t.tradeoff, {
      x: x + 0.22,
      y: 3.26,
      w: 3.46,
      h: 1.45,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.slate900
    });
    s.addShape(pptx.ShapeType.line, {
      x: x + 0.22,
      y: 4.85,
      w: 3.46,
      h: 0,
      line: { color: C.amberBorder, width: 1 }
    });
    s.addText('✔ MITIGATION', {
      x: x + 0.22,
      y: 4.98,
      w: 3.46,
      h: 0.24,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      color: C.tealDark
    });
    s.addText(t.mitigation, {
      x: x + 0.22,
      y: 5.26,
      w: 3.46,
      h: 1.3,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.tealDark
    });
  });
}

await pptx.writeFile({ fileName: 'CareBridge-AccessOS-Executive-Deck.pptx' });
console.log('Generated CareBridge-AccessOS-Executive-Deck.pptx');
