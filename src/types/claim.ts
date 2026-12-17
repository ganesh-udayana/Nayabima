export type AppScreen =
  | 'overview'
  | 'new-claim-analysis'
  | 'processing'
  | 'analysis-results'
  | 'policy-evidence'
  | 'appeal-letter'
  | 'escalation-guide';

export type VerdictType = 'green' | 'amber' | 'red';

export type InsuranceType =
  | 'Auto-Detect'
  | 'Health Insurance'
  | 'Motor / Vehicle Insurance'
  | 'Life / Term Insurance'
  | 'Travel Insurance'
  | 'Home & Property Insurance'
  | 'Commercial / Fire / Marine';

export interface UploadedDocumentInfo {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  pageCountEstimate: number;
  isDemo: boolean;
  base64?: string;
}

export interface RagChunkPreview {
  chunkId: string;
  fileName: string;
  docRole: 'policy' | 'rejection' | 'supporting';
  pageNumber: number;
  sectionHeading: string;
  excerpt: string;
  denseScore: number;
  bm25Score: number;
  rrfScore: number;
}

export interface RagMetadata {
  sessionId: string;
  insuranceType: string;
  documentsIndexed: number;
  pagesParsed: number;
  chunksIndexed: number;
  queriesExecuted: string[];
  topConfidenceScore: number;
  lowConfidence: boolean;
  topRetrievedChunks: RagChunkPreview[];
}

export interface RagQueryAnswer {
  answer: string;
  sufficientEvidence: boolean;
  confidenceScore: number;
  citations: Array<{
    chunkId: string;
    fileName: string;
    pageNumber: number;
    clauseRef: string;
    quote: string;
    score: number;
  }>;
}

export interface ClaimSummary {
  insuranceType: string;
  claimNumber: string;
  policyNumber: string;
  rejectionDate: string;
  rejectionReason: string;
  citedClause: string;
  insurerName: string;
  insurerAddress: string;
  policyFileName: string;
  policyMeta: string;
  rejectionFileName: string;
  rejectionMeta: string;
  supportingFileNames: string[];
  totalPages: number;
  isDemo: boolean;
}

export interface VerdictReason {
  clauseRef?: string;
  text: string;
}

export interface VerdictDetail {
  verdict: VerdictType;
  evidenceAvailabilityLabel: string;
  title: string;
  summary: string;
  reasonsSupportingAppeal: VerdictReason[];
  reasonsSupportingRejection: VerdictReason[];
  missingInformation: string[];
}

export interface RejectionExplanation {
  originalRejectionReason: string;
  simpleEnglishExplanation: string;
  whyInsurerAppliedClause: string;
  whatPolicyActuallyStates: string;
}

export interface PolicyParagraph {
  label?: string;
  text: string;
  highlighted?: boolean;
}

export interface PolicyPageContent {
  pageNumber: number;
  sectionLabel: string;
  heading: string;
  paragraphs: PolicyParagraph[];
}

export interface EvidenceClause {
  id: string;
  clauseNumber: string;
  pageNumber: number;
  relevanceLabel: string;
  polarity: 'appeal' | 'rejection';
  title: string;
  quote: string;
  explanation: string;
}

export interface AppealGroundBullet {
  title: string;
  clauseCitation: string;
  detail: string;
}

export interface CitedClauseSummary {
  clauseNumber: string;
  pageNumber: number;
  title: string;
  summary: string;
}

export interface AppealLetterData {
  toName: string;
  insurerName: string;
  insurerAddress: string;
  date: string;
  claimNumber: string;
  policyNumber: string;
  subject: string;
  salutation: string;
  openingParagraph: string;
  citedClauseBadge: string;
  groundsIntro: string;
  groundsBullets: AppealGroundBullet[];
  requestParagraph: string;
  signOff: string;
  policyholderName: string;
  policyholderContact: string;
  citedClausesSummary: CitedClauseSummary[];
}

export interface ClaimAnalysisReport {
  summary: ClaimSummary;
  verdictDetail: VerdictDetail;
  rejectionExplanation: RejectionExplanation;
  policyPages: PolicyPageContent[];
  evidenceClauses: EvidenceClause[];
  appealLetter: AppealLetterData;
  ragMetadata?: RagMetadata;
}
