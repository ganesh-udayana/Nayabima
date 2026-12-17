import { useState } from 'react';
import { DEMO_VERDICT_VARIANTS } from '../data/demoClaimData';
import type { AppScreen, ClaimAnalysisReport, VerdictType } from '../types/claim';

interface AnalysisResultsViewProps {
  report: ClaimAnalysisReport;
  onNavigate: (screen: AppScreen) => void;
}

const VERDICT_STYLES: Record<
  VerdictType,
  {
    banner: string;
    iconBox: string;
    icon: string;
    badge: string;
    titleClass: string;
    summaryClass: string;
    availClass: string;
  }
> = {
  green: {
    banner:
      'rounded-lg p-6 bg-verdict-green-container border border-verdict-green/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6',
    iconBox:
      'w-12 h-12 rounded-md bg-verdict-green text-on-verdict-green flex items-center justify-center flex-shrink-0',
    icon: 'verified',
    badge: 'font-mono text-mono-sm px-2.5 py-0.5 rounded bg-verdict-green text-on-verdict-green',
    titleClass: 'font-headline text-headline-lg text-on-verdict-green-container',
    summaryClass: 'font-body text-body-md text-on-verdict-green-container max-w-prose',
    availClass: 'font-mono text-mono-sm text-on-verdict-green-container',
  },
  amber: {
    banner:
      'rounded-lg p-6 bg-verdict-amber-container border border-verdict-amber/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6',
    iconBox:
      'w-12 h-12 rounded-md bg-verdict-amber text-on-verdict-amber flex items-center justify-center flex-shrink-0',
    icon: 'balance',
    badge: 'font-mono text-mono-sm px-2.5 py-0.5 rounded bg-verdict-amber text-on-verdict-amber',
    titleClass: 'font-headline text-headline-lg text-on-verdict-amber-container',
    summaryClass: 'font-body text-body-md text-on-verdict-amber-container max-w-prose',
    availClass: 'font-mono text-mono-sm text-on-verdict-amber-container',
  },
  red: {
    banner:
      'rounded-lg p-6 bg-verdict-red-container border border-verdict-red/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6',
    iconBox:
      'w-12 h-12 rounded-md bg-verdict-red text-on-verdict-red flex items-center justify-center flex-shrink-0',
    icon: 'gpp_bad',
    badge: 'font-mono text-mono-sm px-2.5 py-0.5 rounded bg-verdict-red text-on-verdict-red',
    titleClass: 'font-headline text-headline-lg text-on-verdict-red-container',
    summaryClass: 'font-body text-body-md text-on-verdict-red-container max-w-prose',
    availClass: 'font-mono text-mono-sm text-on-verdict-red-container',
  },
};

export function AnalysisResultsView({ report, onNavigate }: AnalysisResultsViewProps) {
  const [previewVerdict, setPreviewVerdict] = useState<VerdictType>(report.verdictDetail.verdict);

  const isDemo = report.summary.isDemo;
  const activeVerdict: VerdictType = isDemo ? previewVerdict : report.verdictDetail.verdict;
  const styles = VERDICT_STYLES[activeVerdict];

  const bannerData = isDemo
    ? {
        badgeText: DEMO_VERDICT_VARIANTS[activeVerdict].badgeText,
        title: DEMO_VERDICT_VARIANTS[activeVerdict].title,
        summary: DEMO_VERDICT_VARIANTS[activeVerdict].summary,
        availability: DEMO_VERDICT_VARIANTS[activeVerdict].availability,
      }
    : {
        badgeText: `${report.verdictDetail.verdict.toUpperCase()} VERDICT`,
        title: report.verdictDetail.title,
        summary: report.verdictDetail.summary,
        availability: report.verdictDetail.evidenceAvailabilityLabel,
      };

  return (
    <>
      {/* Page Title & Actions */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-accent-container text-on-accent-container font-mono text-mono-sm">
              {isDemo ? 'DEMO DATA' : 'SESSION ANALYSIS'}
            </span>
            <span className="px-2 py-0.5 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm">
              {report.summary.insuranceType.toUpperCase()}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">VERIFIED RAG OUTPUT</span>
          </div>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface">
            Your Claim Intelligence Report
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('policy-evidence')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              policy
            </span>
            <span>Inspect Policy Evidence</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('appeal-letter')}
            className="inline-flex items-center gap-2 px-5 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              edit_document
            </span>
            <span>Draft Appeal Letter</span>
          </button>
        </div>
      </section>

      {/* CLAIM SUMMARY */}
      <section className="bg-surface border border-border rounded-lg p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <h2 className="font-title text-title-lg text-on-surface">Claim Summary</h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {isDemo
              ? 'Sample Demo Policyholder Record'
              : `${report.summary.insurerName} · ${report.ragMetadata?.chunksIndexed ?? 0} RAG chunks indexed`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Claim Number</span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums truncate">
              {report.summary.claimNumber}
            </span>
          </div>
          <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Policy Number</span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums truncate">
              {report.summary.policyNumber}
            </span>
          </div>
          <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Rejection Date</span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {report.summary.rejectionDate}
            </span>
          </div>
          <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Rejection Reason</span>
            <span className="font-title text-title-sm text-on-surface">{report.summary.rejectionReason}</span>
          </div>
          <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Cited Clause</span>
            <span className="font-mono text-mono-md text-primary">{report.summary.citedClause}</span>
          </div>
        </div>
      </section>

      {/* VERDICT SECTION */}
      <section className="bg-surface border border-border rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <span className="font-mono text-mono-sm text-on-surface-variant">APPEAL STRENGTH ASSESSMENT</span>
            <h2 className="font-headline text-headline-lg text-on-surface mt-1">Verdict &amp; Evidence Balance</h2>
          </div>

          {isDemo && (
            <div
              role="tablist"
              aria-label="Preview verdict states"
              className="inline-flex items-center gap-1 p-1 rounded bg-surface-container border border-border self-start sm:self-auto"
            >
              {(['green', 'amber', 'red'] as VerdictType[]).map((v) => {
                const selected = previewVerdict === v;
                const label = v === 'green' ? 'Green' : v === 'amber' ? 'Amber (Demo)' : 'Red';
                return (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setPreviewVerdict(v)}
                    className={`px-3 py-1.5 rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                      selected
                        ? 'bg-surface text-on-surface shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Large Verdict Banner */}
        <div className={styles.banner}>
          <div className="flex items-start gap-4">
            <div className={styles.iconBox}>
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                {styles.icon}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={styles.badge}>{bannerData.badgeText}</span>
                <span className={styles.availClass}>Evidence Availability: {bannerData.availability}</span>
              </div>
              <h3 className={styles.titleClass}>{bannerData.title}</h3>
              <p className={styles.summaryClass}>{bannerData.summary}</p>
            </div>
          </div>
        </div>

        {/* Supporting / Opposing / Missing Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Reasons Supporting an Appeal */}
          <article className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-3 h-full">
            <div className="flex items-center gap-2 text-verdict-green">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                thumb_up
              </span>
              <h3 className="font-title text-title-md text-on-surface">Reasons Supporting an Appeal</h3>
            </div>
            <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-variant list-disc pl-4">
              {report.verdictDetail.reasonsSupportingAppeal.map((item, idx) => (
                <li key={idx}>
                  {item.clauseRef && <strong>{item.clauseRef} </strong>}
                  {item.text}
                </li>
              ))}
            </ul>
          </article>

          {/* Reasons Supporting Rejection */}
          <article className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-3 h-full">
            <div className="flex items-center gap-2 text-verdict-red">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                gavel
              </span>
              <h3 className="font-title text-title-md text-on-surface">Reasons Supporting Rejection</h3>
            </div>
            <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-variant list-disc pl-4">
              {report.verdictDetail.reasonsSupportingRejection.map((item, idx) => (
                <li key={idx}>
                  {item.clauseRef && <strong>{item.clauseRef} </strong>}
                  {item.text}
                </li>
              ))}
            </ul>
          </article>

          {/* Important Missing Information */}
          <article className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-3 h-full">
            <div className="flex items-center gap-2 text-accent">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                help
              </span>
              <h3 className="font-title text-title-md text-on-surface">Important Missing Information</h3>
            </div>
            <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-variant list-disc pl-4">
              {report.verdictDetail.missingInformation.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      {/* REJECTION EXPLANATION */}
      <section className="bg-surface border border-border rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="border-b border-border pb-4">
          <span className="font-mono text-mono-sm text-primary">PLAIN-ENGLISH TRANSLATION</span>
          <h2 className="font-headline text-headline-lg text-on-surface mt-1">Rejection Explanation</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface-variant">
              Original Rejection Reason (TPA Notice)
            </span>
            <p className="font-body text-body-md text-on-surface italic">
              {report.rejectionExplanation.originalRejectionReason}
            </p>
          </div>

          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <span className="font-label text-label-md text-primary">Simple-English Explanation</span>
            <p className="font-body text-body-md text-on-surface">
              {report.rejectionExplanation.simpleEnglishExplanation}
            </p>
          </div>

          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface-variant">
              Why the Insurer May Have Applied This Clause
            </span>
            <p className="font-body text-body-md text-on-surface-variant">
              {report.rejectionExplanation.whyInsurerAppliedClause}
            </p>
          </div>

          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <span className="font-label text-label-md text-verdict-green">What the Policy Actually States</span>
            <p className="font-body text-body-md text-on-surface-variant">
              {report.rejectionExplanation.whatPolicyActuallyStates}
            </p>
          </div>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant border-t border-border pt-4">
          <strong>Disclaimer:</strong> NyayaBima provides structured policy analysis as a preparation aid, not legal advice. Verify all enclosed documents before submitting to your insurer&apos;s Grievance Redressal Officer.
        </p>
      </section>
    </>
  );
}
