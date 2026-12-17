import crypto from 'crypto';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { GoogleGenAI } from '@google/genai';
import type {
  ClaimAnalysisReport,
  PolicyPageContent,
  RagChunkPreview,
  RagMetadata,
  RagQueryAnswer,
} from '../src/types/claim';

export interface InputDocPayload {
  id?: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  base64: string;
  role: 'policy' | 'rejection' | 'supporting';
}

export interface ParsedPage {
  fileName: string;
  docRole: 'policy' | 'rejection' | 'supporting';
  pageNumber: number;
  text: string;
}

export interface IndexedChunk {
  chunkId: string;
  fileName: string;
  docRole: 'policy' | 'rejection' | 'supporting';
  pageNumber: number;
  sectionHeading: string;
  text: string;
  tokens: string[];
  embedding: number[];
}

export interface ScoredChunk {
  chunk: IndexedChunk;
  denseScore: number;
  bm25Score: number;
  rrfScore: number;
}

export interface IndexedRagSession {
  sessionId: string;
  createdAt: number;
  insuranceType: string;
  pages: ParsedPage[];
  chunks: IndexedChunk[];
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const sessionStore = new Map<string, IndexedRagSession>();

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [id, session] of sessionStore.entries()) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessionStore.delete(id);
    }
  }
}

export function saveRagSession(session: IndexedRagSession) {
  pruneExpiredSessions();
  sessionStore.set(session.sessionId, session);
}

export function getRagSession(sessionId: string): IndexedRagSession | undefined {
  pruneExpiredSessions();
  return sessionStore.get(sessionId);
}

export function deleteRagSession(sessionId: string) {
  sessionStore.delete(sessionId);
}

function detectHeading(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines.slice(0, 4)) {
    if (
      /^(section|clause|article|part|chapter|schedule|imt|endorsement|exclusion|\d+\.\d+)/i.test(
        line
      ) &&
      line.length <= 100
    ) {
      return line;
    }
  }
  const first = lines[0] ?? 'Policy Clause';
  return first.length > 72 ? `${first.slice(0, 69)}...` : first;
}

function splitTextIntoLogicalPages(
  text: string,
  fileName: string,
  docRole: 'policy' | 'rejection' | 'supporting'
): ParsedPage[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  // Check if OCR produced explicit [PAGE N] markers
  const pageMarkerRegex = /\[PAGE\s+(\d+)\]/gi;
  if (pageMarkerRegex.test(cleaned)) {
    const parts = cleaned.split(/\[PAGE\s+(\d+)\]/gi);
    const pages: ParsedPage[] = [];
    for (let i = 1; i < parts.length; i += 2) {
      const pageNumber = parseInt(parts[i], 10) || pages.length + 1;
      const body = (parts[i + 1] ?? '').trim();
      if (body) {
        pages.push({ fileName, docRole, pageNumber, text: body });
      }
    }
    if (pages.length > 0) return pages;
  }

  const TARGET_CHARS = 2200;
  const paragraphs = cleaned.split(/\n{2,}/);
  const pages: ParsedPage[] = [];
  let buffer = '';
  let pageNum = 1;

  for (const para of paragraphs) {
    if (buffer.length + para.length > TARGET_CHARS && buffer.length > 0) {
      pages.push({ fileName, docRole, pageNumber: pageNum++, text: buffer.trim() });
      buffer = para;
    } else {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    }
  }
  if (buffer.trim()) {
    pages.push({ fileName, docRole, pageNumber: pageNum, text: buffer.trim() });
  }
  return pages;
}

export async function extractDocumentPages(
  ai: GoogleGenAI,
  doc: InputDocPayload
): Promise<ParsedPage[]> {
  const buffer = Buffer.from(doc.base64, 'base64');
  const lowerName = doc.name.toLowerCase();
  const mime = (doc.mimeType || '').toLowerCase();

  // 1. PDF extraction page-by-page using pdfjs-dist
  if (mime.includes('pdf') || lowerName.endsWith('.pdf')) {
    const pages: ParsedPage[] = [];
    try {
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        verbosity: 0,
      });
      const pdfDoc = await loadingTask.promise;
      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items as Array<{ str?: string; hasEOL?: boolean }>;
        let pageText = '';
        for (const item of items) {
          if (item.str) {
            pageText += item.str;
            pageText += item.hasEOL ? '\n' : ' ';
          }
        }
        const trimmed = pageText.replace(/[ \t]+\n/g, '\n').trim();
        if (trimmed) {
          pages.push({
            fileName: doc.name,
            docRole: doc.role,
            pageNumber: pageNum,
            text: trimmed,
          });
        }
      }
      await pdfDoc.cleanup();
    } catch (pdfErr) {
      console.warn(`pdfjs extraction warning for ${doc.name}:`, pdfErr);
    }

    const totalChars = pages.reduce((sum, p) => sum + p.text.length, 0);
    if (totalChars >= 80) {
      return pages;
    }

    // Scanned PDF fallback via Gemini multimodal extraction
    const ocrInteraction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are an exact document OCR transcriber. Extract all text verbatim, preserving page breaks as [PAGE 1], [PAGE 2], etc., and keeping clause numbers and headings intact.',
      input: [
        { type: 'document', mime_type: 'application/pdf', data: doc.base64 },
        {
          type: 'text',
          text: `Transcribe the text of this insurance document (${doc.name}) verbatim page-by-page using [PAGE N] markers before each page.`,
        },
      ],
      store: false,
    });
    return splitTextIntoLogicalPages(ocrInteraction.output_text ?? '', doc.name, doc.role);
  }

  // 2. DOCX extraction via mammoth
  if (
    mime.includes('wordprocessingml') ||
    mime.includes('msword') ||
    lowerName.endsWith('.docx')
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return splitTextIntoLogicalPages(result.value || '', doc.name, doc.role);
  }

  // 3. Image extraction (scanned rejection notices, receipts, policy photos)
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|webp)$/i.test(lowerName)
  ) {
    const imageMime = mime.startsWith('image/')
      ? mime
      : lowerName.endsWith('.png')
        ? 'image/png'
        : lowerName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';

    const ocrInteraction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are an exact document OCR transcriber. Extract all text, numbers, dates, and policy clauses verbatim from the image.',
      input: [
        { type: 'image', mime_type: imageMime, data: doc.base64 },
        {
          type: 'text',
          text: `Transcribe every visible word, clause, claim number, and amount from ${doc.name}.`,
        },
      ],
      store: false,
    });
    return splitTextIntoLogicalPages(ocrInteraction.output_text ?? '', doc.name, doc.role);
  }

  // 4. Plain text, Markdown, CSV
  const utf8Text = buffer.toString('utf8');
  return splitTextIntoLogicalPages(utf8Text, doc.name, doc.role);
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'are', 'was', 'were',
  'will', 'shall', 'have', 'has', 'had', 'not', 'but', 'any', 'all', 'under',
  'per', 'such', 'into', 'than', 'then', 'its', 'their', 'which', 'where',
]);

export function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+(?:\.[a-z0-9]+)*/g) ?? [];
  return matches.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

export function chunkDocumentPages(
  pages: ParsedPage[],
  maxChunks = 140
): Omit<IndexedChunk, 'embedding'>[] {
  const rawChunks: Omit<IndexedChunk, 'embedding'>[] = [];
  const CHUNK_SIZE = 950;
  const OVERLAP = 160;

  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;

    if (text.length <= CHUNK_SIZE) {
      rawChunks.push({
        chunkId: `${page.docRole}-p${page.pageNumber}-c1-${rawChunks.length}`,
        fileName: page.fileName,
        docRole: page.docRole,
        pageNumber: page.pageNumber,
        sectionHeading: detectHeading(text),
        text,
        tokens: tokenize(text),
      });
      continue;
    }

    let start = 0;
    let idx = 1;
    while (start < text.length) {
      let end = Math.min(text.length, start + CHUNK_SIZE);
      if (end < text.length) {
        const lastBreak = Math.max(
          text.lastIndexOf('\n', end),
          text.lastIndexOf('. ', end)
        );
        if (lastBreak > start + CHUNK_SIZE * 0.5) {
          end = lastBreak + 1;
        }
      }
      const slice = text.slice(start, end).trim();
      if (slice.length > 20) {
        rawChunks.push({
          chunkId: `${page.docRole}-p${page.pageNumber}-c${idx++}-${rawChunks.length}`,
          fileName: page.fileName,
          docRole: page.docRole,
          pageNumber: page.pageNumber,
          sectionHeading: detectHeading(slice),
          text: slice,
          tokens: tokenize(slice),
        });
      }
      if (end >= text.length) break;
      start = Math.max(end - OVERLAP, start + 200);
    }
  }

  if (rawChunks.length <= maxChunks) return rawChunks;

  // Coalesce adjacent chunks if the policy is unusually huge (>140 chunks)
  const stride = Math.ceil(rawChunks.length / maxChunks);
  const merged: Omit<IndexedChunk, 'embedding'>[] = [];
  for (let i = 0; i < rawChunks.length; i += stride) {
    const group = rawChunks.slice(i, i + stride);
    const combinedText = group.map((g) => g.text).join('\n\n');
    merged.push({
      chunkId: group[0].chunkId,
      fileName: group[0].fileName,
      docRole: group[0].docRole,
      pageNumber: group[0].pageNumber,
      sectionHeading: group[0].sectionHeading,
      text: combinedText,
      tokens: tokenize(combinedText),
    });
  }
  return merged;
}

export async function embedTexts(ai: GoogleGenAI, texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const BATCH_SIZE = 24;
  const allVectors: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: batch,
    });
    const embeddings = res.embeddings ?? [];
    for (const emb of embeddings) {
      allVectors.push(emb.values ?? []);
    }
  }
  return allVectors;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function computeBM25Scores(queryTokens: string[], chunks: IndexedChunk[]): number[] {
  const N = chunks.length;
  if (N === 0 || queryTokens.length === 0) return chunks.map(() => 0);

  const avgdl =
    chunks.reduce((sum, c) => sum + c.tokens.length, 0) / Math.max(1, N);
  const k1 = 1.5;
  const b = 0.75;

  const uniqueQueryTokens = Array.from(new Set(queryTokens));
  const docFreq = new Map<string, number>();
  for (const qt of uniqueQueryTokens) {
    let df = 0;
    for (const c of chunks) {
      if (c.tokens.includes(qt)) df++;
    }
    docFreq.set(qt, df);
  }

  return chunks.map((chunk) => {
    const dl = Math.max(1, chunk.tokens.length);
    const tfMap = new Map<string, number>();
    for (const t of chunk.tokens) {
      tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    }

    let score = 0;
    for (const qt of uniqueQueryTokens) {
      const tf = tfMap.get(qt) ?? 0;
      if (tf === 0) continue;
      const df = docFreq.get(qt) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const num = tf * (k1 + 1);
      const den = tf + k1 * (1 - b + b * (dl / avgdl));
      score += idf * (num / den);
    }
    return score;
  });
}

export async function hybridRetrieve(
  ai: GoogleGenAI,
  queries: string[],
  chunks: IndexedChunk[],
  topK = 8
): Promise<ScoredChunk[]> {
  if (chunks.length === 0 || queries.length === 0) return [];

  const queryVectors = await embedTexts(ai, queries);

  const aggregated = new Map<
    string,
    { chunk: IndexedChunk; maxDense: number; maxBm25: number; rrfTotal: number }
  >();

  for (const chunk of chunks) {
    aggregated.set(chunk.chunkId, {
      chunk,
      maxDense: 0,
      maxBm25: 0,
      rrfTotal: 0,
    });
  }

  const RRF_K = 60;

  for (let qi = 0; qi < queries.length; qi++) {
    const qVec = queryVectors[qi] ?? [];
    const qTokens = tokenize(queries[qi]);

    const denseList = chunks.map((c) => ({
      id: c.chunkId,
      score: cosineSimilarity(qVec, c.embedding),
    }));
    const bm25Raw = computeBM25Scores(qTokens, chunks);
    const bm25List = chunks.map((c, idx) => ({
      id: c.chunkId,
      score: bm25Raw[idx],
    }));

    const denseSorted = [...denseList].sort((a, b) => b.score - a.score);
    const bm25Sorted = [...bm25List].sort((a, b) => b.score - a.score);

    const denseRankMap = new Map<string, number>();
    denseSorted.forEach((item, rank) => denseRankMap.set(item.id, rank + 1));

    const bm25RankMap = new Map<string, number>();
    bm25Sorted.forEach((item, rank) => bm25RankMap.set(item.id, rank + 1));

    for (let idx = 0; idx < chunks.length; idx++) {
      const id = chunks[idx].chunkId;
      const entry = aggregated.get(id)!;
      const dScore = denseList[idx].score;
      const bScore = bm25List[idx].score;
      const dRank = denseRankMap.get(id) ?? chunks.length;
      const bRank = bm25RankMap.get(id) ?? chunks.length;

      entry.maxDense = Math.max(entry.maxDense, dScore);
      entry.maxBm25 = Math.max(entry.maxBm25, bScore);
      entry.rrfTotal += 1 / (RRF_K + dRank) + (bScore > 0 ? 1 / (RRF_K + bRank) : 0);
    }
  }

  return Array.from(aggregated.values())
    .sort((a, b) => b.rrfTotal - a.rrfTotal)
    .slice(0, topK)
    .map((item) => ({
      chunk: item.chunk,
      denseScore: Number(item.maxDense.toFixed(4)),
      bm25Score: Number(item.maxBm25.toFixed(2)),
      rrfScore: Number(item.rrfTotal.toFixed(4)),
    }));
}

interface RejectionQueryProfile {
  detectedInsuranceType: string;
  claimNumber: string;
  policyNumber: string;
  rejectionDate: string;
  rejectionReason: string;
  citedClause: string;
  insurerName: string;
  insurerAddress: string;
  retrievalQueries: string[];
}

export async function extractRejectionQueries(
  ai: GoogleGenAI,
  rejectionPages: ParsedPage[],
  supportingPages: ParsedPage[],
  requestedInsuranceType: string
): Promise<RejectionQueryProfile> {
  const rejectionText = rejectionPages
    .map((p) => `[Page ${p.pageNumber} - ${p.fileName}]\n${p.text}`)
    .join('\n\n')
    .slice(0, 24000);

  const supportingPreview = supportingPages
    .map((p) => `[Supporting: ${p.fileName} p.${p.pageNumber}]\n${p.text}`)
    .join('\n\n')
    .slice(0, 8000);

  const schema = {
    type: 'object',
    properties: {
      detectedInsuranceType: { type: 'string' },
      claimNumber: { type: 'string' },
      policyNumber: { type: 'string' },
      rejectionDate: { type: 'string' },
      rejectionReason: { type: 'string' },
      citedClause: { type: 'string' },
      insurerName: { type: 'string' },
      insurerAddress: { type: 'string' },
      retrievalQueries: {
        type: 'array',
        items: { type: 'string' },
      },
    },
    required: [
      'detectedInsuranceType',
      'claimNumber',
      'policyNumber',
      'rejectionDate',
      'rejectionReason',
      'citedClause',
      'insurerName',
      'insurerAddress',
      'retrievalQueries',
    ],
  };

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'You parse insurance claim rejection letters (Health, Motor, Life/Term, Travel, Home/Property, Commercial/Marine) and generate high-recall search queries for Hybrid RAG retrieval against the policy wording.',
    input: `User-selected Insurance Type hint: ${requestedInsuranceType}

Claim Rejection Notice Text:
${rejectionText}

${supportingPreview ? `Supporting Document Excerpts:\n${supportingPreview}` : ''}

Extract the claim metadata and generate 4 to 5 focused search queries (including exact cited clause numbers, exclusions, exceptions, riders, waiting periods, statutory rules, or coverage conditions) to retrieve the most relevant policy clauses from the indexed policy.`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as RejectionQueryProfile;
  if (!parsed.retrievalQueries || parsed.retrievalQueries.length === 0) {
    parsed.retrievalQueries = [
      `${parsed.citedClause || ''} ${parsed.rejectionReason || 'claim exclusion'}`.trim(),
      'exclusions waiting period exceptions coverage conditions',
      'grievance redressal claim settlement terms',
    ];
  }
  return parsed;
}

export function buildPolicyPageViews(
  allPolicyPages: ParsedPage[],
  citedPageNumbers: number[],
  highlightedQuotes: string[]
): PolicyPageContent[] {
  const uniquePages = Array.from(new Set(citedPageNumbers)).sort((a, b) => a - b);
  if (uniquePages.length === 0 && allPolicyPages.length > 0) {
    uniquePages.push(allPolicyPages[0].pageNumber);
  }

  return uniquePages.map((pageNum) => {
    const pageObj = allPolicyPages.find((p) => p.pageNumber === pageNum);
    if (!pageObj) {
      return {
        pageNumber: pageNum,
        sectionLabel: 'INDEXED POLICY PAGE',
        heading: `Page ${pageNum}`,
        paragraphs: [{ text: 'Referenced page from policy document.' }],
      };
    }

    const rawParas = pageObj.text
      .split(/\n{2,}|(?<=\.)\s+(?=[A-Z0-9(])/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12)
      .slice(0, 8);

    const paragraphs = (rawParas.length > 0 ? rawParas : [pageObj.text.slice(0, 1200)]).map(
      (p) => {
        const lowerP = p.toLowerCase();
        const isHighlighted = highlightedQuotes.some((q) => {
          const cleanQ = q.replace(/[“”"'.]/g, '').trim().toLowerCase();
          if (cleanQ.length < 15) return false;
          return (
            lowerP.includes(cleanQ.slice(0, 35)) ||
            cleanQ.includes(lowerP.slice(0, 35))
          );
        });
        return {
          text: p,
          highlighted: isHighlighted,
        };
      }
    );

    return {
      pageNumber: pageObj.pageNumber,
      sectionLabel: `${pageObj.fileName.toUpperCase()} — PAGE ${pageObj.pageNumber}`,
      heading: detectHeading(pageObj.text),
      paragraphs,
    };
  });
}

export async function runFullRagAnalysis(
  ai: GoogleGenAI,
  params: {
    policyDoc: InputDocPayload;
    rejectionDoc: InputDocPayload;
    supportingDocs: InputDocPayload[];
    insuranceType: string;
    reportSchema: Record<string, unknown>;
    onProgress?: (stage: number, message: string) => void;
  }
): Promise<ClaimAnalysisReport> {
  const { policyDoc, rejectionDoc, supportingDocs, insuranceType, reportSchema, onProgress } = params;

  onProgress?.(1, `Reading ${policyDoc.name} and ${supportingDocs.length + 1} claim document(s)...`);
  const [policyPages, rejectionPages, ...supportingPageArrays] = await Promise.all([
    extractDocumentPages(ai, policyDoc),
    extractDocumentPages(ai, rejectionDoc),
    ...supportingDocs.map((d) => extractDocumentPages(ai, d)),
  ]);
  const supportingPages = supportingPageArrays.flat();

  if (policyPages.length === 0) {
    throw new Error(`No readable text could be extracted from ${policyDoc.name}.`);
  }
  if (rejectionPages.length === 0) {
    throw new Error(`No readable text could be extracted from ${rejectionDoc.name}.`);
  }

  onProgress?.(2, 'Extracting rejection grounds, cited clauses, and insurance domain...');
  const rejectionProfile = await extractRejectionQueries(
    ai,
    rejectionPages,
    supportingPages,
    insuranceType
  );

  onProgress?.(3, `Splitting ${policyPages.length + supportingPages.length} pages into clause chunks...`);
  const rawChunks = chunkDocumentPages([...policyPages, ...supportingPages]);

  onProgress?.(4, `Generating vector embeddings (gemini-embedding-2) for ${rawChunks.length} chunks...`);
  const vectors = await embedTexts(
    ai,
    rawChunks.map((c) => `${c.sectionHeading}\n${c.text}`)
  );

  const indexedChunks: IndexedChunk[] = rawChunks.map((chunk, i) => ({
    ...chunk,
    embedding: vectors[i] ?? [],
  }));

  onProgress?.(5, 'Running Hybrid Dense + BM25 retrieval with Reciprocal Rank Fusion...');
  const topScored = await hybridRetrieve(
    ai,
    rejectionProfile.retrievalQueries,
    indexedChunks,
    10
  );

  const topDenseScore = topScored[0]?.denseScore ?? 0;
  const topBm25Score = topScored[0]?.bm25Score ?? 0;
  const lowConfidence = topDenseScore < 0.32 && topBm25Score < 1.2;

  onProgress?.(6, 'Verifying clause citations and grounding evidence polarity...');
  const retrievedContext = topScored
    .map(
      (s, i) =>
        `[CHUNK #${i + 1} | ID: ${s.chunk.chunkId} | File: ${s.chunk.fileName} (${s.chunk.docRole}) | Page: ${s.chunk.pageNumber} | Dense: ${s.denseScore} | BM25: ${s.bm25Score} | Heading: ${s.chunk.sectionHeading}]\n${s.chunk.text}`
    )
    .join('\n\n---\n\n');

  const rejectionContext = rejectionPages
    .map((p) => `[Rejection Page ${p.pageNumber}]\n${p.text}`)
    .join('\n\n')
    .slice(0, 12000);

  const synthesisPrompt = `Synthesize an evidence-backed Insurance Claim Intelligence Report using ONLY the retrieved Hybrid RAG chunks and rejection document below.

Insurance Type: ${rejectionProfile.detectedInsuranceType || insuranceType}
Extracted Rejection Profile:
${JSON.stringify(rejectionProfile, null, 2)}

Rejection Notice Full Text:
${rejectionContext}

Top Retrieved Policy & Supporting Chunks (Hybrid Dense + BM25):
${retrievedContext}

Strict Grounding Rules:
1. Only cite clause numbers and page numbers that literally appear in the retrieved chunks above.
2. Distinguish evidence supporting an appeal vs. supporting the rejection, plus any missing supporting records.
3. Determine verdict: "green" (policy clearly contradicts rejection), "amber" (arguable or conditional on missing supporting evidence), or "red" (exclusion clearly applies).
4. Tailor the plain-English explanation and GRO appeal letter specifically to ${rejectionProfile.detectedInsuranceType || insuranceType}.
5. In evidenceClauses, include 3 to 6 clauses with exact pageNumber and verbatim quote from the retrieved chunks.
6. Keep summary.totalPages = ${policyPages.length}.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'You are NyayaBima, an evidence-first Indian insurance claim intelligence engine covering Health, Motor, Life/Term, Travel, Home, and Commercial insurance. Never fabricate page numbers or clause citations outside the provided RAG context.',
    input: synthesisPrompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: reportSchema,
    },
  });

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('The RAG synthesis model returned an empty report.');
  }

  onProgress?.(7, 'Finalizing appeal assessment and saving session index...');
  const report = JSON.parse(rawJson) as ClaimAnalysisReport;

  const sessionId = crypto.randomUUID();
  saveRagSession({
    sessionId,
    createdAt: Date.now(),
    insuranceType: rejectionProfile.detectedInsuranceType || insuranceType,
    pages: [...policyPages, ...rejectionPages, ...supportingPages],
    chunks: indexedChunks,
  });

  const citedPageNums = [
    ...(report.evidenceClauses?.map((e) => e.pageNumber) ?? []),
    ...topScored.slice(0, 4).map((s) => s.chunk.pageNumber),
  ];
  const highlightedQuotes = report.evidenceClauses?.map((e) => e.quote) ?? [];

  report.policyPages = buildPolicyPageViews(policyPages, citedPageNums, highlightedQuotes);
  report.summary.insuranceType = rejectionProfile.detectedInsuranceType || insuranceType;
  report.summary.totalPages = policyPages.length;
  report.summary.policyFileName = policyDoc.name;
  report.summary.rejectionFileName = rejectionDoc.name;
  report.summary.supportingFileNames = supportingDocs.map((d) => d.name);
  report.summary.isDemo = false;

  const topRetrievedChunks: RagChunkPreview[] = topScored.slice(0, 5).map((s) => ({
    chunkId: s.chunk.chunkId,
    fileName: s.chunk.fileName,
    docRole: s.chunk.docRole,
    pageNumber: s.chunk.pageNumber,
    sectionHeading: s.chunk.sectionHeading,
    excerpt: s.chunk.text.slice(0, 260) + (s.chunk.text.length > 260 ? '...' : ''),
    denseScore: s.denseScore,
    bm25Score: s.bm25Score,
    rrfScore: s.rrfScore,
  }));

  const ragMetadata: RagMetadata = {
    sessionId,
    insuranceType: report.summary.insuranceType,
    documentsIndexed: 2 + supportingDocs.length,
    pagesParsed: policyPages.length + rejectionPages.length + supportingPages.length,
    chunksIndexed: indexedChunks.length,
    queriesExecuted: rejectionProfile.retrievalQueries,
    topConfidenceScore: Number(topDenseScore.toFixed(2)),
    lowConfidence,
    topRetrievedChunks,
  };

  report.ragMetadata = ragMetadata;
  return report;
}

export async function queryIndexedSession(
  ai: GoogleGenAI,
  sessionId: string,
  question: string
): Promise<RagQueryAnswer> {
  const session = getRagSession(sessionId);
  if (!session) {
    throw new Error('Active RAG session expired or not found. Re-upload documents to query live.');
  }

  const scored = await hybridRetrieve(ai, [question], session.chunks, 5);
  const topDense = scored[0]?.denseScore ?? 0;
  const topBm25 = scored[0]?.bm25Score ?? 0;

  if (scored.length === 0 || (topDense < 0.30 && topBm25 < 1.0)) {
    return {
      answer: 'Not enough information in the provided documents to answer this.',
      sufficientEvidence: false,
      confidenceScore: topDense,
      citations: [],
    };
  }

  const contextText = scored
    .map(
      (s, i) =>
        `[CHUNK #${i + 1} | ID: ${s.chunk.chunkId} | File: ${s.chunk.fileName} | Page: ${s.chunk.pageNumber} | Score: ${s.denseScore}]\n${s.chunk.text}`
    )
    .join('\n\n---\n\n');

  const querySchema = {
    type: 'object',
    properties: {
      sufficientEvidence: { type: 'boolean' },
      answer: { type: 'string' },
      citations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            chunkId: { type: 'string' },
            fileName: { type: 'string' },
            pageNumber: { type: 'integer' },
            clauseRef: { type: 'string' },
            quote: { type: 'string' },
          },
          required: ['chunkId', 'fileName', 'pageNumber', 'clauseRef', 'quote'],
        },
      },
    },
    required: ['sufficientEvidence', 'answer', 'citations'],
  };

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'Answer strictly from the retrieved insurance document chunks. If the chunks do not contain enough evidence to answer reliably, set sufficientEvidence=false and answer="Not enough information in the provided documents to answer this." Never invent clause numbers or page numbers.',
    input: `Insurance Domain: ${session.insuranceType}
User Question: ${question}

Retrieved Chunks:
${contextText}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: querySchema,
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
    sufficientEvidence: boolean;
    answer: string;
    citations: Array<{
      chunkId: string;
      fileName: string;
      pageNumber: number;
      clauseRef: string;
      quote: string;
    }>;
  };

  return {
    sufficientEvidence: Boolean(parsed.sufficientEvidence),
    answer:
      parsed.answer || 'Not enough information in the provided documents to answer this.',
    confidenceScore: topDense,
    citations: (parsed.citations ?? []).map((c) => {
      const match = scored.find((s) => s.chunk.chunkId === c.chunkId);
      return {
        ...c,
        score: match?.denseScore ?? topDense,
      };
    }),
  };
}
