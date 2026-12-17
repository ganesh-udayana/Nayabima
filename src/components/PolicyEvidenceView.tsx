import React, { useMemo, useState } from 'react';
import type { ClaimAnalysisReport, PolicyPageContent, RagQueryAnswer } from '../types/claim';

interface PolicyEvidenceViewProps {
  report: ClaimAnalysisReport;
  initialPage?: number;
}

export function PolicyEvidenceView({ report, initialPage }: PolicyEvidenceViewProps) {
  const defaultPage = initialPage ?? report.policyPages[0]?.pageNumber ?? 14;
  const totalPages = Math.max(report.summary.totalPages || 42, defaultPage);

  const [currentPage, setCurrentPage] = useState<number>(defaultPage);
  const [zoom, setZoom] = useState<number>(100);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [polarityFilter, setPolarityFilter] = useState<'all' | 'appeal' | 'rejection'>('all');
  const [lowConfidenceMode, setLowConfidenceMode] = useState<boolean>(
    Boolean(report.ragMetadata?.lowConfidence)
  );
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    report.evidenceClauses[0]?.id ?? null
  );

  // Live Hybrid RAG Q&A state
  const [ragQuestion, setRagQuestion] = useState<string>('');
  const [ragLoading, setRagLoading] = useState<boolean>(false);
  const [ragError, setRagError] = useState<string | null>(null);
  const [ragAnswer, setRagAnswer] = useState<RagQueryAnswer | null>(null);

  const activePageContent: PolicyPageContent = useMemo(() => {
    const exact = report.policyPages.find((p) => p.pageNumber === currentPage);
    if (exact) return exact;
    return {
      pageNumber: currentPage,
      sectionLabel: `${report.summary.policyFileName.toUpperCase()} — PAGE ${currentPage}`,
      heading: `Page ${currentPage} — Policy Terms & Schedule`,
      paragraphs: [
        {
          text: 'Select a verified evidence card or ask a question in the Policy RAG bar to jump directly to indexed clauses with verified page citations.',
        },
        {
          text: `Indexed evidence pages in this report: ${report.policyPages
            .map((p) => `Page ${p.pageNumber}`)
            .join(', ')}.`,
        },
      ],
    };
  }, [currentPage, report.policyPages, report.summary.policyFileName]);

  const filteredEvidence = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.evidenceClauses.filter((item) => {
      if (polarityFilter !== 'all' && item.polarity !== polarityFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.clauseNumber.toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q)
      );
    });
  }, [report.evidenceClauses, polarityFilter, searchQuery]);

  const allCount = report.evidenceClauses.length;
  const appealCount = report.evidenceClauses.filter((c) => c.polarity === 'appeal').length;
  const rejectionCount = report.evidenceClauses.filter((c) => c.polarity === 'rejection').length;

  const handleAskRag = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = ragQuestion.trim();
    if (!q || ragLoading) return;

    setRagLoading(true);
    setRagError(null);
    try {
      const response = await fetch('/api/query-evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: report.ragMetadata?.sessionId || 'demo-session',
          question: q,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not query policy index.');
      }
      const result = data.result as RagQueryAnswer;
      setRagAnswer(result);
      if (result.sufficientEvidence && result.citations[0]?.pageNumber) {
        setCurrentPage(result.citations[0].pageNumber);
      }
    } catch (err: unknown) {
      setRagError(err instanceof Error ? err.message : 'Unable to run RAG query.');
    } finally {
      setRagLoading(false);
    }
  };

  const highlightSearch = (text: string) => {
    const q = searchQuery.trim();
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-accent-container text-on-accent-container px-0.5 rounded-sm">
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <>
      {/* Header & RAG Retrieval Pipeline Strip */}
      <section className="flex flex-col gap-4 border-b border-border pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface">
              Policy Evidence Explorer
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              Inspect verified policy clauses alongside exact PDF page citations and live Hybrid RAG search.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLowConfidenceMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-on-surface-variant hover:bg-surface-container font-label text-label-md cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              tune
            </span>
            <span>{lowConfidenceMode ? 'Restore Verified Results' : 'Test Low-Confidence Fallback'}</span>
          </button>
        </div>

        {/* Compact RAG Retrieval Pipeline Visualization */}
        <div className="bg-surface border border-border rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-on-surface">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant mr-1">RAG PIPELINE:</span>
            <span className="px-2.5 py-1 rounded bg-surface-container border border-border font-mono text-mono-sm">
              {report.ragMetadata?.chunksIndexed ?? 68} Chunks
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              arrow_forward
            </span>
            <span className="px-2.5 py-1 rounded bg-surface-container border border-border font-mono text-mono-sm">
              Dense + BM25
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              arrow_forward
            </span>
            <span className="px-2.5 py-1 rounded bg-surface-container border border-border font-mono text-mono-sm">
              RRF Re-rank
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              arrow_forward
            </span>
            <span className="px-2.5 py-1 rounded bg-primary-container text-on-primary-container border border-primary/20 font-mono text-mono-sm">
              Top {report.evidenceClauses.length} Clauses
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              arrow_forward
            </span>
            <span className="px-2.5 py-1 rounded bg-verdict-green-container text-on-verdict-green-container border border-verdict-green/20 font-mono text-mono-sm">
              Verified Citations
            </span>
          </div>
          {report.ragMetadata && (
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              Top Match: {Math.round(report.ragMetadata.topConfidenceScore * 100)}%
            </span>
          )}
        </div>
      </section>

      {/* Live Hybrid RAG Query Bar */}
      <section className="bg-surface border border-border rounded-lg p-4 flex flex-col gap-3">
        <form onSubmit={(e) => void handleAskRag(e)} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <span
              className="material-symbols-outlined text-[18px] text-primary absolute left-3 top-2.5"
              aria-hidden="true"
            >
              manage_search
            </span>
            <input
              type="text"
              value={ragQuestion}
              onChange={(e) => setRagQuestion(e.target.value)}
              placeholder={`Ask Hybrid RAG about your ${report.summary.insuranceType} documents (e.g., "What does the policy say about waiting period or depreciation?")`}
              aria-label="Ask Hybrid RAG a question about your policy"
              className="w-full pl-9 pr-3 py-2 text-body-sm bg-surface-container border border-border rounded text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={ragLoading || !ragQuestion.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${ragLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {ragLoading ? 'progress_activity' : 'search'}
            </span>
            <span>{ragLoading ? 'Retrieving...' : 'Ask Policy RAG'}</span>
          </button>
        </form>

        {ragError && (
          <p className="font-body text-body-sm text-verdict-red">{ragError}</p>
        )}

        {ragAnswer && (
          <div
            className={`rounded-md p-4 border flex flex-col gap-2 ${
              ragAnswer.sufficientEvidence
                ? 'bg-primary-container/40 border-primary/20'
                : 'bg-verdict-amber-container border-verdict-amber/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-primary">
                {ragAnswer.sufficientEvidence ? 'GROUNDED RAG ANSWER' : 'LOW-CONFIDENCE FALLBACK'}
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                Similarity: {Math.round(ragAnswer.confidenceScore * 100)}%
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface">{ragAnswer.answer}</p>
            {ragAnswer.citations.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {ragAnswer.citations.map((cit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPage(cit.pageNumber)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface border border-border hover:border-primary font-mono text-mono-sm text-primary cursor-pointer"
                  >
                    <span>
                      {cit.clauseRef} · Page {cit.pageNumber}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Low-Confidence Threshold Fallback Banner */}
      {lowConfidenceMode && (
        <div
          role="status"
          className="bg-verdict-amber-container border border-verdict-amber/30 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[20px] text-verdict-amber" aria-hidden="true">
              warning
            </span>
            <p className="font-title text-title-sm text-on-verdict-amber-container">
              Not enough information in the provided documents to answer this.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLowConfidenceMode(false)}
            className="font-label text-label-md text-on-verdict-amber-container underline cursor-pointer self-start sm:self-auto"
          >
            Restore Verified Results
          </button>
        </div>
      )}

      {/* Two-Column Document Intelligence Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: PDF Policy Viewer */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-lg flex flex-col overflow-hidden">
          {/* Viewer Toolbar */}
          <div className="bg-surface-container border-b border-border px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0" aria-hidden="true">
                picture_as_pdf
              </span>
              <span className="font-title text-title-sm text-on-surface truncate">
                {report.summary.policyFileName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="w-7 h-7 rounded border border-border bg-surface text-on-surface hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_left
                </span>
              </button>
              <span className="font-mono text-mono-sm text-on-surface tabular-nums px-1.5 whitespace-nowrap">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="w-7 h-7 rounded border border-border bg-surface text-on-surface hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

          {/* Search & Zoom Bar */}
          <div className="px-4 py-2.5 border-b border-border bg-surface flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <span
                className="material-symbols-outlined text-[16px] text-on-surface-variant absolute left-2.5 top-2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter clauses & highlight page text..."
                aria-label="Filter clauses and highlight page text"
                className="w-full pl-8 pr-3 py-1 text-body-sm bg-surface-container border border-border rounded text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(80, z - 10))}
                aria-label="Zoom out"
                className="w-7 h-7 rounded border border-border bg-surface text-on-surface-variant hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <span className="font-mono text-mono-sm text-on-surface-variant px-1.5 tabular-nums">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(125, z + 10))}
                aria-label="Zoom in"
                className="w-7 h-7 rounded border border-border bg-surface text-on-surface-variant hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>

          {/* Document Page Preview */}
          <div className="p-6 bg-surface-container-high overflow-auto">
            <div
              className="bg-surface border border-border rounded shadow-sm p-6 sm:p-8 flex flex-col gap-4 transition-transform duration-150 origin-top"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {activePageContent.sectionLabel}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  Page {activePageContent.pageNumber}
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-on-surface">{activePageContent.heading}</h3>

              {activePageContent.paragraphs.map((para, idx) =>
                para.highlighted ? (
                  <p
                    key={idx}
                    className="font-body text-body-sm text-on-surface leading-relaxed bg-accent-container/70 border border-accent/30 p-3 rounded"
                  >
                    {para.label && <strong>{para.label} </strong>}
                    {highlightSearch(para.text)}
                  </p>
                ) : (
                  <p key={idx} className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {para.label && <strong>{para.label} </strong>}
                    {highlightSearch(para.text)}
                  </p>
                )
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Relevant Evidence Cards */}
        {!lowConfidenceMode && (
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter evidence polarity"
              className="flex items-center gap-4 border-b border-border overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={polarityFilter === 'all'}
                onClick={() => setPolarityFilter('all')}
                className={`pb-2.5 border-b-2 font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                  polarityFilter === 'all'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                All Evidence ({allCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={polarityFilter === 'appeal'}
                onClick={() => setPolarityFilter('appeal')}
                className={`pb-2.5 border-b-2 font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                  polarityFilter === 'appeal'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Supporting Appeal ({appealCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={polarityFilter === 'rejection'}
                onClick={() => setPolarityFilter('rejection')}
                className={`pb-2.5 border-b-2 font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                  polarityFilter === 'rejection'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Supporting Rejection ({rejectionCount})
              </button>
            </div>

            {filteredEvidence.length === 0 ? (
              <div className="bg-surface border border-border rounded-md p-6 text-center flex flex-col gap-2">
                <p className="font-title text-title-sm text-on-surface">No matching clauses found</p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Clear your search query or switch polarity filters to view all verified clauses.
                </p>
              </div>
            ) : (
              filteredEvidence.map((card) => {
                const isSelected = selectedCardId === card.id && currentPage === card.pageNumber;
                const isAppeal = card.polarity === 'appeal';
                return (
                  <article
                    key={card.id}
                    onClick={() => {
                      setSelectedCardId(card.id);
                      setCurrentPage(card.pageNumber);
                    }}
                    className={`bg-surface border ${
                      isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-border hover:border-primary'
                    } rounded-md p-5 flex flex-col gap-3 transition-colors duration-150 cursor-pointer`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono text-mono-sm px-2 py-0.5 rounded ${
                            isAppeal
                              ? 'bg-primary-container text-on-primary-container'
                              : 'bg-surface-container text-on-surface-variant border border-border'
                          }`}
                        >
                          {card.clauseNumber}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          Page {card.pageNumber}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          • {card.relevanceLabel}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-label text-label-md whitespace-nowrap ${
                          isAppeal
                            ? 'bg-verdict-green-container text-on-verdict-green-container'
                            : 'bg-verdict-red-container text-on-verdict-red-container'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAppeal ? 'bg-verdict-green' : 'bg-verdict-red'
                          }`}
                          aria-hidden="true"
                        />
                        {isAppeal ? 'Supporting Appeal' : 'Supporting Rejection'}
                      </span>
                    </div>

                    <h3 className="font-title text-title-md text-on-surface">{card.title}</h3>
                    <blockquote className="font-body text-body-sm text-on-surface bg-surface-container border border-border rounded p-3">
                      {highlightSearch(card.quote)}
                    </blockquote>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      <strong>Why this matters:</strong> {card.explanation}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        )}
      </section>
    </>
  );
}
