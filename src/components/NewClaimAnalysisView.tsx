import React, { useRef, useState } from 'react';
import { DEMO_PRESETS, type DemoPresetId } from '../data/demoClaimData';
import type { InsuranceType, UploadedDocumentInfo } from '../types/claim';

interface NewClaimAnalysisViewProps {
  insuranceType: InsuranceType;
  onSetInsuranceType: (t: InsuranceType) => void;
  activeDemoPresetId: DemoPresetId;
  onSelectDemoPreset: (id: DemoPresetId) => void;
  policyDoc: UploadedDocumentInfo | null;
  rejectionDoc: UploadedDocumentInfo | null;
  supportingDocs: UploadedDocumentInfo[];
  onSetPolicyDoc: (doc: UploadedDocumentInfo | null) => void;
  onSetRejectionDoc: (doc: UploadedDocumentInfo | null) => void;
  onSetSupportingDocs: (docs: UploadedDocumentInfo[]) => void;
  onStartAnalysis: () => void;
}

const INSURANCE_TYPES: InsuranceType[] = [
  'Auto-Detect',
  'Health Insurance',
  'Motor / Vehicle Insurance',
  'Life / Term Insurance',
  'Travel Insurance',
  'Home & Property Insurance',
  'Commercial / Fire / Marine',
];

const MAX_BYTES = 25 * 1024 * 1024;
const ACCEPTED_EXTS = ['.pdf', '.docx', '.txt', '.md', '.csv', '.png', '.jpg', '.jpeg', '.webp'];
const ACCEPT_ATTR =
  '.pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/csv,image/png,image/jpeg,image/webp';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileFormatLabel(name: string): string {
  const ext = name.split('.').pop()?.toUpperCase() || 'DOC';
  return ext;
}

function readFilePayload(file: File): Promise<{ base64: string; isValidFormat: boolean }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const result = reader.result;
      if (!(result instanceof ArrayBuffer)) {
        reject(new Error('Unexpected file read format.'));
        return;
      }
      const bytes = new Uint8Array(result);
      const lower = file.name.toLowerCase();
      let isValidFormat = true;

      if (lower.endsWith('.pdf')) {
        const header = String.fromCharCode(...bytes.slice(0, 5));
        isValidFormat = header === '%PDF-';
      } else if (lower.endsWith('.docx')) {
        // DOCX is a ZIP archive starting with PK\x03\x04
        isValidFormat = bytes[0] === 0x50 && bytes[1] === 0x4b;
      }

      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      resolve({ base64: btoa(binary), isValidFormat });
    };
    reader.readAsArrayBuffer(file);
  });
}

export function NewClaimAnalysisView({
  insuranceType,
  onSetInsuranceType,
  activeDemoPresetId,
  onSelectDemoPreset,
  policyDoc,
  rejectionDoc,
  supportingDocs,
  onSetPolicyDoc,
  onSetRejectionDoc,
  onSetSupportingDocs,
  onStartAnalysis,
}: NewClaimAnalysisViewProps) {
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [draggingTarget, setDraggingTarget] = useState<'policy' | 'rejection' | 'supporting' | null>(
    null
  );
  const [isInitializing, setIsInitializing] = useState(false);

  const policyInputRef = useRef<HTMLInputElement>(null);
  const rejectionInputRef = useRef<HTMLInputElement>(null);
  const supportingInputRef = useRef<HTMLInputElement>(null);
  const transitionDialogRef = useRef<HTMLDialogElement>(null);

  const ready = Boolean(policyDoc && rejectionDoc);

  const processFile = async (file: File): Promise<UploadedDocumentInfo | null> => {
    const lower = file.name.toLowerCase();
    const hasAllowedExt = ACCEPTED_EXTS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt || file.size > MAX_BYTES || file.size === 0) {
      setErrorBanner(
        'Only PDF, DOCX, TXT, CSV, or scanned PNG/JPG files up to 25 MB are accepted. Please select a valid insurance document.'
      );
      return null;
    }

    const { base64, isValidFormat } = await readFilePayload(file);
    if (!isValidFormat) {
      setErrorBanner(
        `The file "${file.name}" failed format verification. Please upload a valid non-corrupted PDF, DOCX, text, or image file.`
      );
      return null;
    }

    const estimatedPages = lower.endsWith('.pdf')
      ? Math.max(1, Math.min(120, Math.round(file.size / 95000) || 1))
      : 1;

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      pageCountEstimate: estimatedPages,
      isDemo: false,
      base64,
    };
  };

  const handleFilePicked = async (
    file: File | undefined,
    target: 'policy' | 'rejection'
  ) => {
    if (!file) return;
    setErrorBanner(null);
    try {
      const info = await processFile(file);
      if (!info) return;
      if (target === 'policy') {
        onSetPolicyDoc(info);
      } else {
        onSetRejectionDoc(info);
      }
    } catch {
      setErrorBanner('Could not process the selected file. Please verify the document and try again.');
    }
  };

  const handleSupportingPicked = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorBanner(null);
    const added: UploadedDocumentInfo[] = [];
    for (const file of Array.from(files)) {
      try {
        const info = await processFile(file);
        if (info) added.push(info);
      } catch {
        setErrorBanner(`Could not read supporting file "${file.name}".`);
      }
    }
    if (added.length > 0) {
      onSetSupportingDocs([...supportingDocs, ...added]);
    }
  };

  const handleLoadDemo = (presetId: DemoPresetId = activeDemoPresetId) => {
    setErrorBanner(null);
    onSelectDemoPreset(presetId);
  };

  const handleSimulateError = () => {
    setErrorBanner(
      'Only PDF, DOCX, TXT, CSV, or scanned PNG/JPG files up to 25 MB are accepted. Please upload a valid document.'
    );
  };

  const handleAnalyseClick = () => {
    if (!ready || isInitializing) return;
    setIsInitializing(true);
    transitionDialogRef.current?.showModal();
    setTimeout(() => {
      if (transitionDialogRef.current?.open) {
        transitionDialogRef.current.close();
      }
      setIsInitializing(false);
      onStartAnalysis();
    }, 900);
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface">
            Let&apos;s understand what went wrong.
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant">
            Upload your policy, rejection letter, and any supporting records across any insurance type for Hybrid RAG analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {(['health', 'motor', 'life'] as DemoPresetId[]).map((presetId) => {
            const preset = DEMO_PRESETS[presetId];
            const isActiveDemo = policyDoc?.isDemo && activeDemoPresetId === presetId;
            return (
              <button
                key={presetId}
                type="button"
                title={preset.label}
                onClick={() => handleLoadDemo(presetId)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border transition-colors duration-150 cursor-pointer whitespace-nowrap font-label text-label-md ${
                  isActiveDemo
                    ? 'border-primary bg-primary-container text-on-primary-container'
                    : 'border-border bg-surface text-primary hover:bg-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  science
                </span>
                <span>{presetId.charAt(0).toUpperCase() + presetId.slice(1)} Demo</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleSimulateError}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border bg-surface text-on-surface-variant hover:bg-surface-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-label-md">Test Invalid File</span>
          </button>
        </div>
      </section>

      {/* Insurance Type Selector Strip */}
      <section className="bg-surface border border-border rounded-lg p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              category
            </span>
            <span className="font-title text-title-sm text-on-surface">Insurance Line</span>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            SUPPORTS HEALTH · MOTOR · LIFE · TRAVEL · HOME · COMMERCIAL
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {INSURANCE_TYPES.map((type) => {
            const active = insuranceType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => onSetInsuranceType(type)}
                className={`px-3 py-1.5 rounded font-label text-label-md cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant border border-border hover:text-on-surface'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </section>

      {/* Invalid File Error Banner */}
      {errorBanner && (
        <div
          role="alert"
          className="bg-verdict-red-container border border-verdict-red/30 rounded-md p-4 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-verdict-red mt-0.5" aria-hidden="true">
              error
            </span>
            <div className="flex flex-col gap-1">
              <span className="font-title text-title-sm text-on-verdict-red-container">
                Invalid document format detected
              </span>
              <p className="font-body text-body-sm text-on-verdict-red-container">{errorBanner}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="text-on-verdict-red-container hover:opacity-75 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Split Upload Workspace: Card A & Card B */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* CARD A: INSURANCE POLICY DOCUMENT */}
        <article className="bg-surface border border-border rounded-lg p-6 flex flex-col justify-between gap-5 h-full">
          <header className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  description
                </span>
              </div>
              <div>
                <span className="font-mono text-mono-sm text-on-surface-variant">CARD A</span>
                <h2 className="font-title text-title-lg text-on-surface">Insurance Policy Document</h2>
              </div>
            </div>
            {policyDoc ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-verdict-green-container text-on-verdict-green-container font-label text-label-md whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-verdict-green" aria-hidden="true" />
                <span>Uploaded</span>
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded bg-surface-container text-on-surface-variant font-label text-label-md border border-border whitespace-nowrap">
                <span>Required</span>
              </span>
            )}
          </header>

          {/* Dropzone Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingTarget('policy');
            }}
            onDragLeave={() => setDraggingTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingTarget(null);
              void handleFilePicked(e.dataTransfer.files?.[0], 'policy');
            }}
            className={`border-2 border-dashed ${
              draggingTarget === 'policy'
                ? 'border-primary bg-primary-container/30'
                : 'border-border bg-surface-container'
            } hover:border-primary rounded-md p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors duration-150`}
          >
            <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
              cloud_upload
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-title text-title-sm text-on-surface">
                Drag and drop your Policy Wording or Schedule here
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                PDF, DOCX, TXT, CSV, or scanned JPG/PNG • Max 25 MB
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg cursor-pointer transition-colors duration-150">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                folder_open
              </span>
              <span>Browse File</span>
              <input
                ref={policyInputRef}
                type="file"
                accept={ACCEPT_ATTR}
                className="sr-only"
                onChange={(e) => {
                  void handleFilePicked(e.target.files?.[0], 'policy');
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* Uploaded Document Preview */}
          {policyDoc && (
            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded bg-surface border border-border flex items-center justify-center flex-shrink-0 text-primary">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      picture_as_pdf
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-title text-title-sm text-on-surface truncate">{policyDoc.name}</p>
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {formatFileSize(policyDoc.sizeBytes)} • {policyDoc.pageCountEstimate} page(s) •{' '}
                      {getFileFormatLabel(policyDoc.name)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-verdict-green flex-shrink-0 tabular-nums">100%</span>
              </div>
              <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                <div className="h-full bg-verdict-green w-full transition-all duration-300" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-body text-body-sm text-on-surface-variant">
                  {policyDoc.isDemo ? 'Demo file pre-loaded for walkthrough' : 'Ready for RAG chunking & embedding'}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => policyInputRef.current?.click()}
                    className="font-label text-label-md text-primary hover:underline cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetPolicyDoc(null)}
                    className="font-label text-label-md text-on-verdict-red-container hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}
        </article>

        {/* CARD B: CLAIM REJECTION LETTER */}
        <article className="bg-surface border border-border rounded-lg p-6 flex flex-col justify-between gap-5 h-full">
          <header className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-accent-container text-on-accent-container flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  assignment_late
                </span>
              </div>
              <div>
                <span className="font-mono text-mono-sm text-on-surface-variant">CARD B</span>
                <h2 className="font-title text-title-lg text-on-surface">Claim Rejection Letter</h2>
              </div>
            </div>
            {rejectionDoc ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-verdict-green-container text-on-verdict-green-container font-label text-label-md whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-verdict-green" aria-hidden="true" />
                <span>Uploaded</span>
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded bg-surface-container text-on-surface-variant font-label text-label-md border border-border whitespace-nowrap">
                <span>Required</span>
              </span>
            )}
          </header>

          {/* Dropzone Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingTarget('rejection');
            }}
            onDragLeave={() => setDraggingTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingTarget(null);
              void handleFilePicked(e.dataTransfer.files?.[0], 'rejection');
            }}
            className={`border-2 border-dashed ${
              draggingTarget === 'rejection'
                ? 'border-primary bg-primary-container/30'
                : 'border-border bg-surface-container'
            } hover:border-primary rounded-md p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors duration-150`}
          >
            <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
              cloud_upload
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-title text-title-sm text-on-surface">
                Drag and drop your Rejection / Repudiation Notice here
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                PDF, DOCX, TXT, CSV, or scanned JPG/PNG • Max 25 MB
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg cursor-pointer transition-colors duration-150">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                folder_open
              </span>
              <span>Browse File</span>
              <input
                ref={rejectionInputRef}
                type="file"
                accept={ACCEPT_ATTR}
                className="sr-only"
                onChange={(e) => {
                  void handleFilePicked(e.target.files?.[0], 'rejection');
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* Uploaded Document Preview */}
          {rejectionDoc && (
            <div className="bg-surface-container border border-border rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded bg-surface border border-border flex items-center justify-center flex-shrink-0 text-verdict-red">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      picture_as_pdf
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-title text-title-sm text-on-surface truncate">{rejectionDoc.name}</p>
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {formatFileSize(rejectionDoc.sizeBytes)} • {rejectionDoc.pageCountEstimate} page(s) •{' '}
                      {getFileFormatLabel(rejectionDoc.name)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-verdict-green flex-shrink-0 tabular-nums">100%</span>
              </div>
              <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                <div className="h-full bg-verdict-green w-full transition-all duration-300" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-body text-body-sm text-on-surface-variant">
                  {rejectionDoc.isDemo ? 'Demo file pre-loaded for walkthrough' : 'Ready for query extraction'}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => rejectionInputRef.current?.click()}
                    className="font-label text-label-md text-primary hover:underline cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetRejectionDoc(null)}
                    className="font-label text-label-md text-on-verdict-red-container hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}
        </article>
      </section>

      {/* CARD C: OPTIONAL SUPPORTING EVIDENCE DOCUMENTS */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDraggingTarget('supporting');
        }}
        onDragLeave={() => setDraggingTarget(null)}
        onDrop={(e) => {
          e.preventDefault();
          setDraggingTarget(null);
          void handleSupportingPicked(e.dataTransfer.files);
        }}
        className={`bg-surface border ${
          draggingTarget === 'supporting' ? 'border-primary bg-primary-container/20' : 'border-border'
        } rounded-lg p-6 flex flex-col gap-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-secondary-container text-on-secondary-container flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                attach_file
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-mono-sm text-on-surface-variant">CARD C • OPTIONAL</span>
                <h2 className="font-title text-title-md text-on-surface">
                  Supporting Claim Evidence ({supportingDocs.length})
                </h2>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">
                Attach discharge summaries, repair estimates, surveyor reports, FIR, bills, or prior policies to index in RAG.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded border border-primary bg-surface text-primary hover:bg-primary-container font-label text-label-md cursor-pointer self-start sm:self-auto whitespace-nowrap">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Add Supporting Files</span>
            <input
              ref={supportingInputRef}
              type="file"
              multiple
              accept={ACCEPT_ATTR}
              className="sr-only"
              onChange={(e) => {
                void handleSupportingPicked(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {supportingDocs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {supportingDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-surface-container border border-border rounded-md p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0" aria-hidden="true">
                    description
                  </span>
                  <div className="min-w-0">
                    <p className="font-title text-title-sm text-on-surface truncate">{doc.name}</p>
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {formatFileSize(doc.sizeBytes)} • {getFileFormatLabel(doc.name)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSetSupportingDocs(supportingDocs.filter((d) => d.id !== doc.id))}
                  aria-label={`Remove ${doc.name}`}
                  className="text-on-surface-variant hover:text-verdict-red cursor-pointer flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Validation, Privacy & Primary CTA Bar */}
      <section className="bg-surface border border-border rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <div className={`flex items-center gap-2 ${ready ? 'text-verdict-green' : 'text-verdict-amber'}`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {ready ? 'check_circle' : 'pending'}
            </span>
            <span className="font-title text-title-sm">
              {ready
                ? `Documents validated (${2 + supportingDocs.length} files) and ready for Hybrid Dense + BM25 RAG indexing.`
                : 'Upload both your Insurance Policy Document and Rejection Letter to enable Hybrid RAG analysis.'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
              lock
            </span>
            <p className="font-body text-body-sm">
              Processed strictly in your active session with zero long-term storage or model training.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!ready || isInitializing}
          onClick={handleAnalyseClick}
          className={
            ready
              ? 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-colors duration-150 cursor-pointer flex-shrink-0 whitespace-nowrap'
              : 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-surface-container-high text-on-surface-variant border border-border cursor-not-allowed opacity-70 flex-shrink-0 whitespace-nowrap'
          }
        >
          <span className="font-label text-label-lg">Analyse My Claim →</span>
        </button>
      </section>

      {/* Analysis Transition Overlay */}
      <dialog
        ref={transitionDialogRef}
        className="bg-surface text-on-surface border border-border rounded-lg p-8 max-w-md w-full m-auto shadow-lg backdrop:bg-on-background/50 text-center"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px] animate-spin" aria-hidden="true">
              sync
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-on-surface">Initializing RAG Pipeline</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Parsing documents, chunking clauses, and preparing vector embeddings...
          </p>
        </div>
      </dialog>
    </>
  );
}
