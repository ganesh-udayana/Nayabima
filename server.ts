import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  deleteRagSession,
  queryIndexedSession,
  runFullRagAnalysis,
  type InputDocPayload,
} from './server/ragEngine.ts';
import { DEMO_CLAIM_REPORT, DEMO_PRESETS } from './src/data/demoClaimData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets to run Hybrid RAG analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'object',
      properties: {
        insuranceType: { type: 'string' },
        claimNumber: { type: 'string' },
        policyNumber: { type: 'string' },
        rejectionDate: { type: 'string' },
        rejectionReason: { type: 'string' },
        citedClause: { type: 'string' },
        insurerName: { type: 'string' },
        insurerAddress: { type: 'string' },
        totalPages: { type: 'integer' },
      },
      required: [
        'insuranceType',
        'claimNumber',
        'policyNumber',
        'rejectionDate',
        'rejectionReason',
        'citedClause',
        'insurerName',
        'insurerAddress',
        'totalPages',
      ],
    },
    verdictDetail: {
      type: 'object',
      properties: {
        verdict: { type: 'string', enum: ['green', 'amber', 'red'] },
        evidenceAvailabilityLabel: { type: 'string' },
        title: { type: 'string' },
        summary: { type: 'string' },
        reasonsSupportingAppeal: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              clauseRef: { type: 'string' },
              text: { type: 'string' },
            },
            required: ['text'],
          },
        },
        reasonsSupportingRejection: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              clauseRef: { type: 'string' },
              text: { type: 'string' },
            },
            required: ['text'],
          },
        },
        missingInformation: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: [
        'verdict',
        'evidenceAvailabilityLabel',
        'title',
        'summary',
        'reasonsSupportingAppeal',
        'reasonsSupportingRejection',
        'missingInformation',
      ],
    },
    rejectionExplanation: {
      type: 'object',
      properties: {
        originalRejectionReason: { type: 'string' },
        simpleEnglishExplanation: { type: 'string' },
        whyInsurerAppliedClause: { type: 'string' },
        whatPolicyActuallyStates: { type: 'string' },
      },
      required: [
        'originalRejectionReason',
        'simpleEnglishExplanation',
        'whyInsurerAppliedClause',
        'whatPolicyActuallyStates',
      ],
    },
    evidenceClauses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          clauseNumber: { type: 'string' },
          pageNumber: { type: 'integer' },
          relevanceLabel: { type: 'string' },
          polarity: { type: 'string', enum: ['appeal', 'rejection'] },
          title: { type: 'string' },
          quote: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: [
          'id',
          'clauseNumber',
          'pageNumber',
          'relevanceLabel',
          'polarity',
          'title',
          'quote',
          'explanation',
        ],
      },
    },
    appealLetter: {
      type: 'object',
      properties: {
        toName: { type: 'string' },
        insurerName: { type: 'string' },
        insurerAddress: { type: 'string' },
        date: { type: 'string' },
        claimNumber: { type: 'string' },
        policyNumber: { type: 'string' },
        subject: { type: 'string' },
        salutation: { type: 'string' },
        openingParagraph: { type: 'string' },
        citedClauseBadge: { type: 'string' },
        groundsIntro: { type: 'string' },
        groundsBullets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              clauseCitation: { type: 'string' },
              detail: { type: 'string' },
            },
            required: ['title', 'clauseCitation', 'detail'],
          },
        },
        requestParagraph: { type: 'string' },
        signOff: { type: 'string' },
        policyholderName: { type: 'string' },
        policyholderContact: { type: 'string' },
        citedClausesSummary: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              clauseNumber: { type: 'string' },
              pageNumber: { type: 'integer' },
              title: { type: 'string' },
              summary: { type: 'string' },
            },
            required: ['clauseNumber', 'pageNumber', 'title', 'summary'],
          },
        },
      },
      required: [
        'toName',
        'insurerName',
        'insurerAddress',
        'date',
        'claimNumber',
        'policyNumber',
        'subject',
        'salutation',
        'openingParagraph',
        'citedClauseBadge',
        'groundsIntro',
        'groundsBullets',
        'requestParagraph',
        'signOff',
        'policyholderName',
        'policyholderContact',
        'citedClausesSummary',
      ],
    },
  },
  required: [
    'summary',
    'verdictDetail',
    'rejectionExplanation',
    'evidenceClauses',
    'appealLetter',
  ],
};

const APPEAL_LETTER_SCHEMA = REPORT_SCHEMA.properties.appealLetter;

function parseAnalyzePayload(body: Record<string, unknown>): {
  policyDoc: InputDocPayload;
  rejectionDoc: InputDocPayload;
  supportingDocs: InputDocPayload[];
  insuranceType: string;
} {
  const insuranceType = String(body.insuranceType || 'Auto-Detect');

  const rawPolicy = (body.policyDoc as InputDocPayload | undefined) ?? {
    name: String(body.policyFileName || 'Policy_Document.pdf'),
    mimeType: String(body.policyMimeType || 'application/pdf'),
    sizeBytes: Number(body.policySizeBytes || 0),
    base64: String(body.policyPdfBase64 || ''),
    role: 'policy' as const,
  };

  const rawRejection = (body.rejectionDoc as InputDocPayload | undefined) ?? {
    name: String(body.rejectionFileName || 'Rejection_Notice.pdf'),
    mimeType: String(body.rejectionMimeType || 'application/pdf'),
    sizeBytes: Number(body.rejectionSizeBytes || 0),
    base64: String(body.rejectionPdfBase64 || ''),
    role: 'rejection' as const,
  };

  const supportingDocs = Array.isArray(body.supportingDocs)
    ? (body.supportingDocs as InputDocPayload[]).map((d) => ({
        ...d,
        role: 'supporting' as const,
      }))
    : [];

  return {
    policyDoc: { ...rawPolicy, role: 'policy' },
    rejectionDoc: { ...rawRejection, role: 'rejection' },
    supportingDocs,
    insuranceType,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '80mb' }));

  // Streaming Hybrid RAG pipeline endpoint (SSE)
  app.post('/api/analyze-claim-stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const { policyDoc, rejectionDoc, supportingDocs, insuranceType } = parseAnalyzePayload(
        (req.body ?? {}) as Record<string, unknown>
      );

      if (!policyDoc.base64 || !rejectionDoc.base64) {
        sendEvent('error', {
          error: 'Both the Policy Document and Claim Rejection Notice are required.',
        });
        res.end();
        return;
      }

      const ai = getGeminiClient();

      const report = await runFullRagAnalysis(ai, {
        policyDoc,
        rejectionDoc,
        supportingDocs,
        insuranceType,
        reportSchema: REPORT_SCHEMA,
        onProgress: (stage, message) => {
          sendEvent('progress', { stage, message });
        },
      });

      report.summary.policyMeta = `${formatBytes(policyDoc.sizeBytes || 0)} • ${report.summary.totalPages} pages • RAG Indexed`;
      report.summary.rejectionMeta = `${formatBytes(rejectionDoc.sizeBytes || 0)} • Grounding Parsed`;

      sendEvent('result', { report });
      res.end();
    } catch (err: unknown) {
      console.error('Error in /api/analyze-claim-stream:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to run Hybrid RAG analysis on uploaded documents.';
      sendEvent('error', { error: message });
      res.end();
    }
  });

  // Non-streaming Hybrid RAG endpoint
  app.post('/api/analyze-claim', async (req: Request, res: Response) => {
    try {
      const { policyDoc, rejectionDoc, supportingDocs, insuranceType } = parseAnalyzePayload(
        (req.body ?? {}) as Record<string, unknown>
      );

      if (!policyDoc.base64 || !rejectionDoc.base64) {
        res.status(400).json({
          error: 'Both the Policy Document and Claim Rejection Notice are required.',
        });
        return;
      }

      const ai = getGeminiClient();

      const report = await runFullRagAnalysis(ai, {
        policyDoc,
        rejectionDoc,
        supportingDocs,
        insuranceType,
        reportSchema: REPORT_SCHEMA,
      });

      report.summary.policyMeta = `${formatBytes(policyDoc.sizeBytes || 0)} • ${report.summary.totalPages} pages • RAG Indexed`;
      report.summary.rejectionMeta = `${formatBytes(rejectionDoc.sizeBytes || 0)} • Grounding Parsed`;

      res.json({ report });
    } catch (err: unknown) {
      console.error('Error in /api/analyze-claim:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to analyze claim documents.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // Live RAG Q&A against indexed policy + supporting documents
  app.post('/api/query-evidence', async (req: Request, res: Response) => {
    try {
      const { sessionId, question } = req.body ?? {};
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'A question or clause search query is required.' });
        return;
      }

      if (!sessionId || String(sessionId).startsWith('demo-session')) {
        // Grounded search over the selected demo preset clauses when running a walkthrough demo
        const demoReport =
          sessionId === 'demo-session-motor'
            ? DEMO_PRESETS.motor.report
            : sessionId === 'demo-session-life'
              ? DEMO_PRESETS.life.report
              : DEMO_CLAIM_REPORT;

        const q = question.toLowerCase();
        const matches = demoReport.evidenceClauses.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.clauseNumber.toLowerCase().includes(q) ||
            c.quote.toLowerCase().includes(q) ||
            c.explanation.toLowerCase().includes(q) ||
            q
              .split(/\s+/)
              .some(
                (word) =>
                  word.length > 3 &&
                  (c.quote + ' ' + c.explanation + ' ' + c.title).toLowerCase().includes(word)
              )
        );

        if (matches.length === 0) {
          res.json({
            result: {
              sufficientEvidence: false,
              answer: 'Not enough information in the provided documents to answer this.',
              confidenceScore: 0.18,
              citations: [],
            },
          });
          return;
        }

        res.json({
          result: {
            sufficientEvidence: true,
            answer: matches.map((m) => `${m.clauseNumber} (Page ${m.pageNumber}): ${m.explanation}`).join(' '),
            confidenceScore: 0.89,
            citations: matches.map((m) => ({
              chunkId: m.id,
              fileName: demoReport.summary.policyFileName,
              pageNumber: m.pageNumber,
              clauseRef: m.clauseNumber,
              quote: m.quote,
              score: 0.89,
            })),
          },
        });
        return;
      }

      const ai = getGeminiClient();
      const result = await queryIndexedSession(ai, String(sessionId), question.trim());
      res.json({ result });
    } catch (err: unknown) {
      console.error('Error in /api/query-evidence:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to query indexed policy evidence.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/clear-session', (req: Request, res: Response) => {
    const { sessionId } = req.body ?? {};
    if (sessionId && typeof sessionId === 'string') {
      deleteRagSession(sessionId);
    }
    res.json({ cleared: true });
  });

  app.post('/api/regenerate-letter', async (req: Request, res: Response) => {
    try {
      const { report, tone = 'formal', focusNote = '' } = req.body ?? {};
      if (!report || !report.summary || !report.evidenceClauses) {
        res.status(400).json({ error: 'Claim report context is required to regenerate the appeal letter.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Regenerate the formal GRO appeal letter for this ${report.summary.insuranceType || 'Insurance'} claim analysis report.
Requested style/tone: ${tone}
${focusNote ? `Additional user emphasis: ${focusNote}` : ''}

Claim Summary:
${JSON.stringify(report.summary)}

Verdict & Evidence:
${JSON.stringify(report.verdictDetail)}

Verified Policy Clauses:
${JSON.stringify(report.evidenceClauses)}

Generate a fresh, polished, evidence-backed representation letter referencing the exact verified clause numbers and page numbers above. Keep citedClausesSummary aligned with the evidence clauses.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are NyayaBima Appeal Letter Studio. Draft clear, respectful, structured insurance appeal letters grounded exclusively in the provided verified clauses and page numbers.',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: APPEAL_LETTER_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Could not regenerate appeal draft.' });
        return;
      }

      const appealLetter = JSON.parse(raw);
      res.json({ appealLetter });
    } catch (err: unknown) {
      console.error('Error in /api/regenerate-letter:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to regenerate appeal letter.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NyayaBima server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
