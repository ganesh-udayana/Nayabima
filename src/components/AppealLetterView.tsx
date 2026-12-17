import { useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import type { AppealLetterData, AppScreen, ClaimAnalysisReport } from '../types/claim';

interface AppealLetterViewProps {
  report: ClaimAnalysisReport;
  onUpdateAppealLetter: (letter: AppealLetterData) => void;
  onNavigate: (screen: AppScreen) => void;
  onInspectClausePage: (pageNumber: number) => void;
}

export function AppealLetterView({
  report,
  onUpdateAppealLetter,
  onNavigate,
  onInspectClausePage,
}: AppealLetterViewProps) {
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [draftVersion, setDraftVersion] = useState(0);
  const paperRef = useRef<HTMLDivElement>(null);

  const letter = report.appealLetter;

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const getPlainLetterText = () => {
    return paperRef.current?.innerText ?? '';
  };

  const handleCopy = async () => {
    const text = getPlainLetterText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
      showToast('Appeal letter copied to clipboard.');
    } catch {
      showToast('Unable to access clipboard. Please select text manually.', true);
    }
  };

  const handleExportPdf = () => {
    const text = getPlainLetterText();
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 48;
    const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(text, maxWidth);
    let y = margin;
    const pageHeight = doc.internal.pageSize.getHeight();
    for (const line of lines) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 16;
    }
    const safeClaim = letter.claimNumber.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `Appeal_${safeClaim}.pdf`;
    doc.save(fileName);
    showToast(`Prepared formatted PDF export (${fileName}).`);
  };

  const handleExportDocx = async () => {
    const text = getPlainLetterText();
    const paragraphs = text.split('\n').map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: line, size: 22 })],
          spacing: { after: 120 },
        })
    );
    const doc = new Document({
      sections: [{ properties: {}, children: paragraphs }],
    });
    const blob = await Packer.toBlob(doc);
    const safeClaim = letter.claimNumber.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `Appeal_${safeClaim}.docx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Prepared formatted DOCX export (${fileName}).`);
  };

  const handleRegenerate = async () => {
    if (isRegenerating) return;
    setIsRegenerating(true);
    try {
      const response = await fetch('/api/regenerate-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report, tone: 'formal' }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not regenerate appeal draft.');
      }
      if (data.appealLetter) {
        onUpdateAppealLetter(data.appealLetter);
        setDraftVersion((v) => v + 1);
        showToast('Appeal draft refreshed with verified policy citations.');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to regenerate appeal draft right now.';
      showToast(msg, true);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <>
      {/* Header + Export Toolbar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="font-mono text-mono-sm text-primary">APPEAL LETTER STUDIO</span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface mt-1">
            Your appeal letter, prepared with evidence.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isRegenerating}
            onClick={() => void handleRegenerate()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-border bg-surface text-on-surface hover:bg-surface-container font-label text-label-md cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <span
              className={`material-symbols-outlined text-[18px] text-primary ${
                isRegenerating ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Draft'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-border bg-surface text-on-surface hover:bg-surface-container font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              content_copy
            </span>
            <span>Copy Letter</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportDocx()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-primary bg-surface text-primary hover:bg-primary-container font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              description
            </span>
            <span>Download DOCX</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>Download PDF</span>
          </button>
        </div>
      </section>

      {/* Studio Split: Left Document-Paper Editor | Right Citation Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Editable Document-Paper Preview */}
        <div className="lg:col-span-8 bg-surface-container-high border border-border rounded-lg p-4 sm:p-8">
          <div
            key={draftVersion}
            ref={paperRef}
            contentEditable
            suppressContentEditableWarning
            aria-label="Editable appeal letter document"
            className="bg-surface border border-border rounded shadow-sm p-6 sm:p-10 flex flex-col gap-5 focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-title text-title-sm text-on-surface">{letter.toName}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{letter.insurerName}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{letter.insurerAddress}</p>
              </div>
              <div className="font-mono text-mono-sm text-on-surface-variant sm:text-right tabular-nums">
                <p>Date: {letter.date}</p>
                <p>Claim No: {letter.claimNumber}</p>
                <p>Policy No: {letter.policyNumber}</p>
              </div>
            </div>

            <div>
              <p className="font-title text-title-md text-on-surface">Subject: {letter.subject}</p>
            </div>

            <div className="flex flex-col gap-3 font-body text-body-md text-on-surface leading-relaxed">
              <p>{letter.salutation}</p>
              <p>
                {letter.openingParagraph}{' '}
                <mark className="bg-accent-container text-on-accent-container px-1 rounded-sm">
                  {letter.citedClauseBadge}
                </mark>
                .
              </p>

              <h2 className="font-title text-title-sm text-on-surface mt-2">
                1. Grounds for Disagreement &amp; Policy Evidence
              </h2>
              <p>{letter.groundsIntro}</p>
              <ul className="list-disc pl-5 flex flex-col gap-2">
                {letter.groundsBullets.map((bullet, idx) => (
                  <li key={idx}>
                    <strong>
                      {bullet.title} (
                      <mark className="bg-primary-container text-on-primary-container px-1 rounded-sm">
                        {bullet.clauseCitation}
                      </mark>
                      ):
                    </strong>{' '}
                    {bullet.detail}
                  </li>
                ))}
              </ul>

              <h2 className="font-title text-title-sm text-on-surface mt-2">2. Request for Reconsideration</h2>
              <p>{letter.requestParagraph}</p>

              <div className="pt-4">
                <p>{letter.signOff}</p>
                <p className="font-title text-title-sm mt-3">{letter.policyholderName}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{letter.policyholderContact}</p>
              </div>
            </div>

            <div className="border-t border-border pt-4 mt-2">
              <p className="font-body text-body-sm text-on-surface-variant italic">
                Disclaimer: Prepared using NyayaBima as a claim appeal preparation aid, not legal advice. Policyholder should verify all enclosed attachments before submission.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Evidence & Citation Reference Panel */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-surface border border-border rounded-lg p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-title text-title-md text-on-surface">Cited Policy Clauses</h2>
              <span className="font-mono text-mono-sm text-primary tabular-nums">
                {letter.citedClausesSummary.length} Linked
              </span>
            </div>

            {letter.citedClausesSummary.map((clause, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onInspectClausePage(clause.pageNumber)}
                className="bg-surface-container border border-border hover:border-primary rounded-md p-3.5 flex flex-col gap-1.5 text-left transition-colors duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-mono-sm text-primary">{clause.clauseNumber}</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    Page {clause.pageNumber}
                  </span>
                </div>
                <p className="font-title text-title-sm text-on-surface">{clause.title}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{clause.summary}</p>
              </button>
            ))}

            <button
              type="button"
              onClick={() => onNavigate('escalation-guide')}
              className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-secondary-container text-on-secondary-container hover:bg-secondary/20 font-label text-label-lg transition-colors duration-150 cursor-pointer"
            >
              <span>View Escalation Steps</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </aside>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-30 bg-on-background text-surface px-4 py-3 rounded-md shadow-lg flex items-center gap-2.5"
        >
          <span
            className={`material-symbols-outlined text-[18px] ${
              toast.isError ? 'text-verdict-red' : 'text-verdict-green'
            }`}
            aria-hidden="true"
          >
            {toast.isError ? 'error' : 'check_circle'}
          </span>
          <span className="font-label text-label-md">{toast.message}</span>
        </div>
      )}
    </>
  );
}
