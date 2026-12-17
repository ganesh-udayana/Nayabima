import React, { useEffect, useRef, useState } from 'react';
import type { AppScreen } from '../types/claim';

interface NavItem {
  id: AppScreen;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'new-claim-analysis', label: 'New Claim Analysis', icon: 'upload_file' },
  { id: 'analysis-results', label: 'Analysis Results', icon: 'analytics' },
  { id: 'policy-evidence', label: 'Policy Evidence', icon: 'policy' },
  { id: 'appeal-letter', label: 'Appeal Letter', icon: 'edit_document' },
  { id: 'escalation-guide', label: 'Escalation Guide', icon: 'gavel' },
];

interface HelpContent {
  title: string;
  subtitle: string;
  body: React.ReactNode;
}

const SCREEN_META: Record<
  AppScreen,
  {
    breadcrumbParent: string;
    breadcrumbCurrent: string;
    activeNav: AppScreen;
    help: HelpContent;
  }
> = {
  overview: {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'Overview',
    activeNav: 'overview',
    help: {
      title: 'About NyayaBima Session',
      subtitle: 'Evidence-backed claim appeal preparation for Indian policyholders.',
      body: (
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-on-surface-variant">
            NyayaBima uses Retrieval-Augmented Generation (RAG) to cross-check your rejection letter against your exact policy wording. All citations link back to verified page and clause numbers.
          </p>
          <p className="font-body text-body-sm text-on-surface-variant bg-surface-container border border-border rounded p-3">
            <strong>Important:</strong> This platform is a preparation aid, not legal advice. No user accounts or claim histories are stored after your session ends.
          </p>
        </div>
      ),
    },
  },
  'new-claim-analysis': {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'New Claim Analysis',
    activeNav: 'new-claim-analysis',
    help: {
      title: 'Document Upload Requirements',
      subtitle: 'Preparing your policy and rejection notice for RAG indexing.',
      body: (
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-on-surface-variant">
            Upload both your complete Health Insurance Policy wording PDF and the insurer&apos;s Claim Rejection Letter PDF. Both documents are required to cross-verify clauses.
          </p>
          <p className="font-body text-body-sm text-on-surface-variant bg-surface-container border border-border rounded p-3">
            <strong>Important:</strong> This platform is a preparation aid, not legal advice.
          </p>
        </div>
      ),
    },
  },
  processing: {
    breadcrumbParent: 'New Claim Analysis',
    breadcrumbCurrent: 'AI Investigation',
    activeNav: 'new-claim-analysis',
    help: {
      title: 'How RAG Investigation Works',
      subtitle: 'Seven-stage verification pipeline.',
      body: (
        <p className="font-body text-body-md text-on-surface-variant">
          NyayaBima indexes every clause of your policy PDF and runs hybrid retrieval against the rejection grounds. Only verified clauses with page citations are surfaced in the final report.
        </p>
      ),
    },
  },
  'analysis-results': {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'Analysis Results',
    activeNav: 'analysis-results',
    help: {
      title: 'Understanding Your Verdict',
      subtitle: 'Green, Amber, and Red appeal strength criteria.',
      body: (
        <div className="flex flex-col gap-3 font-body text-body-sm text-on-surface-variant">
          <p>
            <strong className="text-verdict-green">GREEN — Strong Appeal:</strong> Policy wording directly contradicts the cited rejection ground.
          </p>
          <p>
            <strong className="text-verdict-amber">AMBER — Arguable / Missing Info:</strong> Policy exceptions or portability rules may apply, subject to supporting records.
          </p>
          <p>
            <strong className="text-verdict-red">RED — Rejection Appears Valid:</strong> Cited exclusion is clearly supported by the policy wording.
          </p>
        </div>
      ),
    },
  },
  'policy-evidence': {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'Policy Evidence Explorer',
    activeNav: 'policy-evidence',
    help: {
      title: 'Evidence Explorer Guide',
      subtitle: 'How citations link to your policy PDF.',
      body: (
        <p className="font-body text-body-md text-on-surface-variant">
          Click any evidence card on the right to jump the policy viewer to the exact page where that clause appears. NyayaBima never fabricates page numbers or clause IDs.
        </p>
      ),
    },
  },
  'appeal-letter': {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'AI Appeal Letter Studio',
    activeNav: 'appeal-letter',
    help: {
      title: 'Appeal Letter Studio',
      subtitle: 'Editing and exporting your representation.',
      body: (
        <p className="font-body text-body-md text-on-surface-variant">
          Click directly inside the document sheet to edit your personal details, dates, or arguments. All highlighted citations correspond to verified pages in your uploaded policy.
        </p>
      ),
    },
  },
  'escalation-guide': {
    breadcrumbParent: 'Workspace',
    breadcrumbCurrent: 'Escalation Guide',
    activeNav: 'escalation-guide',
    help: {
      title: 'Escalation Pathway',
      subtitle: 'Grievance redressal sequence in India.',
      body: (
        <p className="font-body text-body-md text-on-surface-variant">
          Always complete Step 1 (Insurer GRO) before escalating to IRDAI Bima Bharosa or the Insurance Ombudsman, as external forums require proof of prior insurer representation.
        </p>
      ),
    },
  },
};

interface WorkspaceShellProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  children: React.ReactNode;
  mainClassName?: string;
}

export function WorkspaceShell({
  currentScreen,
  onNavigate,
  children,
  mainClassName = 'flex-1 px-4 sm:px-6 lg:px-10 py-8 lg:py-10 max-w-[1160px] w-full mx-auto flex flex-col gap-8',
}: WorkspaceShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mobileDrawerRef = useRef<HTMLDialogElement>(null);
  const helpModalRef = useRef<HTMLDialogElement>(null);

  const meta = SCREEN_META[currentScreen];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentScreen]);

  const handleNavClick = (screen: AppScreen) => {
    onNavigate(screen);
    if (mobileDrawerRef.current?.open) {
      mobileDrawerRef.current.close();
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Persistent Left Sidebar */}
      <aside
        id="app-sidebar"
        className={`no-print hidden lg:flex ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } bg-surface border-r border-border flex-col justify-between min-h-screen flex-shrink-0 transition-all duration-150`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-5 border-b border-border flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleNavClick('overview')}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            >
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="flex-shrink-0">
                <rect x="2" y="2" width="28" height="28" rx="6" fill="#245B66" />
                <path
                  d="M16 7V25M10 12H22M10 12L8 18C8 19.6569 9.34315 21 11 21C12.6569 21 14 19.6569 14 18L12 12M22 12L20 18C20 19.6569 21.3431 21 23 21C24.6569 21 26 19.6569 26 18L24 12"
                  stroke="#FFFCF6"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="16" cy="7" r="2" fill="#C49A58" />
              </svg>
              {!sidebarCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-headline-md text-on-surface leading-none whitespace-nowrap">
                    NyayaBima
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant mt-0.5 whitespace-nowrap">
                    Claim Intelligence
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Primary navigation" className="p-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = meta.activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={active ? 'page' : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center ${
                    sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                  } py-2.5 rounded font-label text-label-lg text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] flex-shrink-0 ${
                      active ? 'text-primary material-icon-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && <span className="whitespace-nowrap truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Session Disclaimer Footer */}
        {!sidebarCollapsed && (
          <div className="p-4 border-t border-border">
            <div className="bg-surface-container border border-border rounded-md p-3 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-primary">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  info
                </span>
                <span className="font-label text-label-md">Preparation Aid Only</span>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">
                NyayaBima helps prepare evidence-backed appeals. It does not provide legal advice.
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navigation Bar */}
        <header className="no-print h-16 bg-surface border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => mobileDrawerRef.current?.showModal()}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:bg-surface-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                menu
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:bg-surface-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                dock_to_right
              </span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-label text-label-md text-on-surface-variant hidden sm:inline whitespace-nowrap">
                {meta.breadcrumbParent}
              </span>
              <span className="text-on-surface-variant hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-title text-title-sm text-on-surface truncate">
                {meta.breadcrumbCurrent}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-verdict-green-container text-on-verdict-green-container border border-verdict-green/20 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-verdict-green" aria-hidden="true" />
              <span className="font-label text-label-md">Session Active</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container text-on-surface-variant border border-border whitespace-nowrap">
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                shield_lock
              </span>
              <span className="font-label text-label-md">Zero-Retention Privacy</span>
            </span>
            <button
              type="button"
              onClick={() => helpModalRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-on-surface hover:bg-surface-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                help_outline
              </span>
              <span className="font-label text-label-md hidden sm:inline">Help</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className={mainClassName}>{children}</main>
      </div>

      {/* Mobile Navigation Drawer */}
      <dialog
        ref={mobileDrawerRef}
        aria-labelledby="mobile-drawer-title"
        className="bg-surface text-on-surface border-r border-border p-5 w-72 min-h-screen m-0 backdrop:bg-on-background/40"
      >
        <header className="flex items-center justify-between pb-4 border-b border-border">
          <h2 id="mobile-drawer-title" className="font-headline text-headline-md text-on-surface">
            NyayaBima
          </h2>
          <button
            type="button"
            onClick={() => mobileDrawerRef.current?.close()}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <nav className="py-4 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = meta.activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded font-label text-label-lg text-left cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </dialog>

      {/* Help & Privacy Modal */}
      <dialog
        ref={helpModalRef}
        aria-labelledby="help-modal-title"
        className="bg-surface text-on-surface border border-border rounded-lg p-6 max-w-lg w-full m-auto shadow-lg backdrop:bg-on-background/40"
      >
        <header className="flex items-start justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h2 id="help-modal-title" className="font-headline text-headline-md text-on-surface">
              {meta.help.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">{meta.help.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => helpModalRef.current?.close()}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="py-4">{meta.help.body}</div>
        <footer className="flex justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => helpModalRef.current?.close()}
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg cursor-pointer"
          >
            Understood
          </button>
        </footer>
      </dialog>
    </div>
  );
}
