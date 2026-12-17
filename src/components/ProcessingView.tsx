import { useEffect, useRef, useState } from 'react';
import { DEMO_PRESETS, type DemoPresetId } from '../data/demoClaimData';
import { EditorialImage } from './EditorialImage';
import type { ClaimAnalysisReport, InsuranceType, UploadedDocumentInfo } from '../types/claim';

const STAGES = [
  '1. Reading policy & claim documents',
  '2. Extracting rejection details & domain',
  '3. Splitting documents into clause chunks',
  '4. Generating vector embeddings (gemini-embedding-2)',
  '5. Hybrid Dense + BM25 retrieval & re-ranking',
  '6. Verifying evidence and page citations',
  '7. Preparing appeal assessment & draft',
];

const DEMO_ACTIVITY_LINES = [
  'Activity: Reading policy document structure and OCR layer...',
  'Activity: Parsing TPA repudiation notice and cited exclusion clauses...',
  'Activity: Segmenting policy wording into indexed clause chunks...',
  'Activity: Generating dense vector embeddings and BM25 lexical index...',
  'Activity: Matching policy clauses using hybrid dense + BM25 retrieval...',
  'Activity: Verifying clause IDs against exact PDF page boundaries...',
  'Activity: Appeal assessment complete. Ready to inspect Claim Intelligence Report.',
];

interface ProcessingViewProps {
  insuranceType: InsuranceType;
  activeDemoPresetId: DemoPresetId;
  policyDoc: UploadedDocumentInfo | null;
  rejectionDoc: UploadedDocumentInfo | null;
  supportingDocs: UploadedDocumentInfo[];
  onReportReady: (report: ClaimAnalysisReport) => void;
  onViewReport: () => void;
  onBackToUpload: () => void;
}

export function ProcessingView({
  insuranceType,
  activeDemoPresetId,
  policyDoc,
  rejectionDoc,
  supportingDocs,
  onReportReady,
  onViewReport,
  onBackToUpload,
}: ProcessingViewProps) {
  const activeDemoReport = DEMO_PRESETS[activeDemoPresetId].report;
  const isCustomUpload = Boolean(policyDoc?.base64 && rejectionDoc?.base64);
  const [activeStage, setActiveStage] = useState<number>(isCustomUpload ? 1 : 5);
  const [liveActivity, setLiveActivity] = useState<string>(
    isCustomUpload
      ? 'Activity: Initializing Hybrid RAG document parser...'
      : DEMO_ACTIVITY_LINES[4]
  );
  const [completedAll, setCompletedAll] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState<boolean>(false);

  const hasStartedCustomRef = useRef(false);
  const onReportReadyRef = useRef(onReportReady);
  onReportReadyRef.current = onReportReady;

  const progressPercent = completedAll
    ? 100
    : activeStage === 5
      ? 68
      : Math.min(95, Math.round((activeStage / 7) * 95));

  // Demo mode: start faithfully at Stage 5 (68%) matching Stitch design
  useEffect(() => {
    if (isCustomUpload) return;

    const t1 = setTimeout(() => {
      setActiveStage(6);
      setLiveActivity(DEMO_ACTIVITY_LINES[5]);
    }, 2200);
    const t2 = setTimeout(() => {
      setActiveStage(7);
      setLiveActivity(DEMO_ACTIVITY_LINES[6]);
    }, 3800);
    const t3 = setTimeout(() => {
      setCompletedAll(true);
      onReportReadyRef.current(activeDemoReport);
    }, 5200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isCustomUpload, activeDemoReport]);

  // Custom upload mode: stream real Hybrid RAG progress via SSE from /api/analyze-claim-stream
  useEffect(() => {
    if (!isCustomUpload || hasStartedCustomRef.current) return;
    hasStartedCustomRef.current = true;

    const controller = new AbortController();

    async function runStreamingRag() {
      try {
        const response = await fetch('/api/analyze-claim-stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            insuranceType,
            policyDoc: {
              name: policyDoc?.name,
              mimeType: policyDoc?.mimeType,
              sizeBytes: policyDoc?.sizeBytes,
              base64: policyDoc?.base64,
            },
            rejectionDoc: {
              name: rejectionDoc?.name,
              mimeType: rejectionDoc?.mimeType,
              sizeBytes: rejectionDoc?.sizeBytes,
              base64: rejectionDoc?.base64,
            },
            supportingDocs: supportingDocs
              .filter((d) => Boolean(d.base64))
              .map((d) => ({
                name: d.name,
                mimeType: d.mimeType,
                sizeBytes: d.sizeBytes,
                base64: d.base64,
              })),
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error(`Server returned status ${response.status} during RAG indexing.`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const lines = frame.split('\n');
            let eventName = 'message';
            let dataStr = '';
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataStr += line.slice(5).trim();
              }
            }
            if (!dataStr) continue;

            const payload = JSON.parse(dataStr);
            if (eventName === 'progress') {
              const stage = Number(payload.stage) || 1;
              setActiveStage(stage);
              if (payload.message) {
                setLiveActivity(`Activity: ${payload.message}`);
              }
            } else if (eventName === 'result') {
              setActiveStage(7);
              setCompletedAll(true);
              setLiveActivity('Activity: Hybrid RAG verification complete. Report ready.');
              onReportReadyRef.current(payload.report);
            } else if (eventName === 'error') {
              throw new Error(payload.error || 'Hybrid RAG pipeline failed.');
            }
          }
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setApiError(
          err instanceof Error ? err.message : 'Unable to complete Hybrid RAG document analysis.'
        );
      }
    }

    void runStreamingRag();

    return () => {
      controller.abort();
    };
  }, [isCustomUpload, insuranceType, policyDoc, rejectionDoc, supportingDocs]);

  const handleFastForward = () => {
    if (isCustomUpload && !completedAll) return;
    setActiveStage(7);
    setCompletedAll(true);
    setIsRedirecting(true);
    onReportReady(activeDemoReport);
    setTimeout(() => {
      onViewReport();
    }, 500);
  };

  const citationVerifierStatus =
    completedAll || activeStage >= 7 ? 'Verified' : activeStage === 6 ? 'Checking' : 'Queued';
  const verdictEngineStatus = completedAll ? 'Ready' : activeStage >= 7 ? 'Scoring' : 'Pending';

  return (
    <>
      {/* Header + Privacy Indicator */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-mono-sm text-primary">HYBRID RAG INVESTIGATION ENGINE</span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface">
            Your documents are being investigated.
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-secondary-container text-on-secondary-container border border-secondary/30 flex-shrink-0 self-start sm:self-auto">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            verified_user
          </span>
          <span className="font-label text-label-md">Encrypted Session Processing</span>
        </div>
      </section>

      {apiError && (
        <div
          role="alert"
          className="bg-verdict-red-container border border-verdict-red/30 rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[22px] text-verdict-red mt-0.5" aria-hidden="true">
              error
            </span>
            <div className="flex flex-col gap-1">
              <span className="font-title text-title-sm text-on-verdict-red-container">
                Hybrid RAG analysis interrupted
              </span>
              <p className="font-body text-body-sm text-on-verdict-red-container">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToUpload}
            className="px-4 py-2 rounded bg-surface border border-verdict-red/30 text-on-verdict-red-container font-label text-label-md hover:bg-surface-container cursor-pointer flex-shrink-0"
          >
            Back to Upload
          </button>
        </div>
      )}

      {/* Overall Progress Bar */}
      <section className="bg-surface border border-border rounded-lg p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="font-title text-title-md text-on-surface">Pipeline Progress</span>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-primary-container text-on-primary-container tabular-nums">
              Stage {completedAll ? 7 : activeStage} of 7
            </span>
          </div>
          <span className="font-mono text-mono-md text-primary tabular-nums">{progressPercent}%</span>
        </div>
        <div className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden border border-border">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="font-mono text-mono-sm text-on-surface-variant">
          {isRedirecting
            ? 'Activity: Appeal assessment complete. Redirecting to Intelligence Report...'
            : liveActivity}
        </p>
      </section>

      {/* Central Visualization + 7-Stage Pipeline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interconnected Document Nodes */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-lg p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-title text-title-lg text-on-surface">Evidence Graph Topology</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {insuranceType.toUpperCase()}
            </span>
          </div>

          <EditorialImage
            src="/src/assets/images/rag_clause_architecture_1797479255690.jpg"
            alt="Layered policy clauses connected by dense semantic and lexical retrieval links"
            aspectClass="aspect-[21/9]"
          />

          <div className="bg-surface-container border border-border rounded-md p-6 flex flex-col gap-6">
            {/* Input Document Nodes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface border border-border rounded-md p-3.5 flex items-center gap-3">
                <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                  description
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface truncate">
                    Policy ({supportingDocs.length + 1} doc{supportingDocs.length > 0 ? 's' : ''})
                  </p>
                  <p className="font-mono text-mono-sm text-verdict-green tabular-nums">
                    {policyDoc?.pageCountEstimate ?? 42} pages indexed
                  </p>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-md p-3.5 flex items-center gap-3">
                <span className="material-symbols-outlined text-[22px] text-accent" aria-hidden="true">
                  assignment_late
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface truncate">Rejection Notice</p>
                  <p className="font-mono text-mono-sm text-verdict-green">
                    {activeStage >= 2 ? 'Grounds parsed' : 'Reading...'}
                  </p>
                </div>
              </div>
            </div>

            {/* Central Active RAG Node */}
            <div className="flex justify-center">
              <div className="animate-node-pulse bg-primary text-on-primary rounded-lg px-5 py-4 flex items-center gap-3 shadow-sm">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  hub
                </span>
                <div>
                  <p className="font-title text-title-sm">Hybrid Dense + BM25 Retrieval</p>
                  <p className="font-mono text-mono-sm opacity-90">
                    gemini-embedding-2 + RRF ranking
                  </p>
                </div>
              </div>
            </div>

            {/* Output Verification Nodes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface border border-border rounded-md p-3.5 flex items-center gap-3">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    citationVerifierStatus === 'Verified'
                      ? 'text-verdict-green'
                      : citationVerifierStatus === 'Checking'
                        ? 'text-primary'
                        : 'text-on-surface-variant'
                  }`}
                  aria-hidden="true"
                >
                  fact_check
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface">Citation Verifier</p>
                  <p
                    className={`font-mono text-mono-sm ${
                      citationVerifierStatus === 'Verified'
                        ? 'text-verdict-green'
                        : citationVerifierStatus === 'Checking'
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {citationVerifierStatus}
                  </p>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-md p-3.5 flex items-center gap-3">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    verdictEngineStatus === 'Ready'
                      ? 'text-verdict-green'
                      : verdictEngineStatus === 'Scoring'
                        ? 'text-primary'
                        : 'text-on-surface-variant'
                  }`}
                  aria-hidden="true"
                >
                  balance
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface">Verdict Engine</p>
                  <p
                    className={`font-mono text-mono-sm ${
                      verdictEngineStatus === 'Ready'
                        ? 'text-verdict-green'
                        : verdictEngineStatus === 'Scoring'
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {verdictEngineStatus}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="font-body text-body-sm text-on-surface-variant">
            Factual findings and appeal strength are withheld until all citation checks pass verification thresholds.
          </p>
        </div>

        {/* Right: 7 Processing Stages Timeline */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-lg p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-title text-title-lg text-on-surface">Investigation Stages</h2>
            {!isCustomUpload && (
              <button
                type="button"
                onClick={handleFastForward}
                className="font-label text-label-md text-primary hover:underline cursor-pointer"
              >
                Fast-Forward to Report →
              </button>
            )}
          </div>

          <ol className="flex flex-col gap-3">
            {STAGES.map((label, idx) => {
              const stageNum = idx + 1;
              const isDone = completedAll || stageNum < activeStage;
              const isActive = !completedAll && stageNum === activeStage;

              return (
                <li
                  key={label}
                  className={`flex items-center justify-between gap-3 p-3 rounded-md border ${
                    isDone
                      ? 'bg-surface-container border-border'
                      : isActive
                        ? 'bg-primary-container border-primary/30'
                        : 'bg-surface border-border'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isDone ? (
                      <span className="material-symbols-outlined text-[20px] text-verdict-green flex-shrink-0" aria-hidden="true">
                        check_circle
                      </span>
                    ) : isActive ? (
                      <span
                        className="material-symbols-outlined text-[20px] text-primary animate-spin flex-shrink-0"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                    ) : (
                      <span
                        className="material-symbols-outlined text-[20px] text-on-surface-variant flex-shrink-0"
                        aria-hidden="true"
                      >
                        radio_button_unchecked
                      </span>
                    )}
                    <span
                      className={`font-title text-title-sm truncate ${
                        isDone
                          ? 'text-on-surface'
                          : isActive
                            ? 'text-on-primary-container'
                            : 'text-on-surface-variant'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-mono-sm flex-shrink-0 ${
                      isDone
                        ? 'text-verdict-green'
                        : isActive
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {isDone ? 'Completed' : isActive ? 'Processing' : 'Pending'}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={isCustomUpload && !completedAll}
              onClick={() => {
                if (!completedAll && !isCustomUpload) {
                  onReportReady(activeDemoReport);
                }
                onViewReport();
              }}
              className={
                isCustomUpload && !completedAll
                  ? 'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-high text-on-surface-variant border border-border cursor-not-allowed opacity-70'
                  : 'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-150 cursor-pointer'
              }
            >
              <span className="font-label text-label-lg">View Claim Intelligence Report</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
