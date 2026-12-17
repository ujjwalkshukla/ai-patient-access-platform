import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal
} from 'lucide-react';
import {
  ALL_WORKFLOW_STATES,
  ARCHITECTURAL_DISTINCTION,
  ARCHITECTURE_LAYERS,
  COMPETITIVE_DIFFERENTIATION,
  CORE_PRINCIPLES_MATRIX,
  SYSTEM_PROMPTS
} from '../data/mockData';
import { usePlatform } from '../store/PlatformContext';
import { WorkflowStateBadge } from '../components/StatusBadge';

type ArchTab = 'architecture' | 'prompts' | 'defensibility' | 'console';

export const ArchitectureControlView: React.FC = () => {
  const { state, triggerPatientOption, sendPatientFreeText } = usePlatform();
  const [activeTab, setActiveTab] = useState<ArchTab>('architecture');
  const [expandedPrompts, setExpandedPrompts] = useState<Record<string, boolean>>({
    global: true,
    scheduling: true
  });
  const [selectedApiId, setSelectedApiId] = useState<string>(state.apiLogs[0]?.id ?? '');

  const togglePrompt = (id: string) => {
    setExpandedPrompts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllPromptsExpanded = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const p of SYSTEM_PROMPTS) next[p.id] = open;
    setExpandedPrompts(next);
  };

  const selectedApi = state.apiLogs.find((l) => l.id === selectedApiId) ?? state.apiLogs[0];

  const flowSteps = [
    'Patient Message / EHR Event',
    'Intent Classification',
    'Workflow Planning',
    'Policy Validation',
    'Specialized Agent',
    'Authorized Tool Execution',
    'Backend Verification',
    'Notification or Human Escalation'
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5 space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#0B1E40] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              AI Control Center, Architecture &amp; Defensibility
            </span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 mt-1">
            Controlled Autonomy, Cross-EHR Defensibility &amp; Mock API Console
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'architecture', label: '8-Layer Architecture', icon: Layers },
              { id: 'prompts', label: `AI Control Center (${SYSTEM_PROMPTS.length} Prompts)`, icon: Bot },
              { id: 'defensibility', label: 'Defensibility & Moat', icon: Sparkles },
              { id: 'console', label: 'Developer Console (4 Endpoints)', icon: Terminal }
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: ARCHITECTURE & 11-STATE MODEL */}
      {activeTab === 'architecture' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Controlled Execution Flow (Zero Direct DB Access)
                </h2>
                <p className="text-xs text-slate-600">
                  LLM agents never directly query databases or invoke unrestricted APIs. Canonical Patient ID (<code>PT10245</code>) stitches context across <strong>SMS → IVR/Voice → Web Chatbot</strong> over 7+ days and enforces policy &amp; verification gates.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold text-teal-900">
                <Lock className="h-3.5 w-3.5" /> Permission Gateway Enforced
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {flowSteps.map((step, idx) => (
                <React.Fragment key={step}>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900">
                    <span className="text-[10px] font-mono text-teal-700 mr-1.5">0{idx + 1}</span>
                    {step}
                  </div>
                  {idx < flowSteps.length - 1 && <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCHITECTURE_LAYERS.map((layer) => (
              <div key={layer.id} className={`rounded-xl border p-4 shadow-xs ${layer.color}`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h3 className="text-sm font-bold text-slate-900">{layer.name}</h3>
                  <span className="rounded-full bg-white/80 border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    {layer.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mb-3">{layer.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {layer.components.map((comp) => (
                    <span
                      key={comp}
                      className="rounded-md bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-900"
                    >
                      {comp}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">11-State Deterministic Workflow State Machine</h2>
                <p className="text-xs text-slate-600">
                  A workflow never transitions to <strong>Verified Resolved</strong> solely because an LLM generated a response—backend readback verification is mandatory.
                </p>
              </div>
              <ShieldCheck className="h-5 w-5 text-teal-700" />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {ALL_WORKFLOW_STATES.map((st, idx) => (
                <div key={st} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                  <span className="text-[10px] font-mono text-slate-500">{idx + 1}.</span>
                  <WorkflowStateBadge state={st} compact />
                </div>
              ))}
            </div>
          </div>

          {/* Updated Safety & Experience Principle + AI vs Security Architecture Distinction */}
          <div className="rounded-xl border-2 border-[#0052CC]/25 bg-white p-5 shadow-xs space-y-4">
            <div className="rounded-xl bg-[#0B1E40] text-white p-4 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                Updated Safety &amp; Experience Principle
              </div>
              <p className="text-xs leading-relaxed text-slate-100">
                “{ARCHITECTURAL_DISTINCTION.principleQuote}”
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
                <div className="font-bold text-[#0B1E40] text-sm">
                  AI Layer Owns: Policy Validation &amp; Workflow Decisions
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {ARCHITECTURAL_DISTINCTION.aiOwnership.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-2">
                <div className="font-bold text-[#0B1E40] text-sm">
                  Security Layer Enforces: Session Boundaries &amp; Protection
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {ARCHITECTURAL_DISTINCTION.securityControls.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Updated Core Principles — Low-Friction &amp; Secure Document Behavior
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Scenario</th>
                      <th className="px-4 py-2.5 font-bold">Expected AI &amp; Security Behavior</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {CORE_PRINCIPLES_MATRIX.map((row) => (
                      <tr key={row.scenario} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-semibold text-[#0B1E40] whitespace-nowrap">{row.scenario}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.behavior}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AI CONTROL CENTER (Global + All Domain Workflow Agent Prompts) */}
      {activeTab === 'prompts' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                AI Control Center — Global &amp; All Specialized Workflow Agent Prompts ({SYSTEM_PROMPTS.length})
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Inspect foundational guardrails alongside specialized prompts for Scheduling, Pharmacy, Billing, Eligibility &amp; PA, Referrals, and Human Escalation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAllPromptsExpanded(true)}
                className="rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => setAllPromptsExpanded(false)}
                className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Collapse All
              </button>
            </div>
          </div>

          {SYSTEM_PROMPTS.map((item) => {
            const isOpen = Boolean(expandedPrompts[item.id]);
            return (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => togglePrompt(item.id)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-slate-50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Cpu className="h-4 w-4 text-[#0F2744]" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{item.title}</span>
                        <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-900">
                          {item.badge}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{item.scope}</div>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-slate-200 bg-slate-950 p-4 text-xs text-slate-100 font-mono whitespace-pre-wrap leading-relaxed">
                    {item.prompt}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: DEFENSIBILITY SCREEN (Item A10) */}
      {activeTab === 'defensibility' && (
        <div className="space-y-5">
          {/* True Moat vs Nice-to-Have */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Defensibility: True Compounding Moats vs. Nice-to-Have Features
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                What we deliberately build on—and why thin conversational wrappers do not survive in multi-EHR health systems.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {COMPETITIVE_DIFFERENTIATION.defensibilityAssets.map((asset) => {
                const isMoat = asset.classification === 'True Moat';
                return (
                  <div
                    key={asset.title}
                    className={`rounded-xl border-2 p-4 text-xs space-y-2 ${
                      isMoat ? 'border-teal-400 bg-teal-50/40' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm">{asset.title}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${
                          isMoat ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {asset.classification}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{asset.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Market Categories */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Why Existing Solution Categories Fall Short</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COMPETITIVE_DIFFERENTIATION.categories.map((cat) => (
                <div key={cat.name} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                  <div className="text-sm font-bold text-slate-900">{cat.name}</div>
                  <div>
                    <span className="font-semibold text-teal-800">Where they excel:</span>{' '}
                    <span className="text-slate-700">{cat.strength}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-800">Structural gap:</span>{' '}
                    <span className="text-slate-700">{cat.limitation}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DEVELOPER CONSOLE (Focused 4 Endpoints per Section D) */}
      {activeTab === 'console' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#0F2744]" />
                <h2 className="text-sm font-bold text-slate-900">
                  Developer Console — 4 Core Simulated Integration Endpoints
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                POST /scheduling/appointments • GET /patients/PT10245/appointments • GET /pharmacy/refills/RX-55921 • GET /billing/statements/INV-2026-1212
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => triggerPatientOption('BOOK_OFFERED_SLOT', 'Yes, book this appointment.')}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Run POST + GET Verify
              </button>
              <button
                type="button"
                onClick={() => sendPatientFreeText('Can you check my prescription refill?')}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Run Pharmacy GET
              </button>
              <button
                type="button"
                onClick={() => sendPatientFreeText('Why was I charged $120?')}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Run Billing GET
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                Simulated Adapter Call Stream ({state.apiLogs.length})
              </div>
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                {state.apiLogs.map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => setSelectedApiId(log.id)}
                    className={`w-full text-left px-4 py-3 text-xs transition cursor-pointer ${
                      selectedApi?.id === log.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            log.method === 'POST' ? 'bg-blue-100 text-blue-900' : 'bg-teal-100 text-teal-900'
                          }`}
                        >
                          {log.method}
                        </span>
                        <span className="font-semibold text-slate-900 truncate max-w-[210px]">
                          {log.endpoint}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.executionStatus.startsWith('2')
                            ? 'bg-teal-100 text-teal-900'
                            : log.executionStatus.startsWith('4')
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {log.executionStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 mt-1">
                      <span>{log.adapter}</span>
                      <span>
                        {log.timestamp} • {log.durationMs}ms
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 shadow-xs space-y-4">
              {selectedApi ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <div className="font-mono text-sm font-semibold text-teal-300">
                        {selectedApi.method} {selectedApi.endpoint}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{selectedApi.adapter}</div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        selectedApi.verificationResult === 'Verified'
                          ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                          : selectedApi.verificationResult === 'Pending'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-red-500/20 text-red-300 border border-red-500/40'
                      }`}
                    >
                      Verification: {selectedApi.verificationResult}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                    <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                      <div className="text-slate-400">Timestamp</div>
                      <div className="text-slate-200 mt-0.5">{selectedApi.timestamp}</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                      <div className="text-slate-400">Status</div>
                      <div className="text-slate-200 mt-0.5">{selectedApi.executionStatus}</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                      <div className="text-slate-400">Correlation ID</div>
                      <div className="text-sky-300 mt-0.5 truncate">{selectedApi.correlationId}</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                      <div className="text-slate-400">Idempotency Key</div>
                      <div className="text-amber-300 mt-0.5 truncate">{selectedApi.idempotencyKey}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                        Request Payload (Simulated)
                      </div>
                      <pre className="rounded-lg bg-slate-900 border border-slate-800 p-3 text-[11px] font-mono text-sky-200 overflow-x-auto">
                        {JSON.stringify(selectedApi.requestPayload, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <div className="text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                        Response Payload (Simulated)
                      </div>
                      <pre className="rounded-lg bg-slate-900 border border-slate-800 p-3 text-[11px] font-mono text-teal-200 overflow-x-auto">
                        {JSON.stringify(selectedApi.responsePayload, null, 2)}
                      </pre>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400">Select an API log entry to inspect payloads.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
