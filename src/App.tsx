import React, { useState } from 'react';
import {
  BarChart3,
  Cpu,
  Headset,
  Home,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { PlatformProvider, usePlatform } from './store/PlatformContext';
import type { AppSection } from './types/platform';
import { LandingView } from './views/LandingView';
import { PatientExperienceView } from './views/PatientExperienceView';
import { StaffDashboardView } from './views/StaffDashboardView';
import { ManagerDashboardView } from './views/ManagerDashboardView';
import { ArchitectureControlView } from './views/ArchitectureControlView';

const AppShell: React.FC = () => {
  const { resetDemo } = usePlatform();
  const [section, setSection] = useState<AppSection>('patient');
  const [resetNotice, setResetNotice] = useState(false);

  const handleReset = () => {
    resetDemo();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 2200);
  };

  const navButtons: Array<{
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'landing', label: 'Overview', icon: Home },
    { id: 'patient', label: 'Patient Experience', icon: Smartphone },
    { id: 'staff', label: 'Staff Operations', icon: Headset },
    { id: 'manager', label: 'Manager & Gates', icon: BarChart3 },
    { id: 'architecture', label: 'Architecture & Moats', icon: Cpu }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-slate-900">
      {/* Persistent Banner on Every Screen */}
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs font-semibold text-amber-950 flex items-center justify-center gap-2">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-700 shrink-0" />
        <span>Synthetic data, simulated integrations.</span>
        <span className="hidden sm:inline font-normal text-amber-900">
          — Innovaccer Analytics theme • Regional multi-site prototype (12 clinics, 3 mock EHRs, 1 CCaaS desk).
        </span>
      </div>

      {/* Persistent Top Navigation — Innovaccer Analytics Midnight Navy & Cobalt */}
      <header className="sticky top-0 z-40 border-b border-[#1D3566] bg-[#0B1E40] text-white shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSection('landing')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0052CC] to-[#00A8B5] text-white shadow-xs">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none">
                CareBridge <span className="text-[#38BDF8]">AccessOS</span>
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5">
                Patient Access Analytics &amp; Resolution
              </div>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-1">
            {navButtons.map((btn) => {
              const Icon = btn.icon;
              const active = section === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSection(btn.id)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0052CC] text-white shadow-xs ring-1 ring-[#38BDF8]/40'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {resetNotice && (
              <span className="rounded-md bg-[#00A8B5]/20 border border-[#00A8B5]/50 px-2 py-1 text-[11px] font-medium text-cyan-200">
                Demo state restored
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      {/* Active Experience */}
      <div className="flex-1">
        {section === 'landing' && <LandingView onSelectSection={setSection} />}
        {section === 'patient' && (
          <PatientExperienceView onNavigate={(tab) => setSection(tab)} />
        )}
        {section === 'staff' && (
          <StaffDashboardView onNavigate={(tab) => setSection(tab)} />
        )}
        {section === 'manager' && <ManagerDashboardView />}
        {section === 'architecture' && <ArchitectureControlView />}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 px-4 text-center text-[11px] text-slate-600">
        CareBridge AccessOS • Synthetic data, simulated integrations. WCAG AA contrast &amp; plain-language accessibility design.
      </footer>
    </div>
  );
};

export function App() {
  return (
    <PlatformProvider>
      <AppShell />
    </PlatformProvider>
  );
}

export default App;
