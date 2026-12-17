import { EditorialImage } from './EditorialImage';
import { DEMO_PRESETS, type DemoPresetId } from '../data/demoClaimData';
import type { AppScreen } from '../types/claim';

interface OverviewViewProps {
  onNavigate: (screen: AppScreen) => void;
  onLaunchDemoPreset: (presetId: DemoPresetId) => void;
}

export function OverviewView({ onNavigate, onLaunchDemoPreset }: OverviewViewProps) {
  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center bg-surface border border-border rounded-lg p-6 sm:p-8 lg:p-10">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-primary-container text-on-primary-container border border-primary/20">
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                manage_search
              </span>
              <span className="font-label text-label-md">Hybrid Dense + BM25 RAG</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-secondary-container text-on-secondary-container border border-secondary/30">
              <span
                className="material-symbols-outlined text-[15px] text-on-secondary-container"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span className="font-label text-label-md">Privacy-First Zero Retention</span>
            </span>
          </div>

          <div className="flex flex-col gap-4">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
              Your claim was rejected. Your right to understand it wasn&apos;t.
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Turn dense Health, Motor, Life, Travel, Home, and Commercial insurance policies into plain answers, page-cited evidence, and appeal-ready representations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('new-claim-analysis')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Analyse My Claim</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>

            <button
              type="button"
              onClick={scrollToHowItWorks}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-surface text-primary border border-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Explore How It Works</span>
            </button>
          </div>
        </div>

        {/* Editorial Document Intelligence Visual */}
        <div className="lg:col-span-5">
          <div className="relative bg-surface-container border border-border rounded-lg p-5 sm:p-6 overflow-hidden">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
              <span className="font-mono text-mono-sm text-on-surface-variant">DOCUMENT INTELLIGENCE PREVIEW</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-accent-container text-on-accent-container font-mono text-mono-sm">
                IRDAI-Aligned
              </span>
            </div>

            <div className="relative flex flex-col gap-3">
              {/* Policy Document Card */}
              <div className="bg-surface border border-border rounded-md p-4 shadow-sm relative overflow-hidden">
                <div
                  className="animate-scan-line absolute left-0 right-0 h-0.5 bg-accent/50 pointer-events-none z-0"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0" aria-hidden="true">
                      description
                    </span>
                    <span className="font-title text-title-sm text-on-surface truncate">
                      Health_Policy_Wording.pdf
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-primary bg-primary-container px-2 py-0.5 rounded flex-shrink-0">
                    Page 14
                  </span>
                </div>
                <p className="relative z-10 font-body text-body-sm text-on-surface-variant">
                  <span className="bg-accent-container text-on-accent-container px-1 rounded-sm font-semibold">
                    Clause 4.1(b)
                  </span>{' '}
                  — Continuous coverage portability credit from prior insurer applies toward waiting period computation.
                </p>
              </div>

              {/* Connector Pill */}
              <div className="flex items-center justify-center">
                <div className="animate-float-slow inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary text-on-primary shadow-sm">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    hub
                  </span>
                  <span className="font-mono text-mono-sm">Cross-verifying 2 documents</span>
                </div>
              </div>

              {/* Rejection Letter Card */}
              <div className="bg-surface border border-border rounded-md p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-[18px] text-verdict-red flex-shrink-0" aria-hidden="true">
                      gavel
                    </span>
                    <span className="font-title text-title-sm text-on-surface truncate">
                      Claim_Rejection_Notice.pdf
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-on-verdict-amber-container bg-verdict-amber-container px-2 py-0.5 rounded flex-shrink-0">
                    Amber Verdict
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Ground cited: Pre-existing condition waiting period. Portability records may rebut exclusion.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Editorial Showcase & Sample Casework Desk */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <EditorialImage
            src="/src/assets/images/hero_claims_desk_1797479255374.jpg"
            alt="Warm sunlit legal study desk with deep teal and cream insurance policy folders labeled Life, Health, Vehicle, and Home beside a brass balance scale"
            aspectClass="aspect-[16/9] h-full"
            eyebrow="CLAIM EVIDENCE STUDIO"
            caption="Every policy word indexed. Every exclusion checked against binding clauses before you appeal."
          />
        </div>

        <div className="lg:col-span-5 bg-surface border border-border rounded-lg p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-primary">INSTANT MULTI-INSURANCE DEMOS</span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Explore real claim disputes
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Launch a pre-loaded insurance packet to inspect how Hybrid RAG evaluates rejections across distinct Indian insurance domains.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {(['health', 'motor', 'life'] as DemoPresetId[]).map((presetId) => {
              const preset = DEMO_PRESETS[presetId];
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => onLaunchDemoPreset(presetId)}
                  className="w-full text-left bg-surface-container hover:bg-primary-container/60 border border-border hover:border-primary rounded-md p-3.5 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-sm text-on-surface truncate">{preset.label}</p>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{preset.shortTag}</p>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Three Feature Highlights */}
      <section className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-headline text-headline-lg text-on-surface">Built for clarity under pressure</h2>
          <span className="font-mono text-mono-sm text-on-surface-variant hidden sm:inline">
            EVIDENCE-FIRST ARCHITECTURE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="bg-surface border border-border rounded-md p-6 flex flex-col gap-3 h-full">
            <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                translate
              </span>
            </div>
            <h3 className="font-title text-title-lg text-on-surface">Understand Your Rejection.</h3>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Decode dense TPA, surveyor, and insurer repudiation notices into plain English so you know exactly which clause was invoked and why.
            </p>
          </article>

          <article className="bg-surface border border-border rounded-md p-6 flex flex-col gap-3 h-full">
            <div className="w-10 h-10 rounded bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                find_in_page
              </span>
            </div>
            <h3 className="font-title text-title-lg text-on-surface">Find Evidence in Your Policy.</h3>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Hybrid retrieval surfaces exact policy clauses and add-on endorsements with verified page numbers—distinguishing arguments for and against your appeal.
            </p>
          </article>

          <article className="bg-surface border border-border rounded-md p-6 flex flex-col gap-3 h-full">
            <div className="w-10 h-10 rounded bg-accent-container text-on-accent-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                article
              </span>
            </div>
            <h3 className="font-title text-title-lg text-on-surface">Prepare Your Appeal.</h3>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Generate a structured, citation-backed appeal letter ready for PDF or DOCX export, paired with a step-by-step IRDAI escalation path.
            </p>
          </article>
        </div>
      </section>

      {/* Supported Insurance Lines & Document Formats Split Card */}
      <section className="bg-surface border border-border rounded-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <EditorialImage
            src="/src/assets/images/insurance_coverage_flatlay_1797479256859.jpg"
            alt="Editorial studio flatlay of cream, sage, and deep teal linen-bound insurance policy dossiers arranged cleanly with brass paperclips on warm travertine stone"
            aspectClass="aspect-[4/3]"
            eyebrow="UNIVERSAL POLICY INGESTION"
            caption="Multi-line coverage & scanned OCR support"
          />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-5">
          <div>
            <span className="font-mono text-mono-sm text-primary">ALL INSURANCE LINES · ALL FORMATS</span>
            <h2 className="font-headline text-headline-lg text-on-surface mt-1">
              One workspace for every policy type
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-2 text-pretty">
              Upload searchable PDFs, scanned document images, Word policies, or tabular bills. NyayaBima detects your insurance line automatically and adapts retrieval queries to domain rules.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: 'Health & Mediclaim', desc: 'PED waiting periods, portability, cashless denials' },
              { title: 'Motor & Zero-Dep', desc: 'IMT-23 endorsements, IDV, surveyor disallowances' },
              { title: 'Life & Term Cover', desc: 'Section 45 contestability, non-disclosure defenses' },
              { title: 'Travel, Home & Commercial', desc: 'Flight delay, fire/burglary, marine transit terms' },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-surface-container border border-border rounded-md p-3.5 flex flex-col gap-1"
              >
                <span className="font-title text-title-sm text-on-surface">{item.title}</span>
                <span className="font-body text-body-sm text-on-surface-variant">{item.desc}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {['PDF (Searchable & Scanned)', 'DOCX', 'TXT / MD', 'CSV Schedules', 'PNG / JPG / WEBP'].map((fmt) => (
              <span
                key={fmt}
                className="font-mono text-mono-sm px-2.5 py-1 rounded bg-surface-container border border-border text-on-surface-variant"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Three-Step Process + Hybrid RAG Architecture */}
      <section id="how-it-works" className="bg-surface border border-border rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-border pb-6">
          <div className="lg:col-span-6 flex flex-col gap-3">
            <span className="font-mono text-mono-sm text-primary">HYBRID RETRIEVAL PIPELINE</span>
            <h2 className="font-headline text-headline-lg text-on-surface">How NyayaBima works</h2>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Unlike generic chat wrappers, NyayaBima fuses dense semantic vectors (`gemini-embedding-2`) with exact-clause Okapi BM25 scoring via Reciprocal Rank Fusion—grounding every argument strictly in retrieved pages.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('new-claim-analysis')}
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                <span>Start Document Upload</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EditorialImage
              src="/src/assets/images/rag_clause_architecture_1797479255690.jpg"
              alt="Architectural visual of layered warm parchment policy pages interconnected with subtle deep teal and gold indexing threads"
              aspectClass="aspect-[16/9]"
              eyebrow="DENSE VECTOR + BM25 RRF"
              caption="Clause-level indexing with strict page-citation verification"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-primary">STEP 1</span>
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                upload_file
              </span>
            </div>
            <h3 className="font-title text-title-md text-on-surface">Upload Documents</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Provide your Policy Document, Claim Rejection Notice, and optional supporting evidence in a zero-retention session.
            </p>
          </div>

          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-primary">STEP 2</span>
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                hub
              </span>
            </div>
            <h3 className="font-title text-title-md text-on-surface">Hybrid RAG Verification</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Documents are split into clause chunks, embedded, and ranked against rejection queries with verifiable page citations.
            </p>
          </div>

          <div className="bg-surface-container border border-border rounded-md p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-primary">STEP 3</span>
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                edit_document
              </span>
            </div>
            <h3 className="font-title text-title-md text-on-surface">Appeal &amp; Escalation</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Inspect your Green, Amber, or Red verdict, refine your cited appeal letter, and follow GRO to Ombudsman steps.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

