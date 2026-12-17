import { useState } from 'react';
import { EditorialImage } from './EditorialImage';
import type { ClaimAnalysisReport } from '../types/claim';

interface EscalationGuideViewProps {
  report?: ClaimAnalysisReport;
}

export function EscalationGuideView({ report }: EscalationGuideViewProps) {
  const [groChecklist, setGroChecklist] = useState([true, false, false]);
  const [irdaiChecklist, setIrdaiChecklist] = useState([false, false]);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const toggleGro = (idx: number) => {
    setGroChecklist((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const toggleIrdai = (idx: number) => {
    setIrdaiChecklist((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const completedCount =
    groChecklist.filter(Boolean).length + irdaiChecklist.filter(Boolean).length;
  const totalChecklistCount = groChecklist.length + irdaiChecklist.length;

  const handleCopyGrievanceBrief = async () => {
    const claimNo = report?.summary.claimNumber ?? 'CLM-IND-2026-08842';
    const policyNo = report?.summary.policyNumber ?? 'SH-COM-449102-25';
    const insurer = report?.summary.insurerName ?? 'Insurer';
    const clause = report?.summary.citedClause ?? 'Cited Policy Clause';
    const line = report?.summary.insuranceType ?? 'Insurance';

    const brief = [
      `IRDAI / Bima Bharosa Escalation Brief (${line})`,
      `Claim Number: ${claimNo}`,
      `Policy Number: ${policyNo}`,
      `Insurer: ${insurer}`,
      `Cited Rejection Basis: ${clause}`,
      `Checklist Progress: ${completedCount}/${totalChecklistCount} steps prepared`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(brief);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="font-mono text-mono-sm text-primary">INDIAN INSURANCE GRIEVANCE PATHWAY</span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface mt-1">
            Know what to do next.
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant mt-1">
            Follow the structured three-tier escalation route from your insurer&apos;s GRO to the Insurance Ombudsman.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <span className="font-mono text-mono-sm text-on-surface-variant bg-surface border border-border px-3 py-1.5 rounded tabular-nums whitespace-nowrap">
            Readiness: {completedCount}/{totalChecklistCount} Checked
          </span>
          <button
            type="button"
            onClick={handleCopyGrievanceBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-border text-primary hover:bg-primary-container font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {copiedSummary ? 'check' : 'content_copy'}
            </span>
            <span>{copiedSummary ? 'Brief Copied' : 'Copy Escalation Brief'}</span>
          </button>
        </div>
      </section>

      {/* Editorial Ombudsman Visual Banner */}
      <section className="bg-surface border border-border rounded-lg p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6">
          <EditorialImage
            src="/src/assets/images/ombudsman_arbitration_desk_1797479256448.jpg"
            alt="Serene Indian arbitration library table in polished teak wood featuring classic balance scale and regulatory insurance law books"
            aspectClass="aspect-[16/9]"
            eyebrow="STATUTORY DISPUTE RESOLUTION"
            caption="Protected under IRDAI Policyholder Protection Regulations & Insurance Ombudsman Rules"
          />
        </div>
        <div className="lg:col-span-6 flex flex-col gap-3">
          <span className="font-mono text-mono-sm text-primary">EVIDENCE-FIRST ESCALATION STRATEGY</span>
          <h2 className="font-headline text-headline-md text-on-surface">
            Why sequential escalation works
          </h2>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Regulators and the Insurance Ombudsman require a documented prior representation to your insurer&apos;s Grievance Redressal Officer (GRO). Attaching verified clause citations from your NyayaBima report establishes a formal evidentiary record from day one.
          </p>
          {report && (
            <div className="bg-surface-container border border-border rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-mono-sm text-on-surface-variant">ACTIVE CASE BRIEF</p>
                <p className="font-title text-title-sm text-on-surface">
                  {report.summary.claimNumber} • {report.summary.insuranceType}
                </p>
              </div>
              <span className="font-mono text-mono-sm px-2.5 py-1 rounded bg-primary-container text-on-primary-container">
                {report.summary.citedClause}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Escalation Progress Timeline */}
      <section className="flex flex-col gap-6">
        {/* STEP 1: GRO */}
        <article className="bg-surface border-2 border-primary rounded-lg p-6 flex flex-col gap-5">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-mono text-mono-md flex-shrink-0">
                1
              </div>
              <div>
                <span className="font-mono text-mono-sm text-primary">STEP 1 • CURRENT STAGE</span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Insurer Grievance Redressal Officer (GRO)
                </h2>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-primary-container text-on-primary-container font-label text-label-md self-start sm:self-auto whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              Current Stage
            </span>
          </header>

          <p className="font-body text-body-md text-on-surface-variant">
            Submit your formal appeal letter and supporting evidence directly to your insurer&apos;s designated Grievance Redressal Officer before escalating to external regulators.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-2.5">
              <h3 className="font-title text-title-sm text-on-surface">Action Checklist</h3>
              {[
                'Export cited appeal letter from NyayaBima Appeal Studio',
                'Attach supporting records & prior policy schedule',
                'Send via registered GRO email & retain acknowledgement number',
              ].map((label, idx) => (
                <label
                  key={label}
                  className="flex items-start gap-2.5 font-body text-body-sm text-on-surface cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={groChecklist[idx]}
                    onChange={() => toggleGro(idx)}
                    className="mt-0.5 rounded border-border text-primary accent-primary focus:ring-primary"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-2.5">
              <h3 className="font-title text-title-sm text-on-surface">Required Documents &amp; Reference</h3>
              <ul className="font-body text-body-sm text-on-surface-variant list-disc pl-4 flex flex-col gap-1">
                <li>Signed Appeal Representation Letter</li>
                <li>Copy of Claim Rejection Notice &amp; Policy Schedule</li>
                <li>Supporting bills, surveyor notes, or clinical records</li>
              </ul>
              <p className="font-mono text-mono-sm text-on-surface-variant pt-1">
                Statutory response timelines apply per verified IRDAI Protection of Policyholders&apos; Interests Regulations.
              </p>
            </div>
          </div>
        </article>

        {/* STEP 2: IRDAI Bima Bharosa */}
        <article className="bg-surface border border-border rounded-lg p-6 flex flex-col gap-5">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-container border border-border text-on-surface flex items-center justify-center font-mono text-mono-md flex-shrink-0">
                2
              </div>
              <div>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  STEP 2 • REGULATORY ESCALATION
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">IRDAI Bima Bharosa Portal</h2>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-surface-container text-on-surface-variant border border-border font-label text-label-md self-start sm:self-auto whitespace-nowrap">
              Upcoming
            </span>
          </header>

          <p className="font-body text-body-md text-on-surface-variant">
            If the insurer&apos;s GRO does not resolve your grievance satisfactorily or fails to respond within the applicable regulatory window, register your complaint on IRDAI&apos;s centralized Bima Bharosa grievance portal.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-2.5">
              <h3 className="font-title text-title-sm text-on-surface">Action Checklist</h3>
              {[
                'Keep GRO complaint reference number & insurer reply ready',
                'Upload appeal PDF and policy clause citations to Bima Bharosa',
              ].map((label, idx) => (
                <label
                  key={label}
                  className="flex items-start gap-2.5 font-body text-body-sm text-on-surface cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={irdaiChecklist[idx]}
                    onChange={() => toggleIrdai(idx)}
                    className="mt-0.5 rounded border-border text-primary accent-primary focus:ring-primary"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-title text-title-sm text-on-surface">Official Portal Integration</h3>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                  IRDAI Integrated Grievance Management System
                </p>
              </div>
              <a
                href="https://bimabharosa.irdai.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-label text-label-md text-primary hover:underline"
              >
                <span>bimabharosa.irdai.gov.in (Official Portal)</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            </div>
          </div>
        </article>

        {/* STEP 3: Insurance Ombudsman */}
        <article className="bg-surface border border-border rounded-lg p-6 flex flex-col gap-5">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-container border border-border text-on-surface flex items-center justify-center font-mono text-mono-md flex-shrink-0">
                3
              </div>
              <div>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  STEP 3 • EXTERNAL DISPUTE RESOLUTION
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">Insurance Ombudsman</h2>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-surface-container text-on-surface-variant border border-border font-label text-label-md self-start sm:self-auto whitespace-nowrap">
              Upcoming
            </span>
          </header>

          <p className="font-body text-body-md text-on-surface-variant">
            An independent, quasi-judicial forum for resolving individual policyholder disputes against insurers without requiring legal representation.
          </p>

          <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-2">
            <h3 className="font-title text-title-sm text-on-surface">Eligibility &amp; Submission Notes</h3>
            <ul className="font-body text-body-sm text-on-surface-variant list-disc pl-4 flex flex-col gap-1.5">
              <li>Prior representation to the insurer&apos;s GRO must be completed first.</li>
              <li>File with the territorial Ombudsman office covering your residential address or insurer branch.</li>
              <li>Consult the verified Rules KB / Insurance Ombudsman Rules for exact statutory filing deadlines and claim value limits.</li>
            </ul>
          </div>
        </article>
      </section>
    </>
  );
}

