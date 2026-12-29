import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  addBlueNotebookEntry,
  appendAstraConversationMessages,
  createAstraConversation,
  deleteAstraConversation,
  deleteBlueNotebookEntry,
  getAstraConversation,
  listAstraConversationsPage,
  readAstraState,
  recordBlackNotebookReassessment,
  recordSpacedRetention,
  updateAstraConversation,
  upsertBlackNotebookEntry,
} from './server/astraStore';
import { buildAstraRoleAndTeachingPrompt } from './server/astraKnowledge';
import {
  ASTRA_MAX_RETRIES_429,
  ASTRA_MODE_CONFIG,
  ASTRA_RETRY_DELAY_429_MS,
  isRateLimitError,
} from './server/aiConfig';
import {
  buildCompactProgressSummary,
  generateLocalAstraFallback,
  type CompactProgressSummary,
} from './server/astraFallback';
import {
  VERIFIED_CHINESE_CHAR_LIST,
  getVerifiedStrokeData,
} from './src/data/verifiedChineseStrokes';
import type {
  AstraAttachmentMeta,
  AstraChatMessage,
  AstraDepthMode,
  AstraMentorReply,
  AstraResearchResource,
  AstraResponseStrengthLabel,
  AstraStudentEvidenceSnapshot,
  AstraTeachingMethod,
} from './src/types/astraMentor';
import {
  MAX_FILE_SIZE_BYTES,
  TOTAL_STORAGE_QUOTA_BYTES,
  classifyFileCategory,
  computeStorageQuotaStatus,
  deleteUploadedBinary,
  extractStudyDocumentContent,
  listAdaptiveCourses,
  listMasteryRecords,
  listStudyDocuments,
  listXpAuditEntries,
  normalizePathwayId,
  retrieveRelevantPassages,
  saveAdaptiveCourses,
  saveMasteryRecords,
  saveStudyDocuments,
  saveXpAuditEntries,
  writeUploadedBinary,
} from './server/studyStore';
import type {
  AdaptiveCourse,
  AdaptiveQuestion,
  AdaptiveRemediationResponse,
  AdaptiveUnit,
  RemediationMethod,
  StudyDocumentRecord,
  UnitMasteryRecord,
  XpAuditEntry,
} from './src/types/adaptiveLearning';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedTtsAi: GoogleGenAI | null = null;
function getTtsGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

function sanitizeServerErrorMessage(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{15,}/g, '[redacted-key]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/sk-[A-Za-z0-9_-]{12,}/g, '[redacted-key]')
    .replace(/\/app\/applet[^\s)'"]*/g, '[server-path]')
    .trim();
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`);
      err.name = 'TimeoutError';
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  if (
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('permission_denied') ||
    msg.includes('not_found') ||
    msg.includes('invalid_argument') ||
    msg.includes('400') ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('404')
  ) {
    return false;
  }
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

async function callGeminiWithRetry<T>(
  operation: () => Promise<T>,
  opts: { timeoutMs?: number; maxRetries?: number; label?: string } = {}
): Promise<T> {
  const timeoutMs = opts.timeoutMs ?? 180_000;
  const maxRetries = Math.max(0, Math.min(1, opts.maxRetries ?? 1));
  const label = opts.label ?? 'AI tutor request';

  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await withTimeout(operation(), timeoutMs, label);
    } catch (err) {
      lastErr = err;
      const isTimeout = err instanceof Error && err.name === 'TimeoutError';
      if (isTimeout || attempt >= maxRetries || !isTransientGeminiError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';
  const message = sanitizeServerErrorMessage(rawMessage);
  const lower = message.toLowerCase();

  if (err instanceof Error && err.name === 'TimeoutError' || lower.includes('timed out') || lower.includes('etimedout')) {
    return {
      status: 504,
      message: 'The AI tutor reached its maximum wait limit before completing the answer. Your selected mode was preserved — please tap Retry to try again.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || /\b401\b/.test(lower)) {
    return {
      status: 401,
      message: 'Server AI API key is invalid or missing. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || /\b403\b/.test(lower)) {
    return {
      status: 403,
      message: 'Server AI credentials were denied access. Verify GEMINI_API_KEY permissions in Settings > Secrets.',
    };
  }
  if (
    lower.includes('not_found') ||
    lower.includes('model is not found') ||
    lower.includes('is not supported for generatecontent') ||
    /\b404\b/.test(lower)
  ) {
    return {
      status: 404,
      message: 'The configured AI model or endpoint is currently unavailable. Please verify the model configuration.',
    };
  }
  if (lower.includes('resource_exhausted') || /\b429\b/.test(lower) || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The live AI model is temporarily busy. Automatic local coaching fallback is ready.',
    };
  }
  if (lower.includes('unavailable') || /\b503\b/.test(lower) || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI tutor model is experiencing temporary high demand. Please retry in a few seconds.',
    };
  }
  if (/\b502\b/.test(lower) || lower.includes('bad gateway') || lower.includes('fetch failed')) {
    return {
      status: 502,
      message: 'Could not reach the upstream AI service right now. Please retry in a few seconds.',
    };
  }
  return {
    status: 500,
    message: 'The AI service encountered an unexpected error. Please try again in a moment.',
  };
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

const astraUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per chat attachment
    files: 4,
  },
});

const REMEDIATION_METHOD_ORDER: RemediationMethod[] = [
  'analogy',
  'story',
  'diagram',
  'worked_example',
  'step_breakdown',
];

const REMEDIATION_METHOD_LABELS: Record<RemediationMethod, string> = {
  analogy: 'Everyday Analogy',
  story: 'Real-World Mini Story',
  diagram: 'Visual Concept Diagram',
  worked_example: 'Guided Worked Example',
  step_breakdown: 'Atomic Step-by-Step Breakdown',
};

function sanitizeQuestion(
  raw: Record<string, unknown>,
  fallbackId: string,
  fallbackCitation: string
): AdaptiveQuestion {
  const validFormats = ['multiple_choice', 'true_false', 'fill_in_blank', 'matching', 'short_answer'] as const;
  const rawFormat = String(raw.format || 'multiple_choice');
  const format = (validFormats as readonly string[]).includes(rawFormat)
    ? (rawFormat as AdaptiveQuestion['format'])
    : 'multiple_choice';

  const validDiff = ['foundation', 'standard', 'exam_trap'] as const;
  const rawDiff = String(raw.difficulty || 'standard');
  const difficulty = (validDiff as readonly string[]).includes(rawDiff)
    ? (rawDiff as AdaptiveQuestion['difficulty'])
    : 'standard';

  const rawHints = Array.isArray(raw.hints) ? raw.hints.map((h) => String(h || '').trim()).filter(Boolean) : [];
  const hints: string[] = [
    rawHints[0] || 'Re-read the key terms in the left-hand source excerpt and identify what the question is asking.',
    rawHints[1] || 'Eliminate choices that contradict the source definition or introduce unsupported claims.',
    rawHints[2] || 'Focus directly on the exact rule or evidence highlighted in the worked example.',
  ];

  const options = Array.isArray(raw.options)
    ? raw.options.map((o) => String(o ?? '').trim()).filter(Boolean)
    : format === 'true_false'
    ? ['True', 'False']
    : undefined;

  let correctIndex = typeof raw.correctIndex === 'number' ? raw.correctIndex : 0;
  if (options && (correctIndex < 0 || correctIndex >= options.length)) {
    correctIndex = 0;
  }

  const eliminatableIndices =
    options && options.length >= 3
      ? options
          .map((_, idx) => idx)
          .filter((idx) => idx !== correctIndex)
          .slice(0, Math.max(1, options.length - 2))
      : [];

  const leftRaw = (raw.leftPaneContext && typeof raw.leftPaneContext === 'object'
    ? raw.leftPaneContext
    : {}) as Record<string, unknown>;
  const validKinds = ['passage', 'math_problem', 'table', 'diagram', 'source_excerpt'] as const;
  const rawKind = String(leftRaw.kind || 'source_excerpt');
  const kind = (validKinds as readonly string[]).includes(rawKind)
    ? (rawKind as AdaptiveQuestion['leftPaneContext']['kind'])
    : 'source_excerpt';

  const matchingPairs = Array.isArray(raw.matchingPairs)
    ? raw.matchingPairs
        .filter((p): p is { left: string; right: string } => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          left: String((p as Record<string, unknown>).left ?? '').trim(),
          right: String((p as Record<string, unknown>).right ?? '').trim(),
        }))
        .filter((p) => p.left && p.right)
    : undefined;

  const acceptedAnswers = Array.isArray(raw.acceptedAnswers)
    ? raw.acceptedAnswers.map((a) => String(a ?? '').trim()).filter(Boolean)
    : undefined;

  const shortAnswerKeywords = Array.isArray(raw.shortAnswerKeywords)
    ? raw.shortAnswerKeywords.map((k) => String(k ?? '').trim()).filter(Boolean)
    : undefined;

  return {
    id: String(raw.id || fallbackId),
    format,
    difficulty,
    conceptTag: String(raw.conceptTag || 'Core Concept'),
    leftPaneContext: {
      kind,
      title: String(leftRaw.title || 'Source Context'),
      body: String(leftRaw.body || 'Examine the referenced study passage carefully before responding.'),
      sourceCitation: String(leftRaw.sourceCitation || raw.sourceCitation || fallbackCitation),
      workedExamplePreview: leftRaw.workedExamplePreview ? String(leftRaw.workedExamplePreview) : undefined,
    },
    prompt: String(raw.prompt || 'Apply the concept from the source material.'),
    options,
    correctIndex: options ? correctIndex : undefined,
    eliminatableIndices,
    correctText: raw.correctText ? String(raw.correctText) : acceptedAnswers?.[0],
    acceptedAnswers,
    matchingPairs,
    shortAnswerKeywords,
    hints,
    workedSolution: String(raw.workedSolution || raw.explanationCorrect || 'Verify against the cited source passage.'),
    explanationCorrect: String(raw.explanationCorrect || 'Correct — this aligns directly with the cited source rule.'),
    explanationIncorrect: String(
      raw.explanationIncorrect || 'Review the source excerpt on the left and check the exact condition being tested.'
    ),
    commonMisconception: String(
      raw.commonMisconception || 'Confusing surface wording with the underlying rule from the source material.'
    ),
    sourceCitation: String(raw.sourceCitation || fallbackCitation),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // STAGE 5.4.2 — Server-Side Gemini AI Microlearning Generator for Business Academy (PDF & Text Uploads)
  app.post('/api/business/generate-lesson', async (req, res) => {
    try {
      const { title, pathwayId, pathwayTitle, textContent, pdfBase64, fileName } = req.body as {
        title?: string;
        pathwayId?: string;
        pathwayTitle?: string;
        textContent?: string;
        pdfBase64?: string;
        fileName?: string;
      };

      const cleanText = typeof textContent === 'string' ? textContent.trim() : '';
      const cleanPdf = typeof pdfBase64 === 'string' ? pdfBase64.trim() : '';

      if (!cleanText && !cleanPdf) {
        res.status(400).json({
          error: 'Please upload a PDF/text file or paste business study text to generate lessons.',
        });
        return;
      }

      if (cleanPdf.length > 14 * 1024 * 1024) {
        res.status(413).json({
          error: 'Uploaded PDF exceeds the 10 MB limit. Please upload a smaller PDF or paste excerpts.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please check GEMINI_API_KEY in Settings > Secrets to generate AI lessons from PDFs or text.',
        });
        return;
      }

      const targetPathway = pathwayTitle?.trim() || 'Business Foundations';
      const sourceLabel = title?.trim() || fileName?.trim() || 'Uploaded Business Material';

      const promptParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (cleanPdf) {
        promptParts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: cleanPdf,
          },
        });
      }

      promptParts.push({
        text: [
          `Create an interactive Business Academy microlearning module grounded strictly in the provided ${
            cleanPdf ? 'PDF document' : 'business study text'
          }.`,
          `Source Title: "${sourceLabel}"`,
          `Target Business Pathway: "${targetPathway}" (${pathwayId || 'foundations'})`,
          'Requirements:',
          '- Stay strictly focused on business, entrepreneurship, finance, technology business, or career literacy — NEVER include unrelated SAT/ACT/IELTS/TOEFL/entrance-exam content.',
          '- Produce 2 clear, beginner-friendly-to-practical micro-lessons with concrete real-world examples and 1 multiple-choice interactive exercise per lesson (exactly 4 options, correctIndex 0..3).',
          '- Produce 4 crisp study flashcards.',
          '- Produce 4 multiple-choice quiz questions (exactly 4 options, correctIndex 0..3) with clear explanations and concept tags for weakness diagnosis.',
          cleanText ? `\n--- SOURCE TEXT ---\n${cleanText.slice(0, 24000)}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: promptParts },
        config: {
          systemInstruction:
            'You are a rigorous, beginner-friendly Business Academy instructor. Transform uploaded business readings, case studies, or lecture notes into accurate, structured interactive microlearning lessons, practical examples, flashcards, and scored quizzes. Never invent false facts outside the material or mix in unrelated standardized-test prep.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              lessons: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    level: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    conceptTag: { type: Type.STRING },
                    coreIdea: { type: Type.STRING },
                    explanation: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    practicalExample: {
                      type: Type.OBJECT,
                      properties: {
                        scenario: { type: Type.STRING },
                        breakdown: { type: Type.STRING },
                        takeaway: { type: Type.STRING },
                      },
                      required: ['scenario', 'breakdown', 'takeaway'],
                    },
                    interactiveExercise: {
                      type: Type.OBJECT,
                      properties: {
                        prompt: { type: Type.STRING },
                        hint: { type: Type.STRING },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        correctIndex: { type: Type.INTEGER },
                        feedbackCorrect: { type: Type.STRING },
                        feedbackIncorrect: { type: Type.STRING },
                      },
                      required: [
                        'prompt',
                        'hint',
                        'options',
                        'correctIndex',
                        'feedbackCorrect',
                        'feedbackIncorrect',
                      ],
                    },
                  },
                  required: [
                    'title',
                    'level',
                    'estimatedMinutes',
                    'conceptTag',
                    'coreIdea',
                    'explanation',
                    'practicalExample',
                    'interactiveExercise',
                  ],
                },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    conceptTag: { type: Type.STRING },
                  },
                  required: ['front', 'back', 'conceptTag'],
                },
              },
              quizQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    conceptTag: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['prompt', 'options', 'correctIndex', 'conceptTag', 'explanation'],
                },
              },
            },
            required: ['title', 'summary', 'lessons', 'flashcards', 'quizQuestions'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'The AI model returned an empty response. Please try again with clearer text or PDF content.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ module: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  /* ==========================================================================
   * STAGE 5.4.3 — UNIVERSAL STUDY MATERIAL UPLOAD, RAG & ADAPTIVE AI APIS
   * ======================================================================== */

  // 1. Storage quota & supported formats transparency
  app.get('/api/study/storage', async (_req, res) => {
    try {
      const storage = await computeStorageQuotaStatus();
      res.json({ storage });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to inspect study storage.' });
    }
  });

  // 2. List & search stored study documents
  app.get('/api/study/documents', async (req, res) => {
    try {
      const pathwayId = typeof req.query.pathwayId === 'string' ? req.query.pathwayId.trim() : '';
      const collection = typeof req.query.collection === 'string' ? req.query.collection.trim().toLowerCase() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let docs = await listStudyDocuments();
      if (pathwayId && pathwayId !== 'all') {
        docs = docs.filter((d) => d.pathwayId === pathwayId);
      }
      if (collection && collection !== 'all') {
        docs = docs.filter((d) => d.collectionName.toLowerCase() === collection);
      }
      if (q) {
        docs = docs.filter((d) => {
          const inMeta =
            d.originalName.toLowerCase().includes(q) ||
            d.subjectLabel.toLowerCase().includes(q) ||
            d.collectionName.toLowerCase().includes(q) ||
            d.extractedHeadings.some((h) => h.toLowerCase().includes(q));
          if (inMeta) return true;
          return d.chunks.some((c) => c.text.toLowerCase().includes(q) || c.heading.toLowerCase().includes(q));
        });
      }

      const storage = await computeStorageQuotaStatus();
      res.json({ documents: docs, storage });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load study documents.' });
    }
  });

  // 3. Upload & extract study document (multipart file OR pasted notes fallback)
  app.post('/api/study/documents/upload', (req, res) => {
    uploadMiddleware.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            error: `File exceeds the ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB per-file limit.`,
          });
          return;
        }
        res.status(400).json({ error: uploadErr.message || 'File upload failed.' });
        return;
      }

      try {
        const file = req.file;
        const body = req.body as Record<string, string | undefined>;
        const pastedText = typeof body.textContent === 'string' ? body.textContent.trim() : '';

        if (!file && !pastedText) {
          res.status(400).json({ error: 'Please select a study file to upload or provide study text.' });
          return;
        }

        const originalName = file
          ? path.basename(file.originalname || 'study_material.txt').slice(0, 140)
          : `${(body.title || 'study_notes').replace(/[^a-zA-Z0-9._ -]/g, '').trim() || 'study_notes'}.md`;

        const buffer = file ? file.buffer : Buffer.from(pastedText, 'utf-8');
        const mimeType = file ? file.mimetype || 'application/octet-stream' : 'text/markdown';
        const category = classifyFileCategory(originalName, mimeType);

        if (!category) {
          res.status(415).json({
            error:
              'Unsupported file type. Supported formats: PDF, TXT/MD, DOCX, PPTX, PNG/JPG/WEBP (OCR), CSV/TSV, MP3/WAV/M4A (audio), and MP4/MOV/WEBM (video).',
          });
          return;
        }

        if (buffer.length > MAX_FILE_SIZE_BYTES) {
          res.status(413).json({
            error: `File exceeds the ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB per-file limit.`,
          });
          return;
        }

        const existingDocs = await listStudyDocuments();
        const currentUsed = existingDocs.reduce((sum, d) => sum + (Number(d.sizeBytes) || 0), 0);
        if (currentUsed + buffer.length > TOTAL_STORAGE_QUOTA_BYTES) {
          res.status(507).json({
            error: `Storage quota (${Math.round(
              TOTAL_STORAGE_QUOTA_BYTES / (1024 * 1024)
            )} MB) would be exceeded. Delete older documents or back up your vault before uploading.`,
          });
          return;
        }

        const storedFileName = await writeUploadedBinary(buffer, originalName);
        const ai = createGeminiClient();
        const now = new Date().toISOString();

        try {
          const extracted = await extractStudyDocumentContent({
            buffer,
            originalName,
            mimeType,
            category,
            ai,
          });

          const docRecord: StudyDocumentRecord = {
            id: `doc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
            originalName,
            storedFileName,
            mimeType,
            fileCategory: category,
            sizeBytes: buffer.length,
            pathwayId: normalizePathwayId(body.pathwayId),
            subjectLabel: (body.subjectLabel || 'General Study').trim().slice(0, 80),
            collectionName: (body.collectionName || 'Core Course Materials').trim().slice(0, 80),
            status: 'ready',
            processingNotes: extracted.processingNotes,
            extractedWordCount: extracted.wordCount,
            pageOrSectionCount: extracted.pageOrSectionCount,
            extractedHeadings: extracted.headings,
            chunks: extracted.chunks,
            parsedTables: extracted.parsedTables,
            createdAt: now,
            updatedAt: now,
          };

          const updatedDocs = [docRecord, ...existingDocs];
          await saveStudyDocuments(updatedDocs);
          const storage = await computeStorageQuotaStatus();
          res.status(201).json({ document: docRecord, storage });
        } catch (extractErr) {
          await deleteUploadedBinary(storedFileName);
          const message = extractErr instanceof Error ? extractErr.message : 'Failed to extract study content.';
          res.status(422).json({ error: message });
        }
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Upload processing failed.' });
      }
    });
  });

  // 4. Replace an existing study document in place
  app.put('/api/study/documents/:id/replace', (req, res) => {
    uploadMiddleware.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            error: `Replacement file exceeds the ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
          });
          return;
        }
        res.status(400).json({ error: uploadErr.message || 'Replacement upload failed.' });
        return;
      }

      try {
        const docId = req.params.id;
        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'Please select a replacement file.' });
          return;
        }

        const existingDocs = await listStudyDocuments();
        const targetIndex = existingDocs.findIndex((d) => d.id === docId);
        if (targetIndex === -1) {
          res.status(404).json({ error: 'Study document not found.' });
          return;
        }

        const existing = existingDocs[targetIndex];
        const originalName = path.basename(file.originalname || existing.originalName).slice(0, 140);
        const category = classifyFileCategory(originalName, file.mimetype);
        if (!category) {
          res.status(415).json({ error: 'Unsupported replacement file format.' });
          return;
        }

        const usedWithoutOld = existingDocs.reduce(
          (sum, d) => sum + (d.id === docId ? 0 : Number(d.sizeBytes) || 0),
          0
        );
        if (usedWithoutOld + file.buffer.length > TOTAL_STORAGE_QUOTA_BYTES) {
          res.status(507).json({ error: 'Storage quota would be exceeded by this replacement file.' });
          return;
        }

        const newStoredFileName = await writeUploadedBinary(file.buffer, originalName);
        const ai = createGeminiClient();

        try {
          const extracted = await extractStudyDocumentContent({
            buffer: file.buffer,
            originalName,
            mimeType: file.mimetype,
            category,
            ai,
          });

          const updatedDoc: StudyDocumentRecord = {
            ...existing,
            originalName,
            storedFileName: newStoredFileName,
            mimeType: file.mimetype,
            fileCategory: category,
            sizeBytes: file.buffer.length,
            status: 'ready',
            errorMessage: undefined,
            processingNotes: extracted.processingNotes,
            extractedWordCount: extracted.wordCount,
            pageOrSectionCount: extracted.pageOrSectionCount,
            extractedHeadings: extracted.headings,
            chunks: extracted.chunks,
            parsedTables: extracted.parsedTables,
            updatedAt: new Date().toISOString(),
          };

          existingDocs[targetIndex] = updatedDoc;
          await saveStudyDocuments(existingDocs);
          await deleteUploadedBinary(existing.storedFileName);
          const storage = await computeStorageQuotaStatus();
          res.json({ document: updatedDoc, storage });
        } catch (extractErr) {
          await deleteUploadedBinary(newStoredFileName);
          res.status(422).json({
            error: extractErr instanceof Error ? extractErr.message : 'Failed to extract replacement document.',
          });
        }
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to replace document.' });
      }
    });
  });

  // 5. Delete study document
  app.delete('/api/study/documents/:id', async (req, res) => {
    try {
      const docId = req.params.id;
      const docs = await listStudyDocuments();
      const target = docs.find((d) => d.id === docId);
      if (!target) {
        res.status(404).json({ error: 'Study document not found.' });
        return;
      }

      const remaining = docs.filter((d) => d.id !== docId);
      await saveStudyDocuments(remaining);
      await deleteUploadedBinary(target.storedFileName);
      const storage = await computeStorageQuotaStatus();
      res.json({ deletedId: docId, storage });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete document.' });
    }
  });

  // 6. Retrieve grounded passages from a document (or all) via RAG search
  app.get('/api/study/documents/:id/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const docs = await listStudyDocuments();
      const filtered = req.params.id === 'all' ? docs : docs.filter((d) => d.id === req.params.id);
      const hits = retrieveRelevantPassages(filtered, q, 8);
      res.json({ hits });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Passage search failed.' });
    }
  });

  // 7. List & delete generated adaptive courses
  app.get('/api/study/courses', async (req, res) => {
    try {
      const pathwayId = typeof req.query.pathwayId === 'string' ? req.query.pathwayId.trim() : '';
      let courses = await listAdaptiveCourses();
      if (pathwayId && pathwayId !== 'all') {
        courses = courses.filter((c) => c.pathwayId === pathwayId);
      }
      res.json({ courses });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load courses.' });
    }
  });

  app.delete('/api/study/courses/:id', async (req, res) => {
    try {
      const courses = await listAdaptiveCourses();
      const remaining = courses.filter((c) => c.id !== req.params.id);
      await saveAdaptiveCourses(remaining);
      res.json({ deletedId: req.params.id });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete course.' });
    }
  });

  // 8. Grounded Document-to-Course Generation (RAG Skill Tree)
  app.post('/api/study/courses/generate', async (req, res) => {
    try {
      const { documentIds, pathwayId, subjectDomain, countryOrExamTag, courseTitle } = req.body as {
        documentIds?: string[];
        pathwayId?: string;
        subjectDomain?: string;
        countryOrExamTag?: string;
        courseTitle?: string;
      };

      if (!Array.isArray(documentIds) || documentIds.length === 0) {
        res.status(400).json({ error: 'Select at least one uploaded study document to generate an adaptive course.' });
        return;
      }

      const allDocs = await listStudyDocuments();
      const selectedDocs = allDocs.filter((d) => documentIds.includes(d.id) && d.status === 'ready');
      if (selectedDocs.length === 0) {
        res.status(404).json({ error: 'None of the selected documents were found or ready for course generation.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI adaptive courses from uploaded files.',
        });
        return;
      }

      const sourceContextBlocks: string[] = [];
      let totalChars = 0;
      for (const doc of selectedDocs) {
        for (const chunk of doc.chunks) {
          const block = `[SOURCE: "${doc.originalName}" | ${chunk.pageOrSlide} | Heading: ${chunk.heading}]\n${chunk.text}`;
          if (totalChars + block.length > 26000) break;
          sourceContextBlocks.push(block);
          totalChars += block.length;
        }
      }

      const firstDocTable = selectedDocs.find((d) => d.parsedTables && d.parsedTables.length > 0)?.parsedTables?.[0];
      const normalizedPathway = normalizePathwayId(pathwayId || selectedDocs[0].pathwayId);
      const targetSubject = (subjectDomain || selectedDocs[0].subjectLabel || 'Uploaded Study Subject').trim();
      const targetTitle =
        (courseTitle || '').trim() ||
        `${targetSubject}: ${selectedDocs[0].originalName.replace(/\.[^.]+$/, '')}`;

      const questionSchema = {
        type: Type.OBJECT,
        properties: {
          format: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          conceptTag: { type: Type.STRING },
          leftPaneContext: {
            type: Type.OBJECT,
            properties: {
              kind: { type: Type.STRING },
              title: { type: Type.STRING },
              body: { type: Type.STRING },
              sourceCitation: { type: Type.STRING },
              workedExamplePreview: { type: Type.STRING },
            },
            required: ['kind', 'title', 'body', 'sourceCitation'],
          },
          prompt: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          correctText: { type: Type.STRING },
          acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
          matchingPairs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                left: { type: Type.STRING },
                right: { type: Type.STRING },
              },
              required: ['left', 'right'],
            },
          },
          shortAnswerKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          hints: { type: Type.ARRAY, items: { type: Type.STRING } },
          workedSolution: { type: Type.STRING },
          explanationCorrect: { type: Type.STRING },
          explanationIncorrect: { type: Type.STRING },
          commonMisconception: { type: Type.STRING },
          sourceCitation: { type: Type.STRING },
        },
        required: [
          'format',
          'difficulty',
          'conceptTag',
          'leftPaneContext',
          'prompt',
          'hints',
          'workedSolution',
          'explanationCorrect',
          'explanationIncorrect',
          'commonMisconception',
          'sourceCitation',
        ],
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Build an interactive, adaptive micro-learning course strictly grounded in the uploaded student study materials below.`,
          `Course Title: "${targetTitle}"`,
          `Pathway: "${normalizedPathway}" | Subject Domain: "${targetSubject}"${
            countryOrExamTag ? ` | Exam/Country Tag: "${countryOrExamTag}"` : ''
          }`,
          `STRICT RULES:`,
          `1. Preserve the uploaded document's exact terminology, formulas, data, and structure. NEVER invent facts not supported by the source passages.`,
          `2. Clearly separate verbatim/cited source references (with exact document name and page/slide) from your AI teaching explanations.`,
          `3. Produce 2 focused Units in the Skill Tree. Each Unit MUST contain:`,
          `   - 2 bite-sized microLessons (each with simpleExplanation, 2-3 definitions, workedExample with steps, realLifeAnalogy, diagram spec with kind in ["flow","comparison","cycle","hierarchy"] and 3-4 nodes/edges, 2-3 examCluesAndRules, 1-2 sourceReferences citing the exact document & page/slide, and aiExplanationBoundaryNote).`,
          `   - 3 crisp flashcards citing the source.`,
          `   - 3 practiceExercises using VARIED formats (include at least one "multiple_choice", one "fill_in_blank" or "true_false", and one "matching" or "short_answer").`,
          `   - 2 quiz1 questions ("foundation" & "standard" difficulty, multiple_choice with 4 options).`,
          `   - 2 quiz2 questions ("standard" & "exam_trap" difficulty, multiple_choice with realistic distractors).`,
          `   - 3 unitTest questions (increasing difficulty: foundation, standard, exam_trap).`,
          `4. Produce 4 finalAssessment questions synthesizing across all units.`,
          `5. Every question MUST include EXACTLY 3 progressive hints, leftPaneContext (with citation), workedSolution, explanationCorrect, explanationIncorrect, and commonMisconception.`,
          `\n--- UPLOADED SOURCE PASSAGES ---\n${sourceContextBlocks.join('\n\n')}`,
        ].join('\n'),
        config: {
          systemInstruction:
            'You are an expert adaptive curriculum designer inspired by Khan Academy Digital SAT and Duolingo. Transform real student-uploaded study materials into structured, accurate micro-lessons, visual concept diagrams, split-screen exercises, quizzes, unit tests, and final assessments grounded strictly in the provided passages.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              overview: { type: Type.STRING },
              units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    unitNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    sourceCoverage: { type: Type.STRING },
                    microLessons: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          conceptTag: { type: Type.STRING },
                          estimatedMinutes: { type: Type.INTEGER },
                          simpleExplanation: { type: Type.STRING },
                          definitions: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                term: { type: Type.STRING },
                                meaning: { type: Type.STRING },
                              },
                              required: ['term', 'meaning'],
                            },
                          },
                          workedExample: {
                            type: Type.OBJECT,
                            properties: {
                              problem: { type: Type.STRING },
                              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                              answer: { type: Type.STRING },
                            },
                            required: ['problem', 'steps', 'answer'],
                          },
                          realLifeAnalogy: { type: Type.STRING },
                          diagram: {
                            type: Type.OBJECT,
                            properties: {
                              title: { type: Type.STRING },
                              kind: { type: Type.STRING },
                              nodes: {
                                type: Type.ARRAY,
                                items: {
                                  type: Type.OBJECT,
                                  properties: {
                                    id: { type: Type.STRING },
                                    label: { type: Type.STRING },
                                    sublabel: { type: Type.STRING },
                                    highlight: { type: Type.BOOLEAN },
                                  },
                                  required: ['id', 'label'],
                                },
                              },
                              edges: {
                                type: Type.ARRAY,
                                items: {
                                  type: Type.OBJECT,
                                  properties: {
                                    from: { type: Type.STRING },
                                    to: { type: Type.STRING },
                                    label: { type: Type.STRING },
                                  },
                                  required: ['from', 'to'],
                                },
                              },
                            },
                            required: ['title', 'kind', 'nodes', 'edges'],
                          },
                          examCluesAndRules: { type: Type.ARRAY, items: { type: Type.STRING } },
                          sourceReferences: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                documentName: { type: Type.STRING },
                                pageOrSection: { type: Type.STRING },
                                quote: { type: Type.STRING },
                              },
                              required: ['documentName', 'pageOrSection', 'quote'],
                            },
                          },
                          aiExplanationBoundaryNote: { type: Type.STRING },
                        },
                        required: [
                          'title',
                          'conceptTag',
                          'estimatedMinutes',
                          'simpleExplanation',
                          'definitions',
                          'workedExample',
                          'realLifeAnalogy',
                          'diagram',
                          'examCluesAndRules',
                          'sourceReferences',
                          'aiExplanationBoundaryNote',
                        ],
                      },
                    },
                    flashcards: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          front: { type: Type.STRING },
                          back: { type: Type.STRING },
                          conceptTag: { type: Type.STRING },
                          sourceCitation: { type: Type.STRING },
                        },
                        required: ['front', 'back', 'conceptTag'],
                      },
                    },
                    practiceExercises: { type: Type.ARRAY, items: questionSchema },
                    quiz1: { type: Type.ARRAY, items: questionSchema },
                    quiz2: { type: Type.ARRAY, items: questionSchema },
                    unitTest: { type: Type.ARRAY, items: questionSchema },
                  },
                  required: [
                    'unitNumber',
                    'title',
                    'summary',
                    'sourceCoverage',
                    'microLessons',
                    'flashcards',
                    'practiceExercises',
                    'quiz1',
                    'quiz2',
                    'unitTest',
                  ],
                },
              },
              finalAssessment: { type: Type.ARRAY, items: questionSchema },
            },
            required: ['title', 'overview', 'units', 'finalAssessment'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI returned an empty course response. Please try again.' });
        return;
      }

      const rawCourse = JSON.parse(rawText) as Record<string, unknown>;
      const courseId = `course_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const fallbackCitation = `${selectedDocs[0].originalName} · ${selectedDocs[0].chunks[0]?.pageOrSlide ?? 'Section 1'}`;
      const now = new Date().toISOString();

      const rawUnits = Array.isArray(rawCourse.units) ? (rawCourse.units as Record<string, unknown>[]) : [];
      const units: AdaptiveUnit[] = rawUnits.map((u, uIdx) => {
        const unitId = `${courseId}_u${uIdx + 1}`;
        const rawLessons = Array.isArray(u.microLessons) ? (u.microLessons as Record<string, unknown>[]) : [];
        const rawCards = Array.isArray(u.flashcards) ? (u.flashcards as Record<string, unknown>[]) : [];

        const mapQs = (arr: unknown, prefix: string) =>
          (Array.isArray(arr) ? (arr as Record<string, unknown>[]) : []).map((q, qIdx) => {
            const sanitized = sanitizeQuestion(q, `${unitId}_${prefix}_${qIdx + 1}`, fallbackCitation);
            if (firstDocTable && prefix === 'prac' && qIdx === 0 && !sanitized.leftPaneContext.table) {
              sanitized.leftPaneContext.kind = 'table';
              sanitized.leftPaneContext.table = firstDocTable;
            }
            return sanitized;
          });

        return {
          id: unitId,
          unitNumber: Number(u.unitNumber) || uIdx + 1,
          title: String(u.title || `Unit ${uIdx + 1}`),
          summary: String(u.summary || 'Structured unit generated from your uploaded materials.'),
          sourceCoverage: String(u.sourceCoverage || fallbackCitation),
          microLessons: rawLessons.map((ml, lIdx) => {
            const diagRaw = (ml.diagram && typeof ml.diagram === 'object' ? ml.diagram : {}) as Record<string, unknown>;
            const validDiagramKinds = ['flow', 'comparison', 'cycle', 'hierarchy'] as const;
            const dKind = (validDiagramKinds as readonly string[]).includes(String(diagRaw.kind))
              ? (String(diagRaw.kind) as 'flow' | 'comparison' | 'cycle' | 'hierarchy')
              : 'flow';

            return {
              id: `${unitId}_l${lIdx + 1}`,
              title: String(ml.title || `Lesson ${lIdx + 1}`),
              conceptTag: String(ml.conceptTag || 'Core Concept'),
              estimatedMinutes: Math.max(2, Math.min(20, Number(ml.estimatedMinutes) || 5)),
              simpleExplanation: String(ml.simpleExplanation || ''),
              definitions: Array.isArray(ml.definitions)
                ? (ml.definitions as { term?: string; meaning?: string }[]).map((d) => ({
                    term: String(d.term || ''),
                    meaning: String(d.meaning || ''),
                  }))
                : [],
              workedExample: {
                problem: String((ml.workedExample as Record<string, unknown> | undefined)?.problem || ''),
                steps: Array.isArray((ml.workedExample as Record<string, unknown> | undefined)?.steps)
                  ? ((ml.workedExample as Record<string, unknown>).steps as unknown[]).map((s) => String(s))
                  : [],
                answer: String((ml.workedExample as Record<string, unknown> | undefined)?.answer || ''),
              },
              realLifeAnalogy: String(ml.realLifeAnalogy || ''),
              diagram: {
                title: String(diagRaw.title || String(ml.title || 'Concept Map')),
                kind: dKind,
                nodes: Array.isArray(diagRaw.nodes)
                  ? (diagRaw.nodes as Record<string, unknown>[]).map((n, nIdx) => ({
                      id: String(n.id || `n${nIdx + 1}`),
                      label: String(n.label || `Step ${nIdx + 1}`),
                      sublabel: n.sublabel ? String(n.sublabel) : undefined,
                      highlight: Boolean(n.highlight),
                    }))
                  : [],
                edges: Array.isArray(diagRaw.edges)
                  ? (diagRaw.edges as Record<string, unknown>[]).map((e) => ({
                      from: String(e.from || ''),
                      to: String(e.to || ''),
                      label: e.label ? String(e.label) : undefined,
                    }))
                  : [],
              },
              examCluesAndRules: Array.isArray(ml.examCluesAndRules)
                ? (ml.examCluesAndRules as unknown[]).map((r) => String(r))
                : [],
              sourceReferences: Array.isArray(ml.sourceReferences)
                ? (ml.sourceReferences as Record<string, unknown>[]).map((sr) => ({
                    documentName: String(sr.documentName || selectedDocs[0].originalName),
                    pageOrSection: String(sr.pageOrSection || 'Section 1'),
                    quote: String(sr.quote || ''),
                  }))
                : [],
              aiExplanationBoundaryNote: String(
                ml.aiExplanationBoundaryNote ||
                  'AI-generated teaching explanation grounded strictly in the cited uploaded source passages above.'
              ),
            };
          }),
          flashcards: rawCards.map((fc, fIdx) => ({
            id: `${unitId}_fc${fIdx + 1}`,
            front: String(fc.front || ''),
            back: String(fc.back || ''),
            conceptTag: String(fc.conceptTag || 'Key Term'),
            sourceCitation: String(fc.sourceCitation || fallbackCitation),
          })),
          practiceExercises: mapQs(u.practiceExercises, 'prac'),
          quiz1: mapQs(u.quiz1, 'q1'),
          quiz2: mapQs(u.quiz2, 'q2'),
          unitTest: mapQs(u.unitTest, 'ut'),
        };
      });

      const finalAssessment = (Array.isArray(rawCourse.finalAssessment)
        ? (rawCourse.finalAssessment as Record<string, unknown>[])
        : []
      ).map((q, qIdx) => sanitizeQuestion(q, `${courseId}_final_${qIdx + 1}`, fallbackCitation));

      const course: AdaptiveCourse = {
        id: courseId,
        title: String(rawCourse.title || targetTitle),
        pathwayId: normalizedPathway,
        subjectDomain: targetSubject,
        countryOrExamTag: countryOrExamTag?.trim() || undefined,
        sourceDocumentIds: selectedDocs.map((d) => d.id),
        sourceDocumentNames: selectedDocs.map((d) => d.originalName),
        isUploadedGenerated: true,
        overview: String(
          rawCourse.overview ||
            `Adaptive Skill Tree generated from ${selectedDocs.map((d) => d.originalName).join(', ')}.`
        ),
        createdAt: now,
        updatedAt: now,
        units,
        finalAssessment,
      };

      const existingCourses = await listAdaptiveCourses();
      await saveAdaptiveCourses([course, ...existingCourses]);
      const storage = await computeStorageQuotaStatus();
      res.status(201).json({ course, storage });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 9. Grounded RAG Q&A against uploaded study documents
  app.post('/api/study/rag/ask', async (req, res) => {
    try {
      const { documentIds, question } = req.body as { documentIds?: string[]; question?: string };
      const cleanQuestion = typeof question === 'string' ? question.trim() : '';
      if (!cleanQuestion) {
        res.status(400).json({ error: 'Please enter a study question.' });
        return;
      }

      const allDocs = await listStudyDocuments();
      const scopeDocs =
        Array.isArray(documentIds) && documentIds.length > 0
          ? allDocs.filter((d) => documentIds.includes(d.id))
          : allDocs;

      if (scopeDocs.length === 0) {
        res.status(400).json({ error: 'Upload at least one study document before asking source-grounded questions.' });
        return;
      }

      const retrieved = retrieveRelevantPassages(scopeDocs, cleanQuestion, 5);
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server for RAG Q&A.',
          retrievedPassages: retrieved,
        });
        return;
      }

      const passagesBlock =
        retrieved.length > 0
          ? retrieved
              .map(
                (p, idx) =>
                  `[PASSAGE ${idx + 1}] Document: "${p.documentName}" | Location: ${p.pageOrSlide} | Heading: ${p.heading}\n${p.excerpt}`
              )
              .join('\n\n')
          : 'NO MATCHING PASSAGES FOUND IN THE UPLOADED DOCUMENTS.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Student Question: "${cleanQuestion}"`,
          `Answer strictly using the retrieved passages from the student's uploaded study materials below.`,
          `If the passages do not contain the answer, set notFoundInDocument=true and clearly say what is missing without inventing source facts.`,
          `\n--- RETRIEVED UPLOADED PASSAGES ---\n${passagesBlock}`,
        ].join('\n'),
        config: {
          systemInstruction:
            'You are a grounded study tutor. Always distinguish verbatim evidence from the student uploaded documents from your own clarifying explanation. Never pretend a document says something not present in the retrieved passages.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              notFoundInDocument: { type: Type.BOOLEAN },
              directAnswer: { type: Type.STRING },
              aiClarification: { type: Type.STRING },
              citedPassages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    documentName: { type: Type.STRING },
                    pageOrSection: { type: Type.STRING },
                    quote: { type: Type.STRING },
                  },
                  required: ['documentName', 'pageOrSection', 'quote'],
                },
              },
            },
            required: ['notFoundInDocument', 'directAnswer', 'aiClarification', 'citedPassages'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        retrievedPassages: retrieved,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 10. Misconception-Diagnosing Non-Repeating Adaptive Remediation
  app.post('/api/study/remediate', async (req, res) => {
    try {
      const {
        questionPrompt,
        wrongAnswer,
        correctAnswer,
        conceptTag,
        standardExplanation,
        triedMethods,
        documentIds,
      } = req.body as {
        questionPrompt?: string;
        wrongAnswer?: string;
        correctAnswer?: string;
        conceptTag?: string;
        standardExplanation?: string;
        triedMethods?: RemediationMethod[];
        documentIds?: string[];
      };

      if (!questionPrompt || !correctAnswer) {
        res.status(400).json({ error: 'Missing question context for misconception remediation.' });
        return;
      }

      const tried = new Set<RemediationMethod>(Array.isArray(triedMethods) ? triedMethods : []);
      const nextMethod: RemediationMethod =
        REMEDIATION_METHOD_ORDER.find((m) => !tried.has(m)) ??
        REMEDIATION_METHOD_ORDER[tried.size % REMEDIATION_METHOD_ORDER.length];

      let ragPassages: ReturnType<typeof retrieveRelevantPassages> = [];
      if (Array.isArray(documentIds) && documentIds.length > 0) {
        const allDocs = await listStudyDocuments();
        const scopeDocs = allDocs.filter((d) => documentIds.includes(d.id));
        ragPassages = retrieveRelevantPassages(scopeDocs, `${conceptTag || ''} ${questionPrompt}`, 3);
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server for AI adaptive remediation. Please configure GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const methodGuidance: Record<RemediationMethod, string> = {
        analogy: 'Use a vivid, memorable everyday real-world analogy that makes the exact rule click immediately.',
        story: 'Write a short 3-sentence concrete story involving a student or real scenario that naturally reveals why the wrong choice fails and the right choice works.',
        diagram: 'Explain visually and populate the diagram field with 3-4 clear nodes and labeled edges contrasting the misconception vs. the right logic.',
        worked_example: 'Present a fresh, simpler parallel worked example with different numbers/wording and walk through it line-by-line.',
        step_breakdown: 'Break the problem into 3-4 tiny atomic checkpoints (Check 1, Check 2, Check 3) so the student can see the exact step where their thinking diverged.',
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `A student missed this practice question. Diagnose their EXACT misconception and reteach the concept using a BRAND NEW teaching method (NEVER repeat the standard explanation verbatim).`,
          `Concept Tag: ${conceptTag || 'Core Concept'}`,
          `Question: ${questionPrompt}`,
          `Student's Wrong Answer: ${wrongAnswer || '(blank/incorrect)'}`,
          `Correct Answer: ${correctAnswer}`,
          `Previous Standard Explanation (DO NOT REPEAT): ${standardExplanation || ''}`,
          `REQUIRED NEW TEACHING METHOD: ${REMEDIATION_METHOD_LABELS[nextMethod]} (${nextMethod})`,
          `Method Instruction: ${methodGuidance[nextMethod]}`,
          ragPassages.length > 0
            ? `\n--- GROUNDED UPLOADED PASSAGES ---\n${ragPassages
                .map((p) => `[${p.documentName} · ${p.pageOrSlide}]: ${p.excerpt}`)
                .join('\n')}`
            : '',
          `Also create 1 brand-new 4-option quick verification checkQuestion to confirm the student now understands.`,
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          systemInstruction:
            'You are a compassionate, master adaptive tutor. Never repeat the same explanation twice when a student is stuck. Diagnose the exact mental error behind their chosen wrong answer, teach with the requested distinct method, and include a fresh verification check.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosedMisconception: { type: Type.STRING },
              title: { type: Type.STRING },
              explanation: { type: Type.STRING },
              diagram: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  kind: { type: Type.STRING },
                  nodes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        label: { type: Type.STRING },
                        sublabel: { type: Type.STRING },
                        highlight: { type: Type.BOOLEAN },
                      },
                      required: ['id', 'label'],
                    },
                  },
                  edges: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        from: { type: Type.STRING },
                        to: { type: Type.STRING },
                        label: { type: Type.STRING },
                      },
                      required: ['from', 'to'],
                    },
                  },
                },
                required: ['title', 'kind', 'nodes', 'edges'],
              },
              checkQuestion: {
                type: Type.OBJECT,
                properties: {
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  feedback: { type: Type.STRING },
                },
                required: ['prompt', 'options', 'correctIndex', 'feedback'],
              },
            },
            required: ['diagnosedMisconception', 'title', 'explanation', 'checkQuestion'],
          },
        },
      });

      const raw = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      const validDiagramKinds = ['flow', 'comparison', 'cycle', 'hierarchy'] as const;
      let diagram: AdaptiveRemediationResponse['diagram'] = undefined;
      if (raw.diagram && typeof raw.diagram === 'object') {
        const d = raw.diagram as Record<string, unknown>;
        if (Array.isArray(d.nodes) && d.nodes.length >= 2) {
          diagram = {
            title: String(d.title || 'Visual Breakdown'),
            kind: (validDiagramKinds as readonly string[]).includes(String(d.kind))
              ? (String(d.kind) as 'flow' | 'comparison' | 'cycle' | 'hierarchy')
              : 'flow',
            nodes: (d.nodes as Record<string, unknown>[]).map((n, i) => ({
              id: String(n.id || `rn${i + 1}`),
              label: String(n.label || ''),
              sublabel: n.sublabel ? String(n.sublabel) : undefined,
              highlight: Boolean(n.highlight),
            })),
            edges: Array.isArray(d.edges)
              ? (d.edges as Record<string, unknown>[]).map((e) => ({
                  from: String(e.from || ''),
                  to: String(e.to || ''),
                  label: e.label ? String(e.label) : undefined,
                }))
              : [],
          };
        }
      }

      const cq = (raw.checkQuestion && typeof raw.checkQuestion === 'object'
        ? raw.checkQuestion
        : {}) as Record<string, unknown>;
      const options = Array.isArray(cq.options)
        ? (cq.options as unknown[]).map((o) => String(o))
        : ['Option A', 'Option B', 'Option C', 'Option D'];
      const correctIndex =
        typeof cq.correctIndex === 'number' && cq.correctIndex >= 0 && cq.correctIndex < options.length
          ? cq.correctIndex
          : 0;

      const remediation: AdaptiveRemediationResponse = {
        method: nextMethod,
        methodLabel: REMEDIATION_METHOD_LABELS[nextMethod],
        diagnosedMisconception: String(raw.diagnosedMisconception || 'Misapplication of the core rule.'),
        title: String(raw.title || `${REMEDIATION_METHOD_LABELS[nextMethod]}: ${conceptTag || 'Concept'}`),
        explanation: String(raw.explanation || ''),
        diagram,
        checkQuestion: {
          prompt: String(cq.prompt || 'Quick check: apply the rule we just reviewed.'),
          options,
          correctIndex,
          feedback: String(cq.feedback || 'Great check — apply this rule directly to the main question.'),
        },
        sourceCitations: ragPassages.map((p) => ({
          documentName: p.documentName,
          pageOrSection: p.pageOrSlide,
          quote: p.excerpt.slice(0, 220),
        })),
      };

      res.json({ remediation });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 11. Mastery & Deduplicated XP Audit Ledger Persistence
  app.get('/api/study/mastery', async (_req, res) => {
    try {
      const [masteryRecords, xpLedger] = await Promise.all([listMasteryRecords(), listXpAuditEntries()]);
      res.json({ masteryRecords, xpLedger });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load mastery state.' });
    }
  });

  app.post('/api/study/mastery/record', async (req, res) => {
    try {
      const { masteryRecord, xpEntry } = req.body as {
        masteryRecord?: UnitMasteryRecord;
        xpEntry?: Omit<XpAuditEntry, 'id' | 'timestamp' | 'status'>;
      };

      const [records, ledger] = await Promise.all([listMasteryRecords(), listXpAuditEntries()]);
      let savedRecord = masteryRecord;

      if (masteryRecord && masteryRecord.courseId && masteryRecord.unitId) {
        const idx = records.findIndex(
          (r) => r.courseId === masteryRecord.courseId && r.unitId === masteryRecord.unitId
        );
        const stamped: UnitMasteryRecord = {
          ...masteryRecord,
          updatedAt: new Date().toISOString(),
        };
        if (idx >= 0) {
          records[idx] = stamped;
        } else {
          records.push(stamped);
        }
        savedRecord = stamped;
        await saveMasteryRecords(records);
      }

      let xpAwarded = false;
      let duplicatePrevented = false;
      let savedXpEntry: XpAuditEntry | null = null;

      if (xpEntry && xpEntry.dedupeKey && Number(xpEntry.xpDelta) > 0) {
        const existingActive = ledger.find(
          (entry) => entry.dedupeKey === xpEntry.dedupeKey && entry.status === 'active'
        );
        if (existingActive) {
          duplicatePrevented = true;
          savedXpEntry = existingActive;
        } else {
          const entry: XpAuditEntry = {
            id: `xp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
            dedupeKey: String(xpEntry.dedupeKey).slice(0, 160),
            timestamp: new Date().toISOString(),
            activityDate: xpEntry.activityDate || new Date().toISOString().slice(0, 10),
            sourceLabel: String(xpEntry.sourceLabel || 'Adaptive Assessment').slice(0, 160),
            pathwayId: normalizePathwayId(xpEntry.pathwayId),
            xpDelta: Math.min(250, Math.max(1, Math.round(Number(xpEntry.xpDelta)))),
            formulaNote: String(xpEntry.formulaNote || 'Verified assessment completion').slice(0, 200),
            status: 'active',
          };
          ledger.unshift(entry);
          await saveXpAuditEntries(ledger);
          xpAwarded = true;
          savedXpEntry = entry;
        }
      }

      res.json({
        masteryRecord: savedRecord,
        masteryRecords: records,
        xpAwarded,
        duplicatePrevented,
        xpEntry: savedXpEntry,
        xpLedger: ledger,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save mastery record.' });
    }
  });

  // 12. Transparent XP Audit Correction / Revocation
  app.post('/api/study/xp/correct', async (req, res) => {
    try {
      const { entryId, action, reason, correctedXp } = req.body as {
        entryId?: string;
        action?: 'revoke' | 'correct';
        reason?: string;
        correctedXp?: number;
      };

      if (!entryId || !action || !reason?.trim()) {
        res.status(400).json({ error: 'Provide entryId, action (revoke or correct), and an audit reason.' });
        return;
      }

      const ledger = await listXpAuditEntries();
      const idx = ledger.findIndex((e) => e.id === entryId);
      if (idx === -1) {
        res.status(404).json({ error: 'XP ledger entry not found.' });
        return;
      }

      const target = ledger[idx];
      if (action === 'revoke') {
        ledger[idx] = {
          ...target,
          status: 'revoked',
          xpDelta: 0,
          correctionReason: reason.trim().slice(0, 200),
          correctedAt: new Date().toISOString(),
        };
      } else {
        const nextXp = Math.max(0, Math.min(250, Math.round(Number(correctedXp ?? target.xpDelta))));
        ledger[idx] = {
          ...target,
          status: 'corrected',
          xpDelta: nextXp,
          correctionReason: reason.trim().slice(0, 200),
          correctedAt: new Date().toISOString(),
        };
      }

      await saveXpAuditEntries(ledger);
      res.json({ entry: ledger[idx], xpLedger: ledger });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update XP audit entry.' });
    }
  });

  // 13. Study Vault Backup & Restore
  app.get('/api/study/backup', async (_req, res) => {
    try {
      const [documents, courses, masteryRecords, xpLedger, storage] = await Promise.all([
        listStudyDocuments(),
        listAdaptiveCourses(),
        listMasteryRecords(),
        listXpAuditEntries(),
        computeStorageQuotaStatus(),
      ]);
      res.json({
        version: 'stage-5.4.3',
        exportedAt: new Date().toISOString(),
        storage,
        documents,
        courses,
        masteryRecords,
        xpLedger,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Backup export failed.' });
    }
  });

  app.post('/api/study/backup/restore', async (req, res) => {
    try {
      const payload = req.body as {
        documents?: StudyDocumentRecord[];
        courses?: AdaptiveCourse[];
        masteryRecords?: UnitMasteryRecord[];
        xpLedger?: XpAuditEntry[];
      };

      if (!payload || typeof payload !== 'object') {
        res.status(400).json({ error: 'Invalid backup JSON payload.' });
        return;
      }

      if (Array.isArray(payload.documents)) {
        const currentDocs = await listStudyDocuments();
        const mergedMap = new Map(currentDocs.map((d) => [d.id, d]));
        for (const doc of payload.documents) {
          if (doc && typeof doc.id === 'string' && typeof doc.originalName === 'string' && Array.isArray(doc.chunks)) {
            mergedMap.set(doc.id, doc);
          }
        }
        await saveStudyDocuments(Array.from(mergedMap.values()));
      }

      if (Array.isArray(payload.courses)) {
        const currentCourses = await listAdaptiveCourses();
        const mergedMap = new Map(currentCourses.map((c) => [c.id, c]));
        for (const c of payload.courses) {
          if (c && typeof c.id === 'string' && typeof c.title === 'string' && Array.isArray(c.units)) {
            mergedMap.set(c.id, c);
          }
        }
        await saveAdaptiveCourses(Array.from(mergedMap.values()));
      }

      if (Array.isArray(payload.masteryRecords)) {
        const currentM = await listMasteryRecords();
        const mergedMap = new Map(currentM.map((m) => [`${m.courseId}::${m.unitId}`, m]));
        for (const m of payload.masteryRecords) {
          if (m && typeof m.courseId === 'string' && typeof m.unitId === 'string') {
            mergedMap.set(`${m.courseId}::${m.unitId}`, m);
          }
        }
        await saveMasteryRecords(Array.from(mergedMap.values()));
      }

      if (Array.isArray(payload.xpLedger)) {
        const currentX = await listXpAuditEntries();
        const mergedMap = new Map(currentX.map((x) => [x.id, x]));
        for (const x of payload.xpLedger) {
          if (x && typeof x.id === 'string' && typeof x.dedupeKey === 'string') {
            mergedMap.set(x.id, x);
          }
        }
        await saveXpAuditEntries(Array.from(mergedMap.values()));
      }

      const [documents, courses, masteryRecords, xpLedger, storage] = await Promise.all([
        listStudyDocuments(),
        listAdaptiveCourses(),
        listMasteryRecords(),
        listXpAuditEntries(),
        computeStorageQuotaStatus(),
      ]);

      res.json({
        restored: true,
        documents,
        courses,
        masteryRecords,
        xpLedger,
        storage,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Backup restore failed.' });
    }
  });

  // =========================================================================
  // STAGE 5.4.5 — ASTRA ADAPTIVE PERSONAL AI MENTOR, NOTEBOOKS, RETENTION,
  // GROUNDED RESEARCH INTELLIGENCE & VOICE TTS ENDPOINTS
  // =========================================================================

  const parseJsonLoose = <T,>(rawText: string): T | null => {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          return JSON.parse(cleaned.slice(start, end + 1)) as T;
        } catch {
          return null;
        }
      }
      return null;
    }
  };

  // A1. Load persistent Astra mentor state (Black Notebook, Blue Notebook, Spaced Retention)
  app.get('/api/astra/state', async (_req, res) => {
    try {
      const state = await readAstraState();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Astra mentor state.' });
    }
  });

  // A2. Upsert Black Notebook weakness record
  app.post('/api/astra/black-notebook', async (req, res) => {
    try {
      const body = req.body as {
        id?: string;
        conceptTag?: string;
        subject?: string;
        exactMistake?: string;
        whyItHappened?: string;
        simpleCorrection?: string;
        correctRule?: string;
        newExample?: string;
        practiceQuestion?: {
          prompt: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          variationLabel?: string;
        };
        sourceContext?: string;
      };

      if (!body?.conceptTag?.trim() || !body?.exactMistake?.trim()) {
        res.status(400).json({ error: 'Concept tag and exact mistake are required for a Black Notebook entry.' });
        return;
      }

      const fallbackQuestion = {
        prompt: `Apply the correct rule for ${body.conceptTag.trim()} to a fresh check.`,
        options: [
          body.simpleCorrection?.trim() || 'Apply the corrected rule step by step',
          'Repeat the original shortcut without checking conditions',
          'Skip verifying boundary cases or units',
          'Guess from surface wording without testing',
        ],
        correctIndex: 0,
        explanation: body.correctRule?.trim() || body.simpleCorrection?.trim() || 'Apply the verified rule carefully.',
      };

      const result = await upsertBlackNotebookEntry({
        id: body.id,
        conceptTag: body.conceptTag,
        subject: body.subject || 'General Study',
        exactMistake: body.exactMistake,
        whyItHappened: body.whyItHappened || 'Concept boundary or rule condition was missed during application.',
        simpleCorrection: body.simpleCorrection || 'Slow down and check the core rule before solving.',
        correctRule: body.correctRule || body.simpleCorrection || 'Verify each condition of the rule explicitly.',
        newExample: body.newExample || 'Walk through a fresh numeric or textual case applying the rule step by step.',
        practiceQuestion:
          body.practiceQuestion &&
          body.practiceQuestion.prompt &&
          Array.isArray(body.practiceQuestion.options) &&
          body.practiceQuestion.options.length >= 2
            ? body.practiceQuestion
            : fallbackQuestion,
        sourceContext: body.sourceContext,
      });

      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save Black Notebook record.' });
    }
  });

  // A3. Record Black Notebook spaced reassessment (NEVER erases weakness after 1 correct answer)
  app.post('/api/astra/black-notebook/:id/reassess', async (req, res) => {
    try {
      const { id } = req.params;
      const body = req.body as {
        correct?: boolean;
        questionPrompt?: string;
        note?: string;
        sessionDate?: string;
      };
      if (typeof body?.correct !== 'boolean') {
        res.status(400).json({ error: 'Provide boolean field `correct` for reassessment.' });
        return;
      }
      const result = await recordBlackNotebookReassessment({
        id,
        correct: body.correct,
        questionPrompt: body.questionPrompt,
        note: body.note,
        sessionDate: body.sessionDate,
      });
      res.json(result);
    } catch (err) {
      const status = err instanceof Error && err.message.includes('not found') ? 404 : 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Failed to record reassessment.' });
    }
  });

  // A4. Add / delete Blue Notebook personal discovery
  app.post('/api/astra/blue-notebook', async (req, res) => {
    try {
      const body = req.body as {
        title?: string;
        subject?: string;
        discoverySummary?: string;
        whyItMatters?: string;
        connectionToGoals?: string;
        sourceTitle?: string;
        sourceUrl?: string;
        tags?: string[];
      };
      if (!body?.title?.trim() || !body?.discoverySummary?.trim()) {
        res.status(400).json({ error: 'Discovery title and summary are required for the Blue Notebook.' });
        return;
      }
      const result = await addBlueNotebookEntry({
        title: body.title,
        subject: body.subject || 'Personal Discovery',
        discoverySummary: body.discoverySummary,
        whyItMatters: body.whyItMatters || 'Builds durable conceptual understanding.',
        connectionToGoals: body.connectionToGoals,
        sourceTitle: body.sourceTitle,
        sourceUrl: body.sourceUrl,
        tags: body.tags,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save Blue Notebook entry.' });
    }
  });

  app.delete('/api/astra/blue-notebook/:id', async (req, res) => {
    try {
      const state = await deleteBlueNotebookEntry(req.params.id);
      res.json({ deleted: true, state });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete Blue Notebook entry.' });
    }
  });

  // A5. Record Spaced Retention review (keeps previouslyMastered separate from currentRetentionPct)
  app.post('/api/astra/retention/record', async (req, res) => {
    try {
      const body = req.body as {
        id?: string;
        topic?: string;
        subject?: string;
        pathwayId?: string;
        scorePct?: number;
        variationType?: string;
        reviewDate?: string;
      };
      if (!body?.topic?.trim() || typeof body?.scorePct !== 'number') {
        res.status(400).json({ error: 'Provide topic and numeric scorePct to record spaced retention.' });
        return;
      }
      const result = await recordSpacedRetention({
        id: body.id,
        topic: body.topic,
        subject: body.subject || 'General Study',
        pathwayId: body.pathwayId,
        scorePct: body.scorePct,
        variationType: body.variationType,
        reviewDate: body.reviewDate,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record spaced retention.' });
    }
  });

  // A5b. Astra Persistent Conversation History (Paginated List/Search, Create, Get, Rename, Delete)
  app.get('/api/astra/conversations', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const limitParam =
        typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : undefined;
      const offsetParam =
        typeof req.query.offset === 'string' ? Number.parseInt(req.query.offset, 10) : undefined;
      const result = await listAstraConversationsPage({
        searchQuery: q,
        limit: Number.isFinite(limitParam) ? limitParam : 25,
        offset: Number.isFinite(offsetParam) ? offsetParam : 0,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list Astra conversations.' });
    }
  });

  app.post('/api/astra/conversations', async (req, res) => {
    try {
      const body = req.body as { title?: string; depthMode?: string; lastSection?: string };
      const depth: AstraDepthMode =
        body?.depthMode === 'low' || body?.depthMode === 'normal'
          ? 'low'
          : body?.depthMode === 'high' || body?.depthMode === 'strong'
          ? 'high'
          : 'medium';
      const conversation = await createAstraConversation({
        title: body?.title,
        depthMode: depth,
        lastSection: body?.lastSection,
      });
      res.status(201).json({ conversation });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create conversation.' });
    }
  });

  app.get('/api/astra/conversations/:id', async (req, res) => {
    try {
      const conversation = await getAstraConversation(req.params.id);
      if (!conversation) {
        res.status(404).json({ error: 'Conversation not found.' });
        return;
      }
      res.json({ conversation });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load conversation.' });
    }
  });

  app.put('/api/astra/conversations/:id', async (req, res) => {
    try {
      const body = req.body as { title?: string; depthMode?: string; lastSection?: string };
      const normalizedDepth: AstraDepthMode | undefined =
        body?.depthMode === 'low' || body?.depthMode === 'normal'
          ? 'low'
          : body?.depthMode === 'high' || body?.depthMode === 'strong'
          ? 'high'
          : body?.depthMode === 'medium'
          ? 'medium'
          : undefined;
      const conversation = await updateAstraConversation(req.params.id, {
        title: body?.title,
        depthMode: normalizedDepth,
        lastSection: body?.lastSection,
      });
      if (!conversation) {
        res.status(404).json({ error: 'Conversation not found.' });
        return;
      }
      res.json({ conversation });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update conversation.' });
    }
  });

  app.delete('/api/astra/conversations/:id', async (req, res) => {
    try {
      const deleted = await deleteAstraConversation(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Conversation not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete conversation.' });
    }
  });

  const ASTRA_MAX_TIMEOUT_MS = 300_000; // 5 minutes maximum per Wave 1 spec
  const ASTRA_THINKING_STATUSES = [
    'Understanding your question...',
    'Preparing your lesson...',
    'Organizing examples and explanations...',
    'Checking the best way to explain this...',
  ];

  // Helper to normalize Astra response strength labels/values
  const resolveAstraStrength = (
    raw?: string
  ): {
    depthMode: AstraDepthMode;
    label: AstraResponseStrengthLabel;
    thinkingLevel: ThinkingLevel;
    interactionThinkingLevel: 'low' | 'medium' | 'high';
  } => {
    const v = (raw ?? '').trim().toLowerCase();
    if (v === 'low' || v === 'normal' || v === 'fast') {
      return {
        depthMode: 'low',
        label: 'FAST',
        thinkingLevel: ThinkingLevel.LOW,
        interactionThinkingLevel: 'low',
      };
    }
    if (v === 'high' || v === 'strong' || v === 'deep') {
      return {
        depthMode: 'high',
        label: 'DEEP',
        thinkingLevel: ThinkingLevel.HIGH,
        interactionThinkingLevel: 'high',
      };
    }
    return {
      depthMode: 'medium',
      label: 'MEDIUM',
      thinkingLevel: ThinkingLevel.MEDIUM,
      interactionThinkingLevel: 'medium',
    };
  };

  const inferServerDepthMode = (
    text: string,
    hasAttachments: boolean
  ): {
    depthMode: AstraDepthMode;
    label: AstraResponseStrengthLabel;
    thinkingLevel: ThinkingLevel;
    interactionThinkingLevel: 'low' | 'medium' | 'high';
    reason: string;
  } => {
    if (hasAttachments) {
      return {
        depthMode: 'high',
        label: 'DEEP',
        thinkingLevel: ThinkingLevel.HIGH,
        interactionThinkingLevel: 'high',
        reason: 'Uploaded material benefits from careful foundational breakdown.',
      };
    }
    const q = text.trim().toLowerCase();
    const deepIntentVerbs =
      /\b(derive|proof|prove|from scratch|first principles|deep dive|in depth|thoroughly|comprehensive|compare|trade-?off|versus|vs\.?|debug|root cause|analyze|analyse|critique|evaluate|essay review|research plan|scholarship strategy|admissions strategy|study plan)\b/;
    const fastSignals = [
      /^(what is|what's|who is|when is|where is|define|quick|briefly|tldr|tl;dr|short answer|in one sentence|spell|translate|synonym|convert)\b/,
      /\b(just the answer|quick lookup|fast answer|one line|remind me)\b/,
    ];
    if (
      !deepIntentVerbs.test(q) &&
      ((fastSignals.some((re) => re.test(q)) && q.length < 90) ||
        (q.length > 0 && q.length < 36 && !/\b(teach|learn|explain|how|why|walk me)\b/.test(q)))
    ) {
      return {
        depthMode: 'low',
        label: 'FAST',
        thinkingLevel: ThinkingLevel.LOW,
        interactionThinkingLevel: 'low',
        reason: 'Short lookup or quick definition request.',
      };
    }
    const deepSignals = [
      deepIntentVerbs,
      /\b(theorem|architecture|complexity|big[- ]o|time complexity)\b/,
      /\b(calculus|integral|derivative|differential|eigen|matrix|recursion|dynamic programming|algorithm|pointer|quantum|thermodynamics)\b/,
    ];
    if (deepSignals.some((re) => re.test(q)) || q.length > 260) {
      return {
        depthMode: 'high',
        label: 'DEEP',
        thinkingLevel: ThinkingLevel.HIGH,
        interactionThinkingLevel: 'high',
        reason: 'Complex analysis, derivation, or multi-part decision detected.',
      };
    }
    return {
      depthMode: 'medium',
      label: 'MEDIUM',
      thinkingLevel: ThinkingLevel.MEDIUM,
      interactionThinkingLevel: 'medium',
      reason: 'Step-by-step mentor explanation with practical examples and exercises.',
    };
  };

  const detectLearningRequest = (text: string, hasAttachments: boolean): boolean => {
    if (hasAttachments) return true;
    const q = text.trim().toLowerCase();
    if (q.length < 8) return false;
    return /\b(teach me|help me learn|i want to learn|learn about|explain|walk me through|study guide|flashcard|quiz me|test me|exam prep|lesson on|understand|basics of|from scratch|how does .* work)\b/.test(
      q
    );
  };

  const detectMathQuestion = (text: string): boolean => {
    const q = text.trim().toLowerCase();
    if (q.length < 2) return false;
    const mathKeywords =
      /\b(differentiate|derivative|integrate|integral|antiderivative|calculus|limit|chain rule|product rule|quotient rule|logarithm|logarithmic|exponential|quadratic|polynomial|equation|solve for|factor|simplify|inequality|matrix|determinant|eigenvalue|vector|probability|permutation|combination|variance|standard deviation|binomial|theorem|trigonometry|sine|cosine|tangent|pythagorean|triangle|slope|intercept|parabola|gradient|partial derivative|series|taylor|convergence|induction|proof|algebra|geometry|fraction|exponent|radical|big[- ]o)\b/;
    const mathSymbols =
      /(d\/dx|dy\/dx|\bln\s*\(|\blog\s*\(|\bsin\s*\(|\bcos\s*\(|\btan\s*\(|\bsec\s*\(|[²³√∫∑∏πθΔ]|x\s*\^\s*\d|\d\s*x\s*[+\-*/=^])/i;
    return mathKeywords.test(q) || mathSymbols.test(text);
  };

  const astraUploadMiddlewareHandler: express.RequestHandler = (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      astraUploadMiddleware.array('files', 4)(req, res, (uploadErr) => {
        if (uploadErr) {
          const msg =
            uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
              ? 'Each attachment must be 10 MB or smaller.'
              : uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_COUNT'
              ? 'You can attach up to 4 files per message.'
              : uploadErr instanceof Error
              ? uploadErr.message
              : 'Attachment upload failed.';
          res.status(400).json({ error: msg });
          return;
        }
        next();
      });
      return;
    }
    next();
  };

  const inferDeterministicAstraEnhancements = (
    userMsg: string,
    replyMd: string,
    snapshot?: AstraStudentEvidenceSnapshot
  ): {
    inlineVisuals?: AstraMentorReply['inlineVisuals'];
    writingExercise?: AstraMentorReply['writingExercise'];
    actionLaunchers?: AstraMentorReply['actionLaunchers'];
  } => {
    const q = userMsg.toLowerCase();
    const combined = `${userMsg}\n${replyMd}`;
    const visuals: NonNullable<AstraMentorReply['inlineVisuals']> = [];
    const launchers: NonNullable<AstraMentorReply['actionLaunchers']> = [];
    let writingExercise: AstraMentorReply['writingExercise'];

    // 1. Verified Chinese Tianzige visual cards (all 34 preloaded verified characters)
    const VERIFIED_ZH = VERIFIED_CHINESE_CHAR_LIST;
    const foundZh = VERIFIED_ZH.filter((ch) => userMsg.includes(ch) || (replyMd.includes(ch) && /chinese|hanzi|hsk|character|stroke|写|学|你好/i.test(combined)));
    if (foundZh.length > 0 && /chinese|hanzi|hsk|stroke|character|write|writing|学|习|写|你好|中国/i.test(combined)) {
      visuals.push({
        kind: 'chinese_tianzige',
        title: `Verified Stroke Order — ${foundZh.slice(0, 4).join(' · ')}`,
        chineseChars: foundZh.slice(0, 4),
        caption: 'Exact verified PRC stroke sequence (笔顺) rendered inside Tianzige four-square grids.',
      });
    }

    // 2. German grammar SVG visuals
    if (/german|deutsch|testdaf|dsh|akkusativ|dativ|genitiv|nominativ/i.test(combined)) {
      if (/\b(case|cases|nominativ|akkusativ|dativ|genitiv|kasus)\b/i.test(combined)) {
        visuals.push({
          kind: 'german_cases',
          title: 'German Four Cases (Kasus) Visual Map',
          caption: 'Definite articles shift predictably by grammatical role inside the sentence.',
        });
      }
      if (/subordinate|weil|dass|obwohl|word order|satzbau|verb[- ]second|nebensatz/i.test(combined)) {
        visuals.push({
          kind: 'german_word_order',
          title: 'German Word Order: Main Clause (V2) vs Subordinate Clause (Verb-Final)',
          germanExample: {
            sentence: 'Ich lerne heute Deutsch.',
            clauseLead: 'weil',
            verbFinal: 'lerne',
          },
        });
      }
      if (/separable|trennbar|aufstehen|anrufen|einkaufen|prefix/i.test(combined)) {
        visuals.push({
          kind: 'german_separable_verb',
          title: 'Separable Verb Bracket (Satzklammer)',
          germanExample: { infinitive: 'aufstehen', prefix: 'auf', stem: 'stehe' },
        });
      }
      if (/umlaut|eszett|ß|ä|ö|ü/i.test(userMsg)) {
        visuals.push({
          kind: 'german_umlaut_eszett',
          title: 'German Umlauts (ä, ö, ü) & Eszett (ß)',
        });
      }
    }

    // 3. Real readiness / progress gap chart (NEVER invents scores — uses null for unassessed!)
    if (/how am i doing|am i ready|readiness|progress|weakest|target universit|gap|status/i.test(q) && snapshot?.connectedLearning) {
      const cl = snapshot.connectedLearning;
      const bars: NonNullable<NonNullable<AstraMentorReply['inlineVisuals']>[number]['readinessBars']> = [
        {
          label: 'Digital SAT Practice',
          actualPct: cl.courses.sat.averagePracticeAccuracyPct,
          targetPct: 80,
          statusNote: cl.courses.sat.started ? `${cl.courses.sat.skillsMastered} mastered` : 'Unassessed',
        },
        {
          label: 'ACT Science Prep',
          actualPct: cl.courses.act.averagePracticeAccuracyPct,
          targetPct: 80,
          statusNote: cl.courses.act.started ? `${cl.courses.act.skillsMastered} mastered` : 'Unassessed',
        },
        {
          label: 'Math Mastery',
          actualPct: cl.courses.math.averagePracticeAccuracyPct,
          targetPct: 85,
          statusNote: cl.courses.math.started ? `${cl.courses.math.skillsMastered} mastered` : 'Unassessed',
        },
        {
          label: 'Chinese HSK Sims',
          actualPct: cl.languages.hsk.latestSimPct,
          targetPct: 80,
          statusNote: cl.languages.hsk.started ? `${cl.languages.hsk.simAttemptsCount} sims` : 'Unassessed',
        },
        {
          label: 'German TestDaF Sims',
          actualPct: cl.languages.german.latestSimPct,
          targetPct: 80,
          statusNote: cl.languages.german.started ? `${cl.languages.german.simAttemptsCount} sims` : 'Unassessed',
        },
        {
          label: 'TOEFL iBT Sims',
          actualPct: cl.languages.toefl.latestSimPct,
          targetPct: 80,
          statusNote: cl.languages.toefl.started ? `${cl.languages.toefl.simAttemptsCount} sims` : 'Unassessed',
        },
      ];
      visuals.push({
        kind: 'readiness_gap',
        title: 'Recorded Practice vs. Competitive Target (80%–85% Bar)',
        caption: 'Strictly reflects real saved records. Empty bars are honestly marked Unassessed.',
        readinessBars: bars,
      });
    }

    // 4. Embedded HTML5 handwriting exercise when user asks to practice writing!
    if (/practice writing|make me write|write these|draw|handwriting practice|trace/i.test(q)) {
      if (/german|deutsch|umlaut|ß|straße|übung|lösung|universität/i.test(q)) {
        writingExercise = {
          language: 'german',
          target: q.includes('straße') ? 'Straße' : q.includes('übung') ? 'Übung' : q.includes('ß') ? 'ß' : 'ä ö ü ß',
          meaning: 'German script & diacritic accuracy drill',
          mode: q.includes('straße') || q.includes('übung') ? 'words' : 'basics',
          promptNote: 'Check tall capitals, distinct umlaut dots, and open bottom-left ß.',
        };
      } else {
        const targetChar = foundZh[0] || '学';
        const verifiedData = getVerifiedStrokeData(targetChar);
        writingExercise = {
          language: 'chinese',
          target: targetChar,
          pinyin: verifiedData?.pinyin ?? '',
          meaning: verifiedData?.meaning ?? 'Chinese character practice',
          requiredStrokeCount: verifiedData?.strokeCount ?? 8,
          mode: (verifiedData?.strokeCount ?? 8) === 1 ? 'basics' : 'words',
          promptNote: 'Follow verified Tianzige stroke order. Toggle Trace Guide off to test memory.',
        };
      }
    }

    // 5. Real clickable action launchers grounded in topic
    const pushLauncher = (l: NonNullable<AstraMentorReply['actionLaunchers']>[number]) => {
      if (launchers.length < 4 && !launchers.some((x) => x.kind === l.kind)) launchers.push(l);
    };
    if (writingExercise || /handwriting|stroke|pen|tianzige|write/i.test(q)) {
      pushLauncher({
        id: 'act_hw',
        label: 'Open Full Handwriting Studio',
        subtitle: writingExercise?.language === 'german' ? 'German script & sentences' : 'Chinese Tianzige & stroke order',
        kind: 'handwriting_studio',
        language: writingExercise?.language ?? (/german|deutsch/i.test(q) ? 'german' : 'chinese'),
      });
    }
    if ((snapshot?.activeBlackNotebookConcepts?.length ?? 0) > 0 || /mistake|weak|black notebook|fix/i.test(combined)) {
      pushLauncher({
        id: 'act_bn',
        label: 'Retest My Black Notebook',
        subtitle: 'Resolve active weaknesses',
        kind: 'black_notebook',
      });
    }
    if (/\bsat\b/i.test(combined)) {
      pushLauncher({ id: 'act_sat', label: 'Launch SAT Mastery Workspace', subtitle: 'Resume 13-unit adaptive practice', kind: 'sat_unit' });
    }
    if (/\bact\b/i.test(combined)) {
      pushLauncher({ id: 'act_act', label: 'Start ACT Science Practice', subtitle: 'Open 13-unit ACT lab', kind: 'act_science' });
    }
    if (/chinese|hsk|hanzi|你好|学|习|写/i.test(combined)) {
      pushLauncher({ id: 'act_hsk', label: 'Continue Chinese HSK Academy', subtitle: 'Vocab, grammar & timed exam', kind: 'chinese_hsk' });
    }
    if (/german|deutsch|testdaf|dsh/i.test(combined)) {
      pushLauncher({ id: 'act_de', label: 'Open German Writing Laboratory', subtitle: 'TestDaF / DSH practice', kind: 'german_lab' });
    }
    if (/focus|sprint|timer|procrastinat|study today/i.test(combined)) {
      pushLauncher({ id: 'act_focus', label: 'Start 25-Minute Strict Focus Sprint', subtitle: 'Launch deep focus timer', kind: 'focus_sprint', minutes: 25 });
    }
    if (/university|aalto|sjtu|shanghai jiao|vanderbilt|duke|admissions/i.test(combined)) {
      pushLauncher({ id: 'act_uni', label: 'Open University Readiness Explorer', subtitle: 'Compare requirements & scores', kind: 'university_explorer' });
    }

    return {
      inlineVisuals: visuals.length > 0 ? visuals : undefined,
      writingExercise,
      actionLaunchers: launchers.length > 0 ? launchers : undefined,
    };
  };

  const extractAstraMetaFence = (
    rawText: string
  ): { cleanMarkdown: string; meta: Partial<AstraMentorReply> } => {
    const metaMatch = rawText.match(/```astra-meta\s*([\s\S]*?)```/i);
    if (!metaMatch) {
      // Also strip an incomplete trailing ```astra-meta block if generation stopped mid-fence
      const openIdx = rawText.indexOf('```astra-meta');
      if (openIdx >= 0) {
        return { cleanMarkdown: rawText.slice(0, openIdx).trim(), meta: {} };
      }
      return { cleanMarkdown: rawText.trim(), meta: {} };
    }
    const parsedMeta = parseJsonLoose<Partial<AstraMentorReply>>(metaMatch[1]);
    return {
      cleanMarkdown: rawText.replace(metaMatch[0], '').trim(),
      meta: parsedMeta ?? {},
    };
  };

  const prepareAstraMentorRequest = async (
    req: express.Request,
    ai: GoogleGenAI
  ): Promise<
    | { ok: false; status: number; error: string }
    | {
        ok: true;
        userMessage: string;
        depthMode: AstraDepthMode;
        strengthLabel: AstraResponseStrengthLabel;
        thinkingLevel: ThinkingLevel;
        interactionThinkingLevel: 'low' | 'medium' | 'high';
        inferred: ReturnType<typeof inferServerDepthMode> | null;
        autoModeReason?: string;
        suggestThreeStageLesson: boolean;
        preferredMethod: AstraTeachingMethod;
        triedMethods: AstraTeachingMethod[];
        conversationId?: string;
        persistConversation: boolean;
        enableWebSearch: boolean;
        activeSection: string;
        evidenceSnapshot?: AstraStudentEvidenceSnapshot;
        compactSummary: CompactProgressSummary;
        activeWeaknesses: string[];
        attachmentMeta: AstraAttachmentMeta[];
        attachmentNotes: { name: string; kind: string; notes: string }[];
        sourceDocumentUsed?: string;
        systemInstruction: string;
        contextText: string;
        multimodalImageBlocks: { type: 'image'; mime_type: string; data: string }[];
      }
  > => {
    const isMultipart = Boolean(req.headers['content-type']?.includes('multipart/form-data'));
    const rawBody = (req.body ?? {}) as Record<string, unknown>;

    const parseField = <T,>(val: unknown, fallback: T): T => {
      if (val === undefined || val === null || val === '') return fallback;
      if (!isMultipart) return val as T;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val) as T;
        } catch {
          return fallback;
        }
      }
      return val as T;
    };

    const userMessageRaw = typeof rawBody.message === 'string' ? rawBody.message.trim() : '';
    const uploadedFiles = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : [];

    if (!userMessageRaw && uploadedFiles.length === 0) {
      return { ok: false, status: 400, error: 'Please enter a question or attach a file for Astra.' };
    }

    const userMessage =
      userMessageRaw ||
      `Please review and explain the attached file${uploadedFiles.length > 1 ? 's' : ''}.`;

    const autoModeRequested = rawBody.autoMode === true || rawBody.autoMode === 'true';
    const inferred = autoModeRequested
      ? inferServerDepthMode(userMessage, uploadedFiles.length > 0)
      : null;
    const resolvedManual = resolveAstraStrength(
      typeof rawBody.depthMode === 'string'
        ? rawBody.depthMode
        : typeof rawBody.responseStrength === 'string'
        ? rawBody.responseStrength
        : undefined
    );

    // NEVER auto-downgrade or switch the student's chosen mode
    const depthMode = inferred ? inferred.depthMode : resolvedManual.depthMode;
    const strengthLabel = inferred ? inferred.label : resolvedManual.label;
    const thinkingLevel = inferred ? inferred.thinkingLevel : resolvedManual.thinkingLevel;
    const interactionThinkingLevel = inferred
      ? inferred.interactionThinkingLevel
      : resolvedManual.interactionThinkingLevel;
    const autoModeReason = inferred?.reason;
    const suggestThreeStageLesson = detectLearningRequest(userMessage, uploadedFiles.length > 0);

    const triedMethods = parseField<AstraTeachingMethod[]>(rawBody.triedMethods, []);
    const recentMathMistake =
      typeof rawBody.recentMathMistake === 'string'
        ? rawBody.recentMathMistake.trim().slice(0, 600)
        : '';
    const isMathRequest =
      detectMathQuestion(userMessage) ||
      Boolean(recentMathMistake && detectMathQuestion(recentMathMistake));
    const preferredMethod: AstraTeachingMethod =
      typeof rawBody.preferredMethod === 'string'
        ? (rawBody.preferredMethod as AstraTeachingMethod)
        : 'basics';
    const documentId = typeof rawBody.documentId === 'string' ? rawBody.documentId : undefined;
    const conversationId =
      typeof rawBody.conversationId === 'string'
        ? rawBody.conversationId.trim() || undefined
        : undefined;
    const persistConversation =
      rawBody.persistConversation === false || rawBody.persistConversation === 'false'
        ? false
        : Boolean(
            conversationId ||
              rawBody.persistConversation === true ||
              rawBody.persistConversation === 'true'
          );
    const enableWebSearch =
      rawBody.enableWebSearch === true || rawBody.enableWebSearch === 'true';
    const includeVisual = rawBody.includeVisual === true || rawBody.includeVisual === 'true';
    const activeSection =
      typeof rawBody.activeSection === 'string' ? rawBody.activeSection : 'overview';
    const evidenceSnapshot = parseField<AstraStudentEvidenceSnapshot | undefined>(
      rawBody.evidenceSnapshot,
      undefined
    );
    const clientHistory = parseField<{ role: 'user' | 'assistant'; text: string }[]>(
      rawBody.history,
      []
    );

    // Process uploaded attachments safely (multimodal images + extracted document text)
    const attachmentMeta: AstraAttachmentMeta[] = [];
    const attachmentNotes: { name: string; kind: string; notes: string }[] = [];
    const attachmentTextSections: string[] = [];
    const multimodalImageBlocks: { type: 'image'; mime_type: string; data: string }[] = [];

    const textCodeExtRegex =
      /\.(txt|md|markdown|csv|tsv|json|js|jsx|ts|tsx|py|java|cpp|c|h|cs|go|rs|sql|html|css|xml|yaml|yml)$/i;

    for (const file of uploadedFiles) {
      if (!file.buffer || file.size === 0) continue;
      const safeName = path.basename(file.originalname || 'attachment').slice(0, 160);
      const mime = (file.mimetype || 'application/octet-stream').toLowerCase();
      const isImage =
        mime.startsWith('image/') &&
        ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mime);
      const isTextCode = mime.startsWith('text/') || textCodeExtRegex.test(safeName);
      const category = classifyFileCategory(safeName, mime);
      const attId = `att_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

      if (isImage) {
        const b64 = file.buffer.toString('base64');
        multimodalImageBlocks.push({ type: 'image', mime_type: mime, data: b64 });
        attachmentMeta.push({
          id: attId,
          name: safeName,
          mimeType: mime,
          sizeBytes: file.size,
          kind: 'image',
          previewDataUrl: file.size <= 120_000 ? `data:${mime};base64,${b64}` : undefined,
        });
        attachmentNotes.push({
          name: safeName,
          kind: 'image',
          notes: `Analyzed visually (${Math.round(file.size / 1024)} KB ${mime})`,
        });
      } else if (category === 'pdf' || category === 'docx') {
        try {
          const extracted = await extractStudyDocumentContent({
            buffer: file.buffer,
            originalName: safeName,
            mimeType: mime,
            category,
            ai,
          });
          const joined = extracted.chunks
            .map((c) => `[${c.pageOrSlide}] ${c.text}`)
            .join('\n\n')
            .slice(0, 14_000);
          attachmentTextSections.push(`ATTACHED ${category.toUpperCase()}: "${safeName}"\n${joined}`);
          attachmentMeta.push({
            id: attId,
            name: safeName,
            mimeType: mime,
            sizeBytes: file.size,
            kind: category,
            extractedSnippet: joined.slice(0, 500),
            pageOrSectionCount: extracted.pageOrSectionCount,
          });
          attachmentNotes.push({
            name: safeName,
            kind: category,
            notes: extracted.processingNotes || `Extracted ${extracted.pageOrSectionCount} section(s)`,
          });
        } catch (extractErr) {
          const errMsg = extractErr instanceof Error ? extractErr.message : 'Extraction failed';
          return { ok: false, status: 422, error: `Could not read "${safeName}": ${errMsg}` };
        }
      } else if (isTextCode || category === 'text') {
        const textContent = file.buffer.toString('utf-8').slice(0, 14_000);
        attachmentTextSections.push(`ATTACHED TEXT/CODE FILE: "${safeName}"\n\`\`\`\n${textContent}\n\`\`\``);
        attachmentMeta.push({
          id: attId,
          name: safeName,
          mimeType: mime,
          sizeBytes: file.size,
          kind: 'text',
          extractedSnippet: textContent.slice(0, 500),
        });
        attachmentNotes.push({
          name: safeName,
          kind: 'text',
          notes: `Read ${textContent.length.toLocaleString()} characters`,
        });
      } else {
        return {
          ok: false,
          status: 400,
          error: `Unsupported attachment format for "${safeName}". Supported: images (PNG/JPEG/WebP/GIF), PDF, DOCX, TXT, MD, CSV, JSON, and code files.`,
        };
      }
    }

    // Retrieve passages from uploaded Study Vault document if selected or relevant
    const vaultDocs = await listStudyDocuments();
    let docContextBlock = 'No Study Vault document attached for this turn.';
    let sourceDocumentUsed: string | undefined;

    if (documentId) {
      const doc = vaultDocs.find((d) => d.id === documentId);
      if (doc) {
        sourceDocumentUsed = doc.originalName;
        const hits = retrieveRelevantPassages([doc], userMessage, 4);
        if (hits.length > 0) {
          docContextBlock = `SELECTED STUDY VAULT DOCUMENT: "${doc.originalName}" (${doc.pathwayId})\n${hits
            .map((h) => `[${h.pageOrSlide} · ${h.heading}] ${h.excerpt}`)
            .join('\n\n')}`;
        } else {
          docContextBlock = `SELECTED STUDY VAULT DOCUMENT: "${doc.originalName}" (${doc.pathwayId})\n${doc.chunks
            .slice(0, 3)
            .map((c) => `[${c.pageOrSlide} · ${c.heading}] ${c.text.slice(0, 800)}`)
            .join('\n\n')}`;
        }
      }
    } else if (vaultDocs.length > 0) {
      const hits = retrieveRelevantPassages(vaultDocs.slice(0, 6), userMessage, 3);
      if (hits.length > 0 && hits[0].score >= 3) {
        sourceDocumentUsed = hits[0].documentName;
        docContextBlock = `MATCHING STUDY VAULT MATERIAL: "${hits[0].documentName}"\n${hits
          .map((h) => `[${h.documentName} · ${h.pageOrSlide} · ${h.heading}] ${h.excerpt}`)
          .join('\n\n')}`;
      }
    }

    const modeProfile = ASTRA_MODE_CONFIG[depthMode];
    let recentHistoryText = '';
    if (conversationId) {
      const storedConv = await getAstraConversation(conversationId);
      if (storedConv && storedConv.messages.length > 0) {
        recentHistoryText = storedConv.messages
          .slice(-modeProfile.maxHistoryMessages)
          .map((m) => `${m.role === 'user' ? 'Student' : 'Astra'}: ${String(m.text || '').slice(0, modeProfile.maxHistoryCharsPerMessage)}`)
          .join('\n');
      }
    }
    if (!recentHistoryText && Array.isArray(clientHistory) && clientHistory.length > 0) {
      recentHistoryText = clientHistory
        .slice(-modeProfile.maxHistoryMessages)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Astra'}: ${String(m.text || '').slice(0, modeProfile.maxHistoryCharsPerMessage)}`)
        .join('\n');
    }

    const astraState = await readAstraState();
    const activeWeaknesses = astraState.blackNotebook
      .filter((b) => b.status !== 'resolved')
      .slice(0, 6)
      .map((b) => `${b.conceptTag} (${b.subject}): mistake="${b.exactMistake.slice(0, 80)}"`);

    const compactSummary = buildCompactProgressSummary({
      snapshot: evidenceSnapshot,
      activeWeaknesses,
      activeSection: evidenceSnapshot?.activeSection || activeSection,
      depthMode,
    });

    const methodDirective =
      triedMethods.length > 0
        ? `METHOD SWITCH: Avoid [${triedMethods.join(', ')}]. Use "${preferredMethod}" with a new angle.`
        : `Teaching method: "${preferredMethod}".`;

    const baseRolePrompt = buildAstraRoleAndTeachingPrompt({
      depthMode,
      enableWebSearch,
      includeVisual,
      activeSection: evidenceSnapshot?.activeSection || activeSection,
      isMathRequest,
      hasRecentMistake: Boolean(recentMathMistake),
    });

    const metaBlockDirective = `OPTIONAL UI BLOCK: After Markdown prose, append ONE compact \`\`\`astra-meta\`\`\` JSON fence only when helpful:
{"teachingMethodUsed":"${preferredMethod}","inlineVisuals":[{"kind":"chinese_tianzige|german_cases|german_word_order|german_separable_verb|german_umlaut_eszett|math_function|cs_flowchart|readiness_gap","title":"..."}],"writingExercise":{"language":"chinese|german","target":"...","meaning":"...","requiredStrokeCount":8,"mode":"basics|words|sentences"},"actionLaunchers":[{"id":"l1","label":"...","subtitle":"...","kind":"sat_unit|act_science|math_mastery|focus_sprint|handwriting_studio|chinese_hsk|german_lab|toefl_det|black_notebook|university_explorer|essay_studio"}]}
Preloaded verified Chinese chars: ${VERIFIED_CHINESE_CHAR_LIST.join('')}. Omit writingExercise unless writing practice is requested. Use null for unassessed scores — never invent stats.`;

    const systemInstruction = `${baseRolePrompt}\n\n${methodDirective}\n\n${metaBlockDirective}`;

    const contextText = [
      `COMPACT PROGRESS SUMMARY (<=150 tokens):\n${JSON.stringify(compactSummary)}`,
      activeWeaknesses.length > 0
        ? `TOP BLACK NOTEBOOK WEAKNESSES:\n${activeWeaknesses.slice(0, 3).join('\n')}`
        : '',
      docContextBlock !== 'No Study Vault document attached for this turn.' ? docContextBlock : '',
      attachmentTextSections.length > 0
        ? `--- ATTACHED FILES ---\n${attachmentTextSections.join('\n\n')}`
        : '',
      recentHistoryText ? `RECENT CHAT:\n${recentHistoryText}` : '',
      recentMathMistake
        ? `RECENT MISTAKE:\n${recentMathMistake.slice(0, 260)}`
        : '',
      `SELECTED MODE: ${modeProfile.label} — ${modeProfile.title} (${depthMode}). Keep this exact mode.`,
      `STUDENT MESSAGE:\n${userMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      ok: true,
      userMessage,
      depthMode,
      strengthLabel,
      thinkingLevel,
      interactionThinkingLevel,
      inferred,
      autoModeReason,
      suggestThreeStageLesson,
      preferredMethod,
      triedMethods,
      conversationId,
      persistConversation,
      enableWebSearch,
      activeSection,
      evidenceSnapshot,
      compactSummary,
      activeWeaknesses,
      attachmentMeta,
      attachmentNotes,
      sourceDocumentUsed,
      systemInstruction,
      contextText,
      multimodalImageBlocks,
    };
  };

  // Helper: collect url_citation sources from an Interactions API Interaction object
  const collectInteractionSources = (interaction: unknown): { title: string; url: string }[] => {
    const out: { title: string; url: string }[] = [];
    const seen = new Set<string>();
    const steps = (interaction as { steps?: unknown[] } | null)?.steps;
    if (!Array.isArray(steps)) return out;
    for (const step of steps) {
      const s = step as { type?: string; content?: unknown[] };
      if (s?.type === 'model_output' && Array.isArray(s.content)) {
        for (const block of s.content) {
          const b = block as { type?: string; annotations?: unknown[] };
          if (b?.type === 'text' && Array.isArray(b.annotations)) {
            for (const ann of b.annotations) {
              const a = ann as { type?: string; url?: string; title?: string };
              if (
                a?.type === 'url_citation' &&
                a.url &&
                /^https?:\/\//i.test(a.url) &&
                !seen.has(a.url)
              ) {
                seen.add(a.url);
                out.push({ title: a.title || a.url, url: a.url });
              }
            }
          }
        }
      }
    }
    return out;
  };

  // A6-stream. Real-time Server-Sent Events (SSE) endpoint for Astra Mentor
  app.post('/api/astra/mentor/stream', astraUploadMiddlewareHandler, async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Astra live tutoring requires server AI credentials.',
      });
      return;
    }

    let prepared: Awaited<ReturnType<typeof prepareAstraMentorRequest>>;
    try {
      prepared = await prepareAstraMentorRequest(req, ai);
    } catch (prepErr) {
      const mapped = mapGeminiError(prepErr);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }

    if (!prepared.ok) {
      res.status(prepared.status).json({ error: prepared.error });
      return;
    }

    // Configure SSE headers immediately so proxies never buffer chunks
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    let clientDisconnected = false;
    let streamFinished = false;
    let emittedAnyDelta = false;
    const upstreamAbort = new AbortController();

    const sendSse = (event: string, data: unknown) => {
      if (clientDisconnected || streamFinished || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const cleanupTimers = () => {
      clearInterval(statusInterval);
      clearTimeout(maxTimeoutTimer);
    };

    // Detect genuine client socket disconnect (res.on('close') before writableEnded)
    res.on('close', () => {
      if (!res.writableEnded && !streamFinished) {
        clientDisconnected = true;
        cleanupTimers();
        upstreamAbort.abort();
      }
    });

    // Rotating thinking status messages BEFORE the first token arrives
    let statusIdx = 0;
    sendSse('status', {
      message: ASTRA_THINKING_STATUSES[0],
      depthMode: prepared.depthMode,
      label: prepared.strengthLabel,
    });
    const statusInterval = setInterval(() => {
      if (emittedAnyDelta || clientDisconnected || streamFinished) {
        clearInterval(statusInterval);
        return;
      }
      statusIdx = (statusIdx + 1) % ASTRA_THINKING_STATUSES.length;
      sendSse('status', {
        message: ASTRA_THINKING_STATUSES[statusIdx],
        depthMode: prepared.depthMode,
        label: prepared.strengthLabel,
      });
    }, 2400);

    // Maximum 5-minute ceiling timeout (300,000 ms) — never kills normal lessons early
    const maxTimeoutTimer = setTimeout(() => {
      if (!streamFinished && !clientDisconnected) {
        upstreamAbort.abort();
      }
    }, ASTRA_MAX_TIMEOUT_MS);

    const interactionInput =
      prepared.multimodalImageBlocks.length > 0
        ? [
            ...prepared.multimodalImageBlocks,
            { type: 'text' as const, text: prepared.contextText },
          ]
        : prepared.contextText;

    const modeProfile = ASTRA_MODE_CONFIG[prepared.depthMode];
    const FENCE_MARKER = '```astra-meta';
    const maxRetriesBeforeFirstToken = ASTRA_MAX_RETRIES_429;
    let accumulatedRaw = '';
    let visibleFlushedLength = 0;
    let insideMetaFence = false;
    let groundingSources: { title: string; url: string }[] = [];

    const emitLocalFallbackTurn = async (reason: 'rate_limit' | 'network' | 'unavailable') => {
      const fb = generateLocalAstraFallback({
        userMessage: prepared.userMessage,
        depthMode: prepared.depthMode,
        compact: prepared.compactSummary,
        snapshot: prepared.evidenceSnapshot,
        activeWeaknesses: prepared.activeWeaknesses,
        reason,
      });
      const fallbackReply: AstraMentorReply = {
        replyText: fb.replyText,
        depthMode: prepared.depthMode,
        responseStrengthLabel: modeProfile.label as AstraResponseStrengthLabel,
        thinkingLevelApplied: 'local-fallback',
        webSearchUsed: false,
        teachingMethodUsed: prepared.preferredMethod,
        inlineVisuals: fb.inlineVisuals,
        writingExercise: fb.writingExercise,
        actionLaunchers: fb.actionLaunchers,
        usedLocalFallback: true,
      };

      let savedConversationId = prepared.conversationId;
      let savedConversationTitle: string | undefined;
      let savedAssistantMessageId: string | undefined;

      if (prepared.persistConversation) {
        try {
          const nowIso = new Date().toISOString();
          const userMsgRecord: AstraChatMessage = {
            id: `u_${Date.now()}`,
            role: 'user',
            text: prepared.userMessage,
            createdAt: nowIso,
            depthMode: prepared.depthMode,
            attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
          };
          savedAssistantMessageId = `a_${Date.now() + 1}`;
          const assistantMsgRecord: AstraChatMessage = {
            id: savedAssistantMessageId,
            role: 'assistant',
            text: fallbackReply.replyText,
            createdAt: nowIso,
            promptTopic: prepared.userMessage,
            depthMode: prepared.depthMode,
            reply: fallbackReply,
            triedMethods: Array.from(new Set([...prepared.triedMethods, fallbackReply.teachingMethodUsed])),
          };
          const saved = await appendAstraConversationMessages({
            conversationId: prepared.conversationId,
            depthMode: prepared.depthMode,
            lastSection: prepared.evidenceSnapshot?.activeSection || prepared.activeSection,
            userMessage: userMsgRecord,
            assistantMessage: assistantMsgRecord,
          });
          savedConversationId = saved.id;
          savedConversationTitle = saved.title;
        } catch {
          // Never fail the fallback response on persistence errors
        }
      }

      cleanupTimers();
      sendSse('complete', {
        ...fallbackReply,
        conversationId: savedConversationId,
        conversationTitle: savedConversationTitle,
        assistantMessageId: savedAssistantMessageId,
        attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
      });
      streamFinished = true;
      res.end();
    };

    const flushSafeVisibleDelta = (forceAll = false) => {
      if (insideMetaFence) return;
      const metaStart = accumulatedRaw.indexOf(FENCE_MARKER);
      if (metaStart >= 0) {
        const upToMeta = accumulatedRaw.slice(visibleFlushedLength, metaStart);
        if (upToMeta) {
          emittedAnyDelta = true;
          sendSse('delta', { text: upToMeta });
        }
        visibleFlushedLength = metaStart;
        insideMetaFence = true;
        return;
      }
      if (forceAll) {
        const rest = accumulatedRaw.slice(visibleFlushedLength);
        if (rest) {
          emittedAnyDelta = true;
          sendSse('delta', { text: rest });
          visibleFlushedLength = accumulatedRaw.length;
        }
        return;
      }
      // Hold back just enough tail chars to avoid leaking a partial "```astra-meta" prefix
      const safeEnd = Math.max(visibleFlushedLength, accumulatedRaw.length - (FENCE_MARKER.length - 1));
      if (safeEnd > visibleFlushedLength) {
        const slice = accumulatedRaw.slice(visibleFlushedLength, safeEnd);
        emittedAnyDelta = true;
        sendSse('delta', { text: slice });
        visibleFlushedLength = safeEnd;
      }
    };

    try {
      let lastErr: unknown;
      let completedSuccessfully = false;

      for (let attempt = 0; attempt <= maxRetriesBeforeFirstToken; attempt += 1) {
        if (clientDisconnected) break;
        try {
          const stream = await ai.interactions.create(
            {
              model: modeProfile.model,
              input: interactionInput,
              system_instruction: prepared.systemInstruction,
              ...(modeProfile.supportsThinkingLevel
                ? { generation_config: { thinking_level: modeProfile.thinkingLevel } }
                : {}),
              ...(prepared.enableWebSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
              stream: true,
              store: false,
            },
            { signal: upstreamAbort.signal }
          );

          for await (const event of stream) {
            if (clientDisconnected) break;
            if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
              if (!emittedAnyDelta) {
                clearInterval(statusInterval);
              }
              accumulatedRaw += event.delta.text;
              flushSafeVisibleDelta(false);
            } else if (event.event_type === 'interaction.completed') {
              const found = collectInteractionSources(event.interaction);
              if (found.length > 0) groundingSources = found;
            }
          }

          if (!clientDisconnected) {
            flushSafeVisibleDelta(true);
            completedSuccessfully = true;
          }
          break;
        } catch (err) {
          lastErr = err;
          // NEVER retry if we already emitted text deltas (avoids duplicate answers!)
          const canRetry =
            !clientDisconnected &&
            !emittedAnyDelta &&
            attempt < maxRetriesBeforeFirstToken &&
            !upstreamAbort.signal.aborted &&
            (isRateLimitError(err) || isTransientGeminiError(err));
          if (!canRetry) {
            throw err;
          }
          const delayMs = isRateLimitError(err) ? ASTRA_RETRY_DELAY_429_MS : 750 * (attempt + 1);
          sendSse('status', {
            message: isRateLimitError(err)
              ? 'Cooling down briefly before retrying...'
              : 'Reconnecting to complete your lesson...',
            depthMode: prepared.depthMode,
            label: modeProfile.label,
          });
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }

      if (clientDisconnected) {
        cleanupTimers();
        return;
      }

      if (!completedSuccessfully) {
        throw lastErr ?? new Error('Stream ended unexpectedly.');
      }

      const { cleanMarkdown, meta } = extractAstraMetaFence(accumulatedRaw);
      if (!cleanMarkdown) {
        if (!emittedAnyDelta) {
          await emitLocalFallbackTurn('unavailable');
          return;
        }
        cleanupTimers();
        sendSse('error', {
          status: 502,
          error: 'Astra stopped before finishing the reply. Your selected mode was preserved — tap Retry to continue.',
          retryable: true,
          partialReceived: true,
        });
        streamFinished = true;
        res.end();
        return;
      }

      const inferredEnh = inferDeterministicAstraEnhancements(prepared.userMessage, cleanMarkdown, prepared.evidenceSnapshot);
      const reply: AstraMentorReply = {
        replyText: cleanMarkdown,
        depthMode: prepared.depthMode,
        responseStrengthLabel: modeProfile.label as AstraResponseStrengthLabel,
        thinkingLevelApplied: modeProfile.supportsThinkingLevel ? modeProfile.thinkingLevel : 'default',
        webSearchUsed: prepared.enableWebSearch,
        teachingMethodUsed: meta.teachingMethodUsed || prepared.preferredMethod,
        keyTerms: meta.keyTerms,
        analogy: meta.analogy,
        workedExample: meta.workedExample,
        mathTutorBreakdown: meta.mathTutorBreakdown,
        visualSpec: meta.visualSpec,
        checkQuestion: meta.checkQuestion,
        recommendedChallenge: meta.recommendedChallenge,
        blackNotebookDraft: meta.blackNotebookDraft,
        blueNotebookDraft: meta.blueNotebookDraft,
        suggestedActionKeys: meta.suggestedActionKeys,
        groundingSources: groundingSources.length > 0 ? groundingSources : undefined,
        sourceDocumentUsed: prepared.sourceDocumentUsed,
        attachmentsProcessed: prepared.attachmentNotes.length > 0 ? prepared.attachmentNotes : undefined,
        autoModeSelected: Boolean(prepared.inferred),
        autoModeReason: prepared.autoModeReason,
        suggestThreeStageLesson: prepared.suggestThreeStageLesson,
        inlineVisuals:
          Array.isArray(meta.inlineVisuals) && meta.inlineVisuals.length > 0
            ? meta.inlineVisuals
            : inferredEnh.inlineVisuals,
        writingExercise: meta.writingExercise || inferredEnh.writingExercise,
        actionLaunchers:
          Array.isArray(meta.actionLaunchers) && meta.actionLaunchers.length > 0
            ? meta.actionLaunchers
            : inferredEnh.actionLaunchers,
        usedLocalFallback: false,
      };

      let savedConversationId = prepared.conversationId;
      let savedConversationTitle: string | undefined;
      let savedAssistantMessageId: string | undefined;

      if (prepared.persistConversation) {
        const nowIso = new Date().toISOString();
        const userMsgRecord: AstraChatMessage = {
          id: `u_${Date.now()}`,
          role: 'user',
          text: prepared.userMessage,
          createdAt: nowIso,
          depthMode: prepared.depthMode,
          attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
        };
        const updatedTried = Array.from(new Set([...prepared.triedMethods, reply.teachingMethodUsed]));
        savedAssistantMessageId = `a_${Date.now() + 1}`;
        const assistantMsgRecord: AstraChatMessage = {
          id: savedAssistantMessageId,
          role: 'assistant',
          text: reply.replyText,
          createdAt: nowIso,
          promptTopic: prepared.userMessage,
          depthMode: prepared.depthMode,
          reply,
          triedMethods: updatedTried,
        };
        const saved = await appendAstraConversationMessages({
          conversationId: prepared.conversationId,
          depthMode: prepared.depthMode,
          lastSection: prepared.evidenceSnapshot?.activeSection || prepared.activeSection,
          userMessage: userMsgRecord,
          assistantMessage: assistantMsgRecord,
        });
        savedConversationId = saved.id;
        savedConversationTitle = saved.title;
      }

      cleanupTimers();
      sendSse('complete', {
        ...reply,
        conversationId: savedConversationId,
        conversationTitle: savedConversationTitle,
        assistantMessageId: savedAssistantMessageId,
        attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
      });
      streamFinished = true;
      res.end();
    } catch (err) {
      if (clientDisconnected || res.writableEnded) {
        cleanupTimers();
        return;
      }
      // On second HTTP 429 or upstream outage before any delta arrived, activate REAL local coaching fallback!
      if (!emittedAnyDelta) {
        await emitLocalFallbackTurn(isRateLimitError(err) ? 'rate_limit' : 'unavailable');
        return;
      }
      cleanupTimers();
      const isTimeoutAbort =
        upstreamAbort.signal.aborted &&
        (err instanceof Error && (err.name === 'AbortError' || /abort/i.test(err.message)));
      const mapped = isTimeoutAbort
        ? {
            status: 504,
            message:
              'The AI tutor reached its 5-minute maximum response limit. Your selected mode was preserved — tap Retry to continue.',
          }
        : mapGeminiError(err);
      sendSse('error', {
        status: mapped.status,
        error: `${mapped.message} (Partial response preserved below — tap Retry to regenerate completely in your selected mode.)`,
        retryable: true,
        partialReceived: true,
      });
      streamFinished = true;
      res.end();
    }
  });

  // A6. Astra Unified AI Tutor, Website Specialist & Mentor Conversation (non-streaming JSON endpoint)
  // Kept fully working with 300s timeout, upgraded coaching personalities & Interactions API.
  app.post('/api/astra/mentor', astraUploadMiddlewareHandler, async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Astra live tutoring requires server AI credentials.',
        });
        return;
      }

      const prepared = await prepareAstraMentorRequest(req, ai);
      if (!prepared.ok) {
        res.status(prepared.status).json({ error: prepared.error });
        return;
      }

      const interactionInput =
        prepared.multimodalImageBlocks.length > 0
          ? [
              ...prepared.multimodalImageBlocks,
              { type: 'text' as const, text: prepared.contextText },
            ]
          : prepared.contextText;

      const modeProfile = ASTRA_MODE_CONFIG[prepared.depthMode];
      let rawText = '';
      let groundingSources: { title: string; url: string }[] = [];
      let usedLocalFallback = false;
      let fallbackReason: 'rate_limit' | 'network' | 'unavailable' = 'unavailable';

      for (let attempt = 0; attempt <= ASTRA_MAX_RETRIES_429; attempt += 1) {
        try {
          const interaction = await callGeminiWithRetry(
            () =>
              ai.interactions.create({
                model: modeProfile.model,
                input: interactionInput,
                system_instruction: prepared.systemInstruction,
                ...(modeProfile.supportsThinkingLevel
                  ? { generation_config: { thinking_level: modeProfile.thinkingLevel } }
                  : {}),
                ...(prepared.enableWebSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
                store: false,
              }),
            { timeoutMs: ASTRA_MAX_TIMEOUT_MS, maxRetries: 0, label: 'Astra mentor' }
          );
          rawText = (interaction.output_text ?? '').trim();
          groundingSources = prepared.enableWebSearch ? collectInteractionSources(interaction) : [];
          break;
        } catch (upstreamErr) {
          if (attempt < ASTRA_MAX_RETRIES_429 && isRateLimitError(upstreamErr)) {
            await new Promise((resolve) => setTimeout(resolve, ASTRA_RETRY_DELAY_429_MS));
            continue;
          }
          usedLocalFallback = true;
          fallbackReason = isRateLimitError(upstreamErr) ? 'rate_limit' : 'unavailable';
          break;
        }
      }

      const parsed = !usedLocalFallback ? extractAstraMetaFence(rawText) : { cleanMarkdown: '', meta: {} as Partial<AstraMentorReply> };
      let reply: AstraMentorReply;

      if (usedLocalFallback || !parsed.cleanMarkdown) {
        const fb = generateLocalAstraFallback({
          userMessage: prepared.userMessage,
          depthMode: prepared.depthMode,
          compact: prepared.compactSummary,
          snapshot: prepared.evidenceSnapshot,
          activeWeaknesses: prepared.activeWeaknesses,
          reason: usedLocalFallback ? fallbackReason : 'unavailable',
        });
        reply = {
          replyText: fb.replyText,
          depthMode: prepared.depthMode,
          responseStrengthLabel: modeProfile.label as AstraResponseStrengthLabel,
          thinkingLevelApplied: 'local-fallback',
          webSearchUsed: false,
          teachingMethodUsed: prepared.preferredMethod,
          inlineVisuals: fb.inlineVisuals,
          writingExercise: fb.writingExercise,
          actionLaunchers: fb.actionLaunchers,
          usedLocalFallback: true,
        };
      } else {
        const { cleanMarkdown, meta } = parsed;
        const inferredEnhNs = inferDeterministicAstraEnhancements(prepared.userMessage, cleanMarkdown, prepared.evidenceSnapshot);
        reply = {
          replyText: cleanMarkdown,
          depthMode: prepared.depthMode,
          responseStrengthLabel: modeProfile.label as AstraResponseStrengthLabel,
          thinkingLevelApplied: modeProfile.supportsThinkingLevel ? modeProfile.thinkingLevel : 'default',
          webSearchUsed: prepared.enableWebSearch,
          teachingMethodUsed: meta.teachingMethodUsed || prepared.preferredMethod,
          keyTerms: meta.keyTerms,
          analogy: meta.analogy,
          workedExample: meta.workedExample,
          mathTutorBreakdown: meta.mathTutorBreakdown,
          visualSpec: meta.visualSpec,
          checkQuestion: meta.checkQuestion,
          recommendedChallenge: meta.recommendedChallenge,
          blackNotebookDraft: meta.blackNotebookDraft,
          blueNotebookDraft: meta.blueNotebookDraft,
          suggestedActionKeys: meta.suggestedActionKeys,
          groundingSources: groundingSources.length > 0 ? groundingSources : undefined,
          sourceDocumentUsed: prepared.sourceDocumentUsed,
          attachmentsProcessed: prepared.attachmentNotes.length > 0 ? prepared.attachmentNotes : undefined,
          autoModeSelected: Boolean(prepared.inferred),
          autoModeReason: prepared.autoModeReason,
          suggestThreeStageLesson: prepared.suggestThreeStageLesson,
          inlineVisuals:
            Array.isArray(meta.inlineVisuals) && meta.inlineVisuals.length > 0
              ? meta.inlineVisuals
              : inferredEnhNs.inlineVisuals,
          writingExercise: meta.writingExercise || inferredEnhNs.writingExercise,
          actionLaunchers:
            Array.isArray(meta.actionLaunchers) && meta.actionLaunchers.length > 0
              ? meta.actionLaunchers
              : inferredEnhNs.actionLaunchers,
          usedLocalFallback: false,
        };
      }

      // Persist turn to conversation history when requested
      let savedConversationId = prepared.conversationId;
      let savedConversationTitle: string | undefined;
      let savedAssistantMessageId: string | undefined;
      if (prepared.persistConversation) {
        const nowIso = new Date().toISOString();
        const userMsgRecord: AstraChatMessage = {
          id: `u_${Date.now()}`,
          role: 'user',
          text: prepared.userMessage,
          createdAt: nowIso,
          depthMode: prepared.depthMode,
          attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
        };
        const updatedTried = Array.from(new Set([...prepared.triedMethods, reply.teachingMethodUsed]));
        savedAssistantMessageId = `a_${Date.now() + 1}`;
        const assistantMsgRecord: AstraChatMessage = {
          id: savedAssistantMessageId,
          role: 'assistant',
          text: reply.replyText,
          createdAt: nowIso,
          promptTopic: prepared.userMessage,
          depthMode: prepared.depthMode,
          reply,
          triedMethods: updatedTried,
        };
        const saved = await appendAstraConversationMessages({
          conversationId: prepared.conversationId,
          depthMode: prepared.depthMode,
          lastSection: prepared.evidenceSnapshot?.activeSection || prepared.activeSection,
          userMessage: userMsgRecord,
          assistantMessage: assistantMsgRecord,
        });
        savedConversationId = saved.id;
        savedConversationTitle = saved.title;
      }

      res.json({
        ...reply,
        conversationId: savedConversationId,
        conversationTitle: savedConversationTitle,
        assistantMessageId: savedAssistantMessageId,
        attachments: prepared.attachmentMeta.length > 0 ? prepared.attachmentMeta : undefined,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // A6b. Three-Stage Interactive Lesson Kit Generator (Story/Understand -> Flashcards/Memorize -> Exam/Apply)
  app.post('/api/astra/lesson-kit', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Live 3-stage lessons require server AI credentials.',
        });
        return;
      }

      const { topic, contextText, documentId, sourceLabel } = (req.body ?? {}) as {
        topic?: string;
        contextText?: string;
        documentId?: string;
        sourceLabel?: string;
      };

      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 200) : '';
      const cleanContext = typeof contextText === 'string' ? contextText.trim().slice(0, 12000) : '';

      if (!cleanTopic && !cleanContext && !documentId) {
        res.status(400).json({ error: 'Provide a topic, study text, or document to build a 3-stage lesson.' });
        return;
      }

      let docExcerpt = '';
      let resolvedSourceLabel = sourceLabel?.trim() || undefined;
      if (documentId) {
        const docs = await listStudyDocuments();
        const doc = docs.find((d) => d.id === documentId);
        if (doc) {
          resolvedSourceLabel = resolvedSourceLabel || doc.originalName;
          const hits = cleanTopic
            ? retrieveRelevantPassages([doc], cleanTopic, 5)
            : [];
          docExcerpt =
            hits.length > 0
              ? hits.map((h) => `[${h.pageOrSlide} · ${h.heading}] ${h.excerpt}`).join('\n\n')
              : doc.chunks
                  .slice(0, 4)
                  .map((c) => `[${c.pageOrSlide} · ${c.heading}] ${c.text.slice(0, 1200)}`)
                  .join('\n\n');
        }
      }

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: [
              `Build a complete, accurate 3-Stage Interactive Lesson Kit for this topic or study material.`,
              `TOPIC: ${cleanTopic || 'Core concepts from the provided material'}`,
              resolvedSourceLabel ? `SOURCE: ${resolvedSourceLabel}` : '',
              cleanContext ? `\n--- LESSON CONTEXT ---\n${cleanContext}` : '',
              docExcerpt ? `\n--- STUDY VAULT EXCERPTS ---\n${docExcerpt}` : '',
            ]
              .filter(Boolean)
              .join('\n'),
            config: {
              systemInstruction: `You are Astra, an elite AI tutor building a Three-Stage Interactive Lesson Kit.
Requirements:
- STAGE 1 (STORY / UNDERSTAND): Teach from the beginning. Start with a plain-language core idea, a memorable relatable story or real-world analogy, technical definitions introduced *after* the intuitive explanation, why the concept matters, an optional step-by-step worked walkthrough (showing calculations or line-by-line code when relevant), and a crisp visual diagram (flow/hierarchy/comparison/cycle with 3–5 clear nodes).
- STAGE 2 (FLASHCARDS / MEMORIZE): Generate exactly 5 concise, high-value Q&A active-recall flashcards covering the core facts, definitions, formulas, or distinctions. Keep each answer focused and memorable, with a helpful short hint and conceptTag.
- STAGE 3 (EXAM / APPLY): Generate exactly 5 realistic exam-style questions spanning varied formats: include multiple_choice (4 options + correctIndex), true_false (options ["True","False"] + correctIndex), fill_in_blank (acceptedAnswers array), scenario (4 options + correctIndex), and problem_solving (acceptedAnswers or sampleSolution). Every question MUST include explanationCorrect, explanationIncorrect, and exact misconception diagnosis.
- Never invent false facts or claim the student has mastered anything. Recommend one specific next thing to study.`,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              subject: { type: Type.STRING },
              stage1: {
                type: Type.OBJECT,
                properties: {
                  plainIdea: { type: Type.STRING },
                  storyAnalogy: { type: Type.STRING },
                  definitions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        term: { type: Type.STRING },
                        meaning: { type: Type.STRING },
                      },
                      required: ['term', 'meaning'],
                    },
                  },
                  whyItMatters: { type: Type.STRING },
                  workedWalkthrough: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                      result: { type: Type.STRING },
                    },
                    required: ['title', 'steps', 'result'],
                  },
                  visualSpec: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      diagram: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          kind: { type: Type.STRING, enum: ['flow', 'hierarchy', 'comparison', 'cycle'] },
                          nodes: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                id: { type: Type.STRING },
                                label: { type: Type.STRING },
                                detail: { type: Type.STRING },
                              },
                              required: ['id', 'label', 'detail'],
                            },
                          },
                          edges: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                from: { type: Type.STRING },
                                to: { type: Type.STRING },
                                label: { type: Type.STRING },
                              },
                              required: ['from', 'to'],
                            },
                          },
                        },
                        required: ['title', 'kind', 'nodes'],
                      },
                    },
                    required: ['title'],
                  },
                },
                required: ['plainIdea', 'storyAnalogy', 'definitions', 'whyItMatters'],
              },
              stage2Flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    hint: { type: Type.STRING },
                    conceptTag: { type: Type.STRING },
                  },
                  required: ['front', 'back', 'conceptTag'],
                },
              },
              stage3Questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    format: {
                      type: Type.STRING,
                      enum: ['multiple_choice', 'true_false', 'fill_in_blank', 'problem_solving', 'scenario'],
                    },
                    conceptTag: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                    sampleSolution: { type: Type.STRING },
                    explanationCorrect: { type: Type.STRING },
                    explanationIncorrect: { type: Type.STRING },
                    misconception: { type: Type.STRING },
                  },
                  required: ['format', 'conceptTag', 'prompt', 'explanationCorrect', 'explanationIncorrect', 'misconception'],
                },
              },
              studyNextRecommendation: { type: Type.STRING },
            },
            required: ['topic', 'subject', 'stage1', 'stage2Flashcards', 'stage3Questions', 'studyNextRecommendation'],
          },
        },
      }),
        { timeoutMs: 38_000, maxRetries: 1, label: '3-stage lesson builder' }
      );

      const rawText = response.text ?? '';
      const parsed = parseJsonLoose<Record<string, unknown>>(rawText);
      if (!parsed || !parsed.stage1) {
        res.status(502).json({ error: 'Astra received an incomplete 3-stage lesson response. Please retry.' });
        return;
      }

      const kitId = `kit_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const rawCards = Array.isArray(parsed.stage2Flashcards) ? parsed.stage2Flashcards : [];
      const rawQuestions = Array.isArray(parsed.stage3Questions) ? parsed.stage3Questions : [];

      const lessonKit = {
        id: kitId,
        topic: String(parsed.topic || cleanTopic || 'Interactive Lesson'),
        subject: String(parsed.subject || 'General Study'),
        sourceLabel: resolvedSourceLabel,
        stage1: parsed.stage1,
        stage2Flashcards: rawCards.map((c, idx) => {
          const card = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
          return {
            id: String(card.id || `${kitId}_fc_${idx + 1}`),
            front: String(card.front || 'Key concept?'),
            back: String(card.back || ''),
            hint: card.hint ? String(card.hint) : undefined,
            conceptTag: String(card.conceptTag || 'Core Concept'),
          };
        }),
        stage3Questions: rawQuestions.map((q, idx) => {
          const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
          const fmt = String(item.format || 'multiple_choice');
          const validFormats = ['multiple_choice', 'true_false', 'fill_in_blank', 'problem_solving', 'scenario'];
          const safeFormat = validFormats.includes(fmt) ? fmt : 'multiple_choice';
          const opts = Array.isArray(item.options)
            ? item.options.map((o) => String(o ?? '').trim()).filter(Boolean)
            : safeFormat === 'true_false'
            ? ['True', 'False']
            : undefined;
          let correctIdx = typeof item.correctIndex === 'number' ? item.correctIndex : undefined;
          if (opts && (correctIdx === undefined || correctIdx < 0 || correctIdx >= opts.length)) {
            correctIdx = 0;
          }
          return {
            id: String(item.id || `${kitId}_q_${idx + 1}`),
            format: safeFormat,
            conceptTag: String(item.conceptTag || 'Core Concept'),
            prompt: String(item.prompt || ''),
            options: opts,
            correctIndex: opts ? correctIdx : undefined,
            acceptedAnswers: Array.isArray(item.acceptedAnswers)
              ? item.acceptedAnswers.map((a) => String(a ?? '').trim()).filter(Boolean)
              : undefined,
            sampleSolution: item.sampleSolution ? String(item.sampleSolution) : undefined,
            explanationCorrect: String(item.explanationCorrect || ''),
            explanationIncorrect: String(item.explanationIncorrect || ''),
            misconception: String(item.misconception || 'Review the foundational definition from Stage 1.'),
          };
        }),
        studyNextRecommendation: String(
          parsed.studyNextRecommendation || 'Review any missed concepts in Stage 2 flashcards before attempting a fresh variation.'
        ),
        createdAt: new Date().toISOString(),
      };

      res.json({ lessonKit });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // A7. Credible Grounded Research Finder (uses Google Search grounding — NEVER fabricates URLs or presents rumors/leaks as official)
  app.post('/api/astra/research', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Grounded research search requires server AI credentials.',
        });
        return;
      }

      const body = req.body as {
        query?: string;
        focusType?: 'official_exams' | 'books_pdfs' | 'courses' | 'universities_scholarships' | 'all';
        evidenceSnapshot?: AstraStudentEvidenceSnapshot;
      };

      const query = body?.query?.trim();
      if (!query) {
        res.status(400).json({ error: 'Enter a topic, exam, textbook, or opportunity to research.' });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const focusLabel = body.focusType || 'all';

      const prompt = `Search the live web using Google Search to recommend legitimate, credible, publicly available study resources for:
QUERY: "${query}"
FOCUS FILTER: ${focusLabel}
STUDENT GOALS: Intended majors: ${(body.evidenceSnapshot?.intendedMajors ?? []).join(', ') || 'General'}; Target countries: ${(body.evidenceSnapshot?.targetCountries ?? []).join(', ') || 'Global'}.

STRICT CREDIBILITY RULES:
1. Prefer credible original primary sources (e.g., College Board, Khan Academy, British Council, Cambridge Assessment, MIT OpenCourseWare, OpenStax, university admissions portals, DAAD, EduCanada, official scholarship boards).
2. NEVER recommend leaked exam papers, confidential test banks, pirated copyrighted books, rumors, or unverified forum claims as official guidance.
3. Explicitly label every resource's pricing ("Free", "Paid", or "Freemium") and exact access restrictions or costs.
4. Explicitly distinguish source classification: "Official", "Independent Advice", or "Student Experience".
5. Include the publication date or verification date (${today}).
6. Return 3 to 5 resources inside a strict JSON block wrapped in \`\`\`json ... \`\`\` with this exact structure:
{
  "summary": "2-sentence practical mentor overview without filler",
  "resources": [
    {
      "title": "...",
      "url": "https://...",
      "provider": "...",
      "pricing": "Free" | "Paid" | "Freemium",
      "accessNotes": "e.g., Free public PDF / Requires free account / Paid subscription ($X/mo)",
      "sourceClassification": "Official" | "Independent Advice" | "Student Experience",
      "publicationOrVerificationDate": "YYYY-MM-DD or publication year + verified ${today}",
      "summary": "What this resource contains",
      "whyRelevant": "How it helps the student's specific goal"
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const rawText = response.text ?? '';
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: { title: string; url: string }[] = [];
      const seenUrls = new Set<string>();

      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !seenUrls.has(uri)) {
          seenUrls.add(uri);
          groundingSources.push({
            title: title || uri,
            url: uri,
          });
        }
      }

      const parsed = parseJsonLoose<{
        summary?: string;
        resources?: AstraResearchResource[];
      }>(rawText);

      let resources: AstraResearchResource[] = Array.isArray(parsed?.resources)
        ? parsed.resources
            .filter((r) => r && typeof r.title === 'string' && typeof r.url === 'string' && r.url.startsWith('http'))
            .map((r) => ({
              title: r.title,
              url: r.url,
              provider: r.provider || 'Verified Web Source',
              pricing: r.pricing === 'Paid' || r.pricing === 'Freemium' ? r.pricing : 'Free',
              accessNotes: r.accessNotes || 'Verify current access terms on the source page.',
              sourceClassification:
                r.sourceClassification === 'Official' ||
                r.sourceClassification === 'Student Experience'
                  ? r.sourceClassification
                  : 'Independent Advice',
              publicationOrVerificationDate: r.publicationOrVerificationDate || `Verified ${today}`,
              summary: r.summary || '',
              whyRelevant: r.whyRelevant || '',
            }))
        : [];

      // If model prose didn't yield structured items but Google Search returned real grounding chunks, surface those grounded links cleanly
      if (resources.length === 0 && groundingSources.length > 0) {
        resources = groundingSources.slice(0, 5).map((g) => ({
          title: g.title,
          url: g.url,
          provider: new URL(g.url).hostname.replace(/^www\./, ''),
          pricing: 'Free',
          accessNotes: 'Check source page for free vs. paid access requirements.',
          sourceClassification:
            /\.(edu|gov|org)$/i.test(new URL(g.url).hostname) ? 'Official' : 'Independent Advice',
          publicationOrVerificationDate: `Verified ${today}`,
          summary: 'Grounded web source returned by live Google Search verification.',
          whyRelevant: `Directly relevant to your query "${query}".`,
        }));
      }

      res.json({
        summary:
          parsed?.summary ||
          `Verified ${resources.length} credible public resources for "${query}" on ${today}.`,
        verifiedDate: today,
        resources,
        groundingSources,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // A8. Spaced Retrieval Unfamiliar Variation Challenge Generator
  app.post('/api/astra/retention/challenge', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const body = req.body as {
        topic?: string;
        subject?: string;
        previousPrompts?: string[];
      };
      if (!body?.topic?.trim()) {
        res.status(400).json({ error: 'Provide a topic for spaced retrieval variation.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a genuinely UNFAMILIAR real-world application question to test long-term spaced retention of:
TOPIC: ${body.topic}
SUBJECT: ${body.subject || 'Academic Study'}
AVOID REPEATING THESE PAST PROMPTS: ${(body.previousPrompts ?? []).join(' | ') || 'None'}

Make sure the student cannot rely on rote memorization — they must apply the concept in a fresh scenario or twist. Return strict JSON.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              variationLabel: { type: Type.STRING },
              prompt: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['variationLabel', 'prompt', 'options', 'correctIndex', 'explanation'],
          },
        },
      });

      const parsed = parseJsonLoose<{
        variationLabel: string;
        prompt: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>(response.text ?? '');

      if (!parsed || !parsed.prompt || !Array.isArray(parsed.options)) {
        res.status(502).json({ error: 'Could not generate spaced retrieval variation. Please retry.' });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // A9. Astra Voice Teaching TTS (uses gemini-3.8-flash-lite-tts via dedicated v1beta client)
  app.post('/api/astra/tts', async (req, res) => {
    try {
      const ttsAi = getTtsGeminiClient();
      if (!ttsAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server for Astra voice synthesis.',
        });
        return;
      }

      const body = req.body as { text?: string };
      const text = (body?.text ?? '').trim().slice(0, 1200);
      if (!text) {
        res.status(400).json({ error: 'Provide text for Astra to speak.' });
        return;
      }

      const response = await callGeminiWithRetry(
        () =>
          ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text,
                    speechMetadata: {
                      style: 'Warm, sharp, clear, encouraging personal academic mentor',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
        { timeoutMs: 20_000, maxRetries: 0, label: 'Astra voice synthesis' }
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Voice model returned no audio data.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // ESSAY STUDIO — Upload & Extract Essay / Application Document (PDF, DOCX, TXT, MD)
  app.post('/api/essay/upload-document', (req, res) => {
    uploadMiddleware.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        const message =
          uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
            ? `File exceeds the 15 MB upload limit.`
            : uploadErr instanceof Error
            ? uploadErr.message
            : 'Document upload failed.';
        res.status(400).json({ error: message });
        return;
      }

      try {
        const file = req.file;
        if (!file || !file.buffer || file.size === 0) {
          res.status(400).json({ error: 'Please select a non-empty document (.pdf, .docx, .txt, or .md).' });
          return;
        }

        const safeName = path.basename(file.originalname || 'uploaded_essay.txt').slice(0, 180);
        const category = classifyFileCategory(safeName, file.mimetype);
        if (!category || !['pdf', 'docx', 'text'].includes(category)) {
          res.status(400).json({
            error: 'Unsupported essay document format. Upload a .pdf, .docx, .txt, or .md file.',
          });
          return;
        }

        const ai = createGeminiClient();
        const extracted = await extractStudyDocumentContent({
          buffer: file.buffer,
          originalName: safeName,
          mimeType: file.mimetype,
          category,
          ai,
        });

        const joinedText = extracted.chunks
          .map((c) => c.text.trim())
          .filter(Boolean)
          .join('\n\n')
          .trim();

        if (!joinedText) {
          res.status(422).json({
            error: 'No readable text could be extracted from this file. Try uploading a text-based PDF, DOCX, TXT, or Markdown file.',
          });
          return;
        }

        const words = joinedText.split(/\s+/).filter(Boolean).length;
        res.json({
          fileName: safeName,
          extractedText: joinedText,
          wordCount: words,
          pageCount: extracted.pageOrSectionCount,
          extractionMethod: extracted.processingNotes,
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    });
  });

  // ESSAY STUDIO — Deep Writing Analysis & Section-by-Section Final Read (Gemini 4 Hydrogen)
  app.post('/api/essay/analyze', async (req, res) => {
    try {
      const {
        title,
        category,
        prompt,
        targetUniversity,
        wordLimit,
        content,
        mode,
      } = req.body as {
        title?: string;
        category?: string;
        prompt?: string;
        targetUniversity?: string;
        wordLimit?: number | null;
        content?: string;
        mode?: 'deep_analysis' | 'final_read';
      };

      const cleanedContent = typeof content === 'string' ? content.trim() : '';
      if (cleanedContent.length < 40) {
        res.status(400).json({
          error: 'Please write or upload at least 40 characters before running a Deep Essay Analysis or Final Read.',
        });
        return;
      }
      if (cleanedContent.length > 40000) {
        res.status(400).json({
          error: 'Document exceeds the 40,000-character review limit. Split very long manuscripts into sections.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI Deep Review is currently unavailable because GEMINI_API_KEY is not configured on the server. You can still run Local Structural & Style Diagnostics immediately.',
        });
        return;
      }

      const paragraphs = cleanedContent
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      const numberedParagraphs = paragraphs
        .map((p, idx) => `[Paragraph ${idx + 1}]\n${p}`)
        .join('\n\n');

      const reviewMode = mode === 'final_read' ? 'final_read' : 'deep_analysis';
      const systemInstruction = [
        'You are a serious, encouraging university admissions writing mentor and rhetoric coach.',
        'NEVER rewrite the student’s entire essay or replace their authentic voice.',
        'Your job is to diagnose real writing weaknesses in the actual text and teach the student how to improve their own draft.',
        'Evaluate ALL 10 areas honestly:',
        '1) Grammar & punctuation errors',
        '2) Sentence structure & clarity',
        '3) Vocabulary & word choice',
        '4) Repetition & unnecessary wording',
        '5) Weak introductions & conclusions',
        '6) Paragraph organization & transitions',
        '7) Missing explanations & unsupported claims',
        '8) Unclear examples & insufficient detail',
        '9) Authenticity, personal voice & reflection',
        '10) Responsiveness to the actual prompt',
        'CRITICAL RULES:',
        '- Every finding MUST quote an EXACT verbatim sentence or phrase from the provided text in `excerpt` (copy characters verbatim from the essay).',
        '- Keep every explanation concise, concrete, and easy to scan (1–3 short sentences per field — NEVER write giant walls of text).',
        '- Never invent fake quotes or hallucinate content not present in the essay.',
        '- Provide ONE concrete example revision (`exampleRevision`) clearly framed as an illustration, plus ONE transferable `writingRule` the student can apply in future essays.',
        '- Classify severity strictly as `important` (meaning, structure, clarity, prompt alignment, major grammar) or `minor` (wording polish, slight repetition, punctuation nuance).',
        '- Score each of the 8 dimensions fairly on a 0–10 integer/half-step scale grounded strictly in the draft provided.',
      ].join('\n');

      const userPrompt = [
        `Review Mode: ${reviewMode === 'final_read' ? 'FINAL READ (Section-by-Section Pre-Submission Inspection)' : 'DEEP ESSAY ANALYSIS'}`,
        `Document Title: ${String(title || 'Untitled Draft').slice(0, 160)}`,
        `Document Type: ${String(category || 'Personal Statement').slice(0, 80)}`,
        prompt ? `Actual Essay Prompt / Question: ${String(prompt).slice(0, 600)}` : 'Actual Essay Prompt / Question: (None provided — evaluate internal focus and thesis clarity)',
        targetUniversity ? `Target University / Institution: ${String(targetUniversity).slice(0, 120)}` : '',
        wordLimit ? `Target Word Limit: ${wordLimit} words` : '',
        `Paragraph Count: ${paragraphs.length}`,
        '',
        'STUDENT MANUSCRIPT (NUMBERED BY PARAGRAPH):',
        numberedParagraphs,
        '',
        reviewMode === 'final_read'
          ? 'Inspect EVERY paragraph one by one in `sectionReviews` (matching Paragraph 1..N in order) and also populate the 8 `dimensions` and `findings` with the most important and minor issues to resolve.'
          : 'Populate all 8 `dimensions`, `strengths`, `revisionPriorities`, and 5–12 concrete `findings` spanning the most genuine weaknesses across the manuscript. Also include brief `sectionReviews` for each paragraph.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummary: {
                type: Type.STRING,
                description: 'Concise 2–3 sentence overall assessment grounded strictly in the draft.',
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3–4 short, specific strengths observed in the actual writing.',
              },
              revisionPriorities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3–5 concrete, prioritized next editing steps for the student.',
              },
              dimensions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: {
                      type: Type.STRING,
                      description:
                        'One of: prompt_response, grammar_punctuation, sentence_clarity, vocabulary_choice, concision_repetition, organization_transitions, evidence_specificity, voice_reflection',
                    },
                    label: { type: Type.STRING },
                    score: { type: Type.NUMBER, description: 'Score from 0 to 10' },
                    rationale: {
                      type: Type.STRING,
                      description: '1–2 short sentences explaining the score based on actual passages.',
                    },
                  },
                },
              },
              findings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      description:
                        'One of: grammar_punctuation, sentence_clarity, vocabulary_choice, repetition_wordiness, intro_conclusion, organization_transitions, unsupported_claim, unclear_example, voice_reflection, prompt_alignment',
                    },
                    severity: { type: Type.STRING, description: 'important or minor' },
                    paragraphIndex: { type: Type.INTEGER, description: '1-indexed paragraph number' },
                    excerpt: {
                      type: Type.STRING,
                      description: 'Exact verbatim sentence or phrase copied from the essay.',
                    },
                    whatIsWrong: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    howToImprove: { type: Type.STRING },
                    exampleRevision: { type: Type.STRING },
                    writingRule: { type: Type.STRING },
                    learningPathway: {
                      type: Type.STRING,
                      description: 'english_literature or essay_writing',
                    },
                  },
                },
              },
              sectionReviews: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sectionIndex: { type: Type.INTEGER },
                    roleLabel: { type: Type.STRING },
                    summary: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({
        scoringMethodId: 'essay_rubric_v1_ai',
        scoringMethodLabel: 'Gemini Deep Writing Rubric v1 (0–10)',
        analysis: parsed,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // K1. Khan Academy-Style Course Generator (supports PDF, PPTX, DOCX, images, pasted text, or manual topic)
  app.post('/api/khan/generate-course', (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      astraUploadMiddleware.array('files', 3)(req, res, (uploadErr) => {
        if (uploadErr) {
          const msg =
            uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
              ? 'Each study file must be 10 MB or smaller.'
              : uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_COUNT'
              ? 'You can upload up to 3 study files at a time.'
              : uploadErr instanceof Error
              ? uploadErr.message
              : 'File upload failed.';
          res.status(400).json({ error: msg });
          return;
        }
        next();
      });
      return;
    }
    next();
  }, async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Course generation requires server AI credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawTitle = typeof body.topic === 'string' ? body.topic.trim() : '';
      const rawSubject = typeof body.subject === 'string' ? body.subject.trim() : 'math';
      const rawLevel = typeof body.levelLabel === 'string' ? body.levelLabel.trim() : 'Beginner to Proficient';
      const rawPasted = typeof body.pastedText === 'string' ? body.pastedText.trim() : '';
      const files = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : [];

      const validSubjects = new Set(['math', 'physics', 'cs', 'languages', 'science', 'humanities']);
      const subject = validSubjects.has(rawSubject) ? rawSubject : 'math';

      if (!rawTitle && !rawPasted && files.length === 0) {
        res.status(400).json({
          error: 'Please enter a topic, paste study material, or upload at least one study file (PDF, PPTX, DOCX, image, or text).',
        });
        return;
      }

      const sourceParts: string[] = [];
      const sourceLabels: string[] = [];
      const inlineImageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];

      if (rawPasted) {
        sourceParts.push(`PASTED STUDY MATERIAL:\n${rawPasted.slice(0, 18_000)}`);
        sourceLabels.push('Pasted notes');
      }

      for (const file of files.slice(0, 3)) {
        const safeName = path.basename(file.originalname || 'study-file').slice(0, 120);
        const mime = (file.mimetype || 'application/octet-stream').toLowerCase();
        const ext = path.extname(safeName).toLowerCase();
        const isImage =
          mime.startsWith('image/') ||
          ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext);

        if (isImage) {
          const normalizedMime = mime.startsWith('image/') ? mime : ext === '.png' ? 'image/png' : 'image/jpeg';
          inlineImageParts.push({
            inlineData: {
              mimeType: normalizedMime,
              data: file.buffer.toString('base64'),
            },
          });
          sourceLabels.push(safeName);
          continue;
        }

        const category = classifyFileCategory(safeName, mime);
        if (category === 'pdf' || category === 'docx' || category === 'pptx') {
          try {
            const extracted = await extractStudyDocumentContent({
              buffer: file.buffer,
              originalName: safeName,
              mimeType: mime,
              category,
              ai,
            });
            const joined = extracted.chunks
              .map((c) => `[${c.pageOrSlide}] ${c.text}`)
              .join('\n\n')
              .slice(0, 14_000);
            if (joined.trim()) {
              sourceParts.push(`UPLOADED ${category.toUpperCase()} (${safeName}):\n${joined}`);
              sourceLabels.push(safeName);
            }
          } catch (extractErr) {
            res.status(422).json({
              error: `Could not read "${safeName}". Please make sure it is a valid, unencrypted ${category.toUpperCase()} file or paste the key text instead.`,
            });
            return;
          }
        } else {
          const utfText = file.buffer.toString('utf8').slice(0, 14_000).trim();
          if (utfText) {
            sourceParts.push(`UPLOADED FILE (${safeName}):\n${utfText}`);
            sourceLabels.push(safeName);
          }
        }
      }

      const subjectAdaptationKind =
        subject === 'physics'
          ? 'experiment'
          : subject === 'cs'
          ? 'code_block'
          : subject === 'languages'
          ? 'language_drill'
          : subject === 'humanities'
          ? 'primary_source'
          : 'formula_card';

      const promptText = `You are a world-class Khan Academy curriculum architect and educator.
Analyze the student's topic and/or uploaded study material FIRST, identify prerequisites, and build a structured mastery course.

TARGET TOPIC: ${rawTitle || 'Infer the core topic from the uploaded study material'}
SUBJECT: ${subject}
LEVEL: ${rawLevel}
SOURCE MATERIAL:
${sourceParts.length > 0 ? sourceParts.join('\n\n---\n\n') : '(No external document provided; teach the requested topic from absolute zero.)'}

STRICT PEDAGOGICAL RULES:
1. Build 1 cohesive Unit containing EXACTLY 3 small, focused Lessons ordered from beginner foundations to application.
2. Every Lesson MUST teach strictly ONE main concept. Never combine unrelated topics in one lesson.
3. For math/physics/science formulas, write clean LaTeX wrapped in $...$ (inline) or $$...$$ (block). Remember valid JSON string escaping (double backslashes like \\\\frac, \\\\ln, \\\\cdot, \\\\to).
4. Inside EVERY Lesson include ALL 4 mandatory stages:
   - stage1Intro: Learn from ZERO. Plain language hookQuestion, plainExplanation, whyItExists, realWorldAnalogy, prerequisiteConnection, 2-4 definitions (term, optional symbol, meaning), subjectAdaptation (kind: "${subjectAdaptationKind}", label, content, note), and a 3-4 node diagram (kind: "flow" | "comparison" | "hierarchy").
   - stage2Examples: EXACTLY 2 worked examples — first with difficulty "Basic", second with difficulty "Intermediate". Break EVERY calculation/reasoning step separately with an explicit "whyNecessary" explanation for WHY that step is needed.
   - stage3Practice: EXACTLY 3 interactive guided practice questions testing ONLY this lesson's single concept. Include progressive hints (2-3 hints per question, from nudge to near-solution), explanationCorrect, explanationIncorrect, and misconception. Mix formats from multiple_choice, true_false, fill_in_blank.
   - stage4MasteryCheck: EXACTLY 4 assessment questions (NO hints) testing ONLY this lesson's single concept. Use multiple_choice (4 options) or true_false (["True","False"]) or fill_in_blank (acceptedAnswers array).
5. Build a unitExam with EXACTLY 8 mixed-format questions spanning ALL 3 lessons (set each question's lessonIndex to 0, 1, or 2 so every lesson is tested). Include multiple_choice, true_false, and fill_in_blank questions.
6. Every multiple_choice question must have exactly 4 plausible options and a valid 0-based correctIndex. Every true_false question must have options ["True","False"] and correctIndex 0 or 1. Every fill_in_blank question must have at least 1 short acceptedAnswer in acceptedAnswers.
7. Return STRICT valid JSON only matching the schema.`;

      const contents: Array<Record<string, unknown>> = [
        ...inlineImageParts,
        { text: promptText },
      ];

      const questionSchema = {
        type: Type.OBJECT,
        required: ['format', 'conceptTag', 'prompt', 'explanationCorrect', 'explanationIncorrect', 'misconception'],
        properties: {
          format: { type: Type.STRING, enum: ['multiple_choice', 'true_false', 'fill_in_blank'] },
          lessonIndex: { type: Type.INTEGER },
          conceptTag: { type: Type.STRING },
          prompt: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
          hints: { type: Type.ARRAY, items: { type: Type.STRING } },
          explanationCorrect: { type: Type.STRING },
          explanationIncorrect: { type: Type.STRING },
          misconception: { type: Type.STRING },
        },
      };

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: [{ role: 'user', parts: contents as never }],
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['title', 'description', 'prerequisites', 'unitTitle', 'unitSummary', 'prerequisiteSummary', 'lessons', 'unitExamTitle', 'unitExamQuestions'],
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
                  unitTitle: { type: Type.STRING },
                  unitSummary: { type: Type.STRING },
                  prerequisiteSummary: { type: Type.STRING },
                  lessons: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['title', 'singleConceptFocus', 'estimatedMinutes', 'stage1Intro', 'stage2Examples', 'stage3Practice', 'stage4MasteryCheck'],
                      properties: {
                        title: { type: Type.STRING },
                        singleConceptFocus: { type: Type.STRING },
                        estimatedMinutes: { type: Type.INTEGER },
                        stage1Intro: {
                          type: Type.OBJECT,
                          required: ['hookQuestion', 'plainExplanation', 'whyItExists', 'realWorldAnalogy', 'prerequisiteConnection', 'definitions', 'subjectAdaptation', 'diagram'],
                          properties: {
                            hookQuestion: { type: Type.STRING },
                            plainExplanation: { type: Type.STRING },
                            whyItExists: { type: Type.STRING },
                            realWorldAnalogy: { type: Type.STRING },
                            prerequisiteConnection: { type: Type.STRING },
                            definitions: {
                              type: Type.ARRAY,
                              items: {
                                type: Type.OBJECT,
                                required: ['term', 'meaning'],
                                properties: {
                                  term: { type: Type.STRING },
                                  symbol: { type: Type.STRING },
                                  meaning: { type: Type.STRING },
                                },
                              },
                            },
                            subjectAdaptation: {
                              type: Type.OBJECT,
                              required: ['label', 'kind', 'content', 'note'],
                              properties: {
                                label: { type: Type.STRING },
                                kind: { type: Type.STRING, enum: ['formula_card', 'experiment', 'code_block', 'language_drill', 'primary_source'] },
                                content: { type: Type.STRING },
                                note: { type: Type.STRING },
                              },
                            },
                            diagram: {
                              type: Type.OBJECT,
                              required: ['title', 'kind', 'nodes'],
                              properties: {
                                title: { type: Type.STRING },
                                kind: { type: Type.STRING, enum: ['flow', 'comparison', 'hierarchy'] },
                                nodes: {
                                  type: Type.ARRAY,
                                  items: {
                                    type: Type.OBJECT,
                                    required: ['id', 'label', 'sublabel'],
                                    properties: {
                                      id: { type: Type.STRING },
                                      label: { type: Type.STRING },
                                      sublabel: { type: Type.STRING },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        stage2Examples: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            required: ['difficulty', 'title', 'problem', 'steps', 'finalAnswer', 'keyTakeaway'],
                            properties: {
                              difficulty: { type: Type.STRING, enum: ['Basic', 'Intermediate'] },
                              title: { type: Type.STRING },
                              problem: { type: Type.STRING },
                              steps: {
                                type: Type.ARRAY,
                                items: {
                                  type: Type.OBJECT,
                                  required: ['stepNumber', 'expression', 'whyNecessary'],
                                  properties: {
                                    stepNumber: { type: Type.INTEGER },
                                    expression: { type: Type.STRING },
                                    whyNecessary: { type: Type.STRING },
                                  },
                                },
                              },
                              finalAnswer: { type: Type.STRING },
                              keyTakeaway: { type: Type.STRING },
                            },
                          },
                        },
                        stage3Practice: { type: Type.ARRAY, items: questionSchema },
                        stage4MasteryCheck: { type: Type.ARRAY, items: questionSchema },
                      },
                    },
                  },
                  unitExamTitle: { type: Type.STRING },
                  unitExamQuestions: { type: Type.ARRAY, items: questionSchema },
                },
              },
            },
          }),
        { timeoutMs: 48_000, maxRetries: 1, label: 'Khan course generation' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'The AI returned an incomplete course blueprint. Please retry once.',
        });
        return;
      }

      const rawLessons = Array.isArray(parsed.lessons) ? (parsed.lessons as Array<Record<string, unknown>>) : [];
      if (rawLessons.length === 0) {
        res.status(502).json({
          error: 'No valid lessons could be generated from this material. Try providing a clearer topic or more text.',
        });
        return;
      }

      const courseId = `khan_custom_${crypto.randomUUID().slice(0, 8)}`;
      const unitId = `${courseId}_u1`;

      const normalizeQuestion = (q: Record<string, unknown>, id: string, includeHints: boolean, lessonId?: string) => {
        const format =
          q.format === 'true_false' || q.format === 'fill_in_blank' ? q.format : 'multiple_choice';
        const options =
          format === 'true_false'
            ? ['True', 'False']
            : Array.isArray(q.options) && q.options.length > 0
            ? (q.options as unknown[]).map((o) => String(o)).slice(0, 4)
            : format === 'multiple_choice'
            ? ['Option A', 'Option B', 'Option C', 'Option D']
            : undefined;
        const maxIdx = options ? Math.max(0, options.length - 1) : 0;
        const rawIdx = typeof q.correctIndex === 'number' && Number.isFinite(q.correctIndex) ? q.correctIndex : 0;
        const correctIndex = options ? Math.max(0, Math.min(maxIdx, Math.round(rawIdx))) : undefined;
        const acceptedAnswers =
          format === 'fill_in_blank'
            ? Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length > 0
              ? (q.acceptedAnswers as unknown[]).map((a) => String(a).trim()).filter(Boolean)
              : []
            : undefined;

        const base = {
          id,
          format,
          ...(lessonId ? { lessonId } : {}),
          conceptTag: String(q.conceptTag || 'Core Concept'),
          prompt: String(q.prompt || '').trim(),
          ...(options ? { options, correctIndex } : {}),
          ...(acceptedAnswers ? { acceptedAnswers } : {}),
          explanationCorrect: String(q.explanationCorrect || 'Correct — you applied the concept accurately.'),
          explanationIncorrect: String(q.explanationIncorrect || 'Review the worked example steps and check your reasoning.'),
          misconception: String(q.misconception || 'Skipping a foundational step or misreading the question.'),
        };

        if (includeHints) {
          const hints = Array.isArray(q.hints)
            ? (q.hints as unknown[]).map((h) => String(h).trim()).filter(Boolean)
            : [];
          return {
            ...base,
            hints: hints.length > 0 ? hints : ['Identify the core rule from Stage 1.', 'Follow the Basic worked example step by step.'],
          };
        }
        return base;
      };

      const lessonIds: string[] = [];
      const lessons = rawLessons.slice(0, 5).map((l, idx) => {
        const lid = `${unitId}_l${idx + 1}`;
        lessonIds.push(lid);
        const s1 = (l.stage1Intro ?? {}) as Record<string, unknown>;
        const rawExamples = Array.isArray(l.stage2Examples) ? (l.stage2Examples as Array<Record<string, unknown>>) : [];
        const rawPractice = Array.isArray(l.stage3Practice) ? (l.stage3Practice as Array<Record<string, unknown>>) : [];
        const rawMastery = Array.isArray(l.stage4MasteryCheck) ? (l.stage4MasteryCheck as Array<Record<string, unknown>>) : [];
        const diag = s1.diagram as Record<string, unknown> | undefined;

        return {
          id: lid,
          order: idx + 1,
          title: String(l.title || `Lesson ${idx + 1}`).trim(),
          singleConceptFocus: String(l.singleConceptFocus || l.title || 'Core concept').trim(),
          estimatedMinutes: Math.max(5, Math.min(30, Number(l.estimatedMinutes) || 10)),
          stage1Intro: {
            hookQuestion: String(s1.hookQuestion || 'How does this concept work from first principles?'),
            plainExplanation: String(s1.plainExplanation || ''),
            whyItExists: String(s1.whyItExists || ''),
            realWorldAnalogy: String(s1.realWorldAnalogy || ''),
            prerequisiteConnection: String(s1.prerequisiteConnection || ''),
            definitions: Array.isArray(s1.definitions)
              ? (s1.definitions as Array<Record<string, unknown>>).map((d) => ({
                  term: String(d.term || ''),
                  ...(d.symbol ? { symbol: String(d.symbol) } : {}),
                  meaning: String(d.meaning || ''),
                }))
              : [],
            subjectAdaptation: s1.subjectAdaptation
              ? {
                  label: String((s1.subjectAdaptation as Record<string, unknown>).label || 'Core Reference'),
                  kind: String((s1.subjectAdaptation as Record<string, unknown>).kind || subjectAdaptationKind),
                  content: String((s1.subjectAdaptation as Record<string, unknown>).content || ''),
                  note: String((s1.subjectAdaptation as Record<string, unknown>).note || ''),
                }
              : undefined,
            diagram:
              diag && Array.isArray(diag.nodes) && diag.nodes.length > 0
                ? {
                    title: String(diag.title || 'Concept Flow'),
                    kind: diag.kind === 'comparison' || diag.kind === 'hierarchy' ? diag.kind : 'flow',
                    nodes: (diag.nodes as Array<Record<string, unknown>>).slice(0, 4).map((n, ni) => ({
                      id: String(n.id || `n${ni + 1}`),
                      label: String(n.label || ''),
                      sublabel: String(n.sublabel || n.detail || ''),
                    })),
                  }
                : undefined,
          },
          stage2Examples: rawExamples.slice(0, 3).map((ex, ei) => ({
            id: `${lid}_ex${ei + 1}`,
            difficulty: ex.difficulty === 'Intermediate' || ei >= 1 ? 'Intermediate' : 'Basic',
            title: String(ex.title || `Worked Example ${ei + 1}`),
            problem: String(ex.problem || ''),
            steps: Array.isArray(ex.steps)
              ? (ex.steps as Array<Record<string, unknown>>).map((st, si) => ({
                  stepNumber: Number(st.stepNumber) || si + 1,
                  expression: String(st.expression || ''),
                  whyNecessary: String(st.whyNecessary || ''),
                }))
              : [],
            finalAnswer: String(ex.finalAnswer || ''),
            keyTakeaway: String(ex.keyTakeaway || ''),
          })),
          stage3Practice: rawPractice
            .filter((q) => String(q.prompt || '').trim().length > 0)
            .slice(0, 5)
            .map((q, qi) => normalizeQuestion(q, `${lid}_p${qi + 1}`, true)),
          stage4MasteryCheck: rawMastery
            .filter((q) => String(q.prompt || '').trim().length > 0)
            .slice(0, 4)
            .map((q, qi) => normalizeQuestion(q, `${lid}_m${qi + 1}`, false)),
        };
      });

      const rawExamQuestions = Array.isArray(parsed.unitExamQuestions)
        ? (parsed.unitExamQuestions as Array<Record<string, unknown>>)
        : [];
      const unitExamQuestions = rawExamQuestions
        .filter((q) => String(q.prompt || '').trim().length > 0)
        .slice(0, 10)
        .map((q, qi) => {
          const rawLi = typeof q.lessonIndex === 'number' ? Math.round(q.lessonIndex) : qi % lessonIds.length;
          const mappedLessonId = lessonIds[Math.max(0, Math.min(lessonIds.length - 1, rawLi))];
          return normalizeQuestion(q, `${unitId}_exam_q${qi + 1}`, false, mappedLessonId);
        });

      const course = {
        id: courseId,
        title: String(parsed.title || rawTitle || 'Custom Mastery Course').trim(),
        subject,
        levelLabel: rawLevel,
        description: String(parsed.description || '').trim(),
        prerequisites: Array.isArray(parsed.prerequisites)
          ? (parsed.prerequisites as unknown[]).map((p) => String(p).trim()).filter(Boolean)
          : [],
        sourceLabel: sourceLabels.length > 0 ? sourceLabels.join(', ') : 'Topic curriculum',
        isCustom: true,
        createdAt: new Date().toISOString(),
        units: [
          {
            id: unitId,
            order: 1,
            title: String(parsed.unitTitle || 'Unit 1: Core Foundations').trim(),
            summary: String(parsed.unitSummary || '').trim(),
            prerequisiteSummary: String(parsed.prerequisiteSummary || '').trim(),
            lessons,
            unitExam: {
              id: `${unitId}_exam`,
              title: String(parsed.unitExamTitle || 'Unit 1 Mastery Examination').trim(),
              passingScoreRatio: 0.75,
              questions: unitExamQuestions,
            },
          },
        ],
      };

      res.json({ course });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // K2. Khan Academy-Style Targeted Remediation Practice Generator (when a student scores < 3/4 on Mastery Check)
  app.post('/api/khan/targeted-practice', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Targeted practice generation requires server AI credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const courseTitle = typeof body.courseTitle === 'string' ? body.courseTitle.trim() : '';
      const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle.trim() : '';
      const singleConceptFocus = typeof body.singleConceptFocus === 'string' ? body.singleConceptFocus.trim() : '';
      const weakConcepts = Array.isArray(body.weakConcepts)
        ? (body.weakConcepts as unknown[]).map((x) => String(x).trim()).filter(Boolean)
        : [];
      const missedPrompts = Array.isArray(body.missedPrompts)
        ? (body.missedPrompts as unknown[]).map((x) => String(x).trim()).filter(Boolean)
        : [];

      if (!lessonTitle && !singleConceptFocus) {
        res.status(400).json({ error: 'Lesson title or concept focus is required to generate targeted practice.' });
        return;
      }

      const prompt = `You are a patient Khan Academy-style tutor creating targeted remediation practice.
The student did NOT yet pass the Mastery Check for this single-concept lesson.

Course: ${courseTitle || 'Mastery Course'}
Lesson: ${lessonTitle}
Single Concept Focus: ${singleConceptFocus || lessonTitle}
Weak Concepts Identified: ${weakConcepts.length > 0 ? weakConcepts.join(', ') : 'Core steps of the concept'}
Previously Missed Prompts:
${missedPrompts.slice(0, 4).map((p, i) => `${i + 1}. ${p}`).join('\n') || '(Not provided)'}

Generate EXACTLY 3 BRAND-NEW guided practice questions targeting ONLY these weak concepts.
Do NOT repeat the exact missed questions verbatim — test the same skill with fresh numbers/examples so the student genuinely masters it.
Use clean LaTeX ($...$) for formulas (properly JSON-escaped with double backslashes).
Include 2-3 progressive hints per question, explanationCorrect, explanationIncorrect, and misconception.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['questions'],
                properties: {
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['format', 'conceptTag', 'prompt', 'hints', 'explanationCorrect', 'explanationIncorrect', 'misconception'],
                      properties: {
                        format: { type: Type.STRING, enum: ['multiple_choice', 'true_false', 'fill_in_blank'] },
                        conceptTag: { type: Type.STRING },
                        prompt: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctIndex: { type: Type.INTEGER },
                        acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                        hints: { type: Type.ARRAY, items: { type: Type.STRING } },
                        explanationCorrect: { type: Type.STRING },
                        explanationIncorrect: { type: Type.STRING },
                        misconception: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          }),
        { timeoutMs: 32_000, maxRetries: 1, label: 'Targeted remediation generation' }
      );

      let parsed: { questions?: Array<Record<string, unknown>> };
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as { questions?: Array<Record<string, unknown>> };
      } catch {
        res.status(502).json({ error: 'Could not parse generated remediation questions. Please retry.' });
        return;
      }

      const rawQs = Array.isArray(parsed.questions) ? parsed.questions : [];
      if (rawQs.length === 0) {
        res.status(502).json({ error: 'No targeted practice questions were generated. Please retry.' });
        return;
      }

      const stamp = Date.now();
      const questions = rawQs.slice(0, 3).map((q, idx) => {
        const format =
          q.format === 'true_false' || q.format === 'fill_in_blank' ? q.format : 'multiple_choice';
        const options =
          format === 'true_false'
            ? ['True', 'False']
            : Array.isArray(q.options) && q.options.length > 0
            ? (q.options as unknown[]).map((o) => String(o)).slice(0, 4)
            : format === 'multiple_choice'
            ? ['Option A', 'Option B', 'Option C', 'Option D']
            : undefined;
        const maxIdx = options ? Math.max(0, options.length - 1) : 0;
        const rawIdx = typeof q.correctIndex === 'number' && Number.isFinite(q.correctIndex) ? q.correctIndex : 0;
        const correctIndex = options ? Math.max(0, Math.min(maxIdx, Math.round(rawIdx))) : undefined;
        const acceptedAnswers =
          format === 'fill_in_blank'
            ? Array.isArray(q.acceptedAnswers)
              ? (q.acceptedAnswers as unknown[]).map((a) => String(a).trim()).filter(Boolean)
              : []
            : undefined;
        const hints = Array.isArray(q.hints)
          ? (q.hints as unknown[]).map((h) => String(h).trim()).filter(Boolean)
          : [];

        return {
          id: `rem_${stamp}_${idx + 1}`,
          format,
          conceptTag: String(q.conceptTag || weakConcepts[0] || 'Core Concept'),
          prompt: String(q.prompt || ''),
          ...(options ? { options, correctIndex } : {}),
          ...(acceptedAnswers ? { acceptedAnswers } : {}),
          hints: hints.length > 0 ? hints : ['Break the problem into smaller steps.', 'Check the Stage 2 worked example.'],
          explanationCorrect: String(q.explanationCorrect || 'Great work — you corrected that misconception.'),
          explanationIncorrect: String(q.explanationIncorrect || 'Compare each step against the hints above.'),
          misconception: String(q.misconception || 'Skipping a foundational rule.'),
        };
      });

      res.json({ questions });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // K3. IELTS Writing / Speaking AI Practice Feedback (explicitly distinguished from official examiner band scores)
  app.post('/api/khan/ielts-feedback', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI feedback requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const mode = typeof body.mode === 'string' ? body.mode.trim() : 'Task 1';
      const promptText = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const responseText = typeof body.responseText === 'string' ? body.responseText.trim() : '';

      if (responseText.length < 20) {
        res.status(400).json({ error: 'Please write or dictate at least 20 characters before requesting feedback.' });
        return;
      }

      const isSpeaking = mode.toLowerCase().includes('speaking');
      const criteriaNames = isSpeaking
        ? 'Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation (note: pronunciation cannot be audio-graded from text alone!)'
        : mode.toLowerCase().includes('task 1')
        ? 'Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy'
        : 'Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy';

      const evaluationPrompt = `You are a certified-style IELTS Academic tutor giving honest, constructive practice feedback.
Mode: ${mode}
Prompt: ${promptText.slice(0, 1200)}
Student Response (${responseText.split(/\s+/).length} words):
${responseText.slice(0, 4000)}

Evaluate honestly using these 4 criteria: ${criteriaNames}.
Be realistic — never flatter weak essays or invent inflated scores. If evaluating a speaking transcript without raw audio, state clearly inside the Pronunciation criterion note that audio intonation/stress cannot be scored from text alone.
Provide:
- estimatedBandRange (e.g. "6.0–6.5")
- criteria (4 items: name, scoreEstimate, note)
- strengths (2-3 concrete points)
- improvements (2-3 concrete, prioritized fixes)
- revisedSample (1 short upgraded sentence or short paragraph from the student's actual text)
- disclaimer: explicit one-sentence reminder that this is AI practice feedback, NOT an official IELTS examiner score.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: evaluationPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['estimatedBandRange', 'criteria', 'strengths', 'improvements', 'revisedSample', 'disclaimer'],
                properties: {
                  estimatedBandRange: { type: Type.STRING },
                  criteria: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['name', 'scoreEstimate', 'note'],
                      properties: {
                        name: { type: Type.STRING },
                        scoreEstimate: { type: Type.STRING },
                        note: { type: Type.STRING },
                      },
                    },
                  },
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  revisedSample: { type: Type.STRING },
                  disclaimer: { type: Type.STRING },
                },
              },
            },
          }),
        { timeoutMs: 32_000, maxRetries: 1, label: 'IELTS practice feedback' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse AI feedback. Please retry once.' });
        return;
      }

      res.json({
        feedback: {
          estimatedBandRange: String(parsed.estimatedBandRange || 'Practice'),
          criteria: Array.isArray(parsed.criteria) ? parsed.criteria.slice(0, 4) : [],
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).slice(0, 4) : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String).slice(0, 4) : [],
          revisedSample: String(parsed.revisedSample || ''),
          disclaimer:
            String(parsed.disclaimer || '').trim() ||
            'This is AI practice feedback based on published IELTS band descriptors — it is not an official IELTS examiner assessment.',
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // CS1. CS Entrance Exam Intelligent Tutor (Fast / Balanced / Deep + I Don't Understand re-teaching + Mistake Coaching)
  app.post('/api/cs-entrance/tutor', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI coaching requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const mode =
        body.mode === 'fast' || body.mode === 'deep' ? body.mode : 'balanced';
      const action = typeof body.action === 'string' ? body.action.trim() : 'ask';
      const examLabel = typeof body.examLabel === 'string' ? body.examLabel.trim() : 'CS Entrance Exam';
      const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle.trim() : '';
      const conceptTag = typeof body.conceptTag === 'string' ? body.conceptTag.trim() : '';
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      const studentAnswer = typeof body.studentAnswer === 'string' ? body.studentAnswer.trim() : '';
      const correctAnswer = typeof body.correctAnswer === 'string' ? body.correctAnswer.trim() : '';
      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
      const weakConcepts = Array.isArray(body.weakConcepts)
        ? body.weakConcepts.map(String).slice(0, 8)
        : [];
      const priorExplanation = typeof body.priorExplanation === 'string' ? body.priorExplanation.trim() : '';

      const modeInstruction =
        mode === 'fast'
          ? 'MODE: FAST. Give a crisp, direct answer (2–5 short sentences max) + the single decisive rule/step.'
          : mode === 'deep'
          ? 'MODE: DEEP LEARNING. Teach from absolute first principles with intuition, exact definitions, step-by-step derivation, proof rigor, an alternative solution method, hidden assumptions/pitfalls, and one short check-for-understanding question.'
          : 'MODE: BALANCED. Give a clear explanation in plain language, one concrete worked example/analogy, key pitfall to avoid, and one quick next step.';

      let taskDirective = `Answer the student's question clearly:\n${userMessage || question}`;
      if (action === 'i_dont_understand') {
        taskDirective = `The student clicked "I don't understand". DO NOT repeat the previous explanation or throw a harder question. Re-teach "${conceptTag || lessonTitle}" from a completely DIFFERENT, simpler angle using a concrete everyday analogy, tiny numbers, and zero unexplained jargon.${priorExplanation ? `\nPrevious explanation to AVOID repeating verbatim:\n${priorExplanation.slice(0, 600)}` : ''}`;
      } else if (action === 'explain_mistake') {
        taskDirective = `Diagnose the student's exact mistake and teach how to avoid it next time.\nOriginal question: ${question}\nStudent's submitted answer: ${studentAnswer || '(blank)'}\nCorrect answer: ${correctAnswer}\nExplain WHY the wrong answer happened, show the clean step-by-step path, and end with 1 mental habit to catch this error under exam time pressure.`;
      } else if (action === 'coach_proof') {
        taskDirective = `Coach the student's written reasoning/proof honestly (do NOT flatter weak logic).\nPrompt: ${question}\nStudent's reasoning:\n${studentAnswer}\nReference answer/idea: ${correctAnswer}\nIdentify: (1) what is valid, (2) any gap, hidden assumption, or illegal step, (3) how to upgrade it to full exam/interview rigor.`;
      } else if (action === 'recommend_next') {
        taskDirective = `Based on the student's current weak concepts (${weakConcepts.join(', ') || 'none recorded yet'}) and current exam (${examLabel}), recommend the single highest-leverage concept and study drill they should do next and why (be specific, no generic encouragement).`;
      }

      const systemPrompt = `You are an elite, patient, analytical university CS entrance-exam tutor (TMUA, Oxford MAT archive, Japan EJU Course 2, China CSCA).
Never act like a generic chatbot. Never invent fake scores or fake citations. Use clean inline LaTeX ($...$) or block math ($$...$$) when helpful.
Context: Exam=${examLabel} | Lesson=${lessonTitle || 'General'} | Concept=${conceptTag || 'Mathematical Reasoning'} | Recorded Weak Concepts=${weakConcepts.join(', ') || 'None yet'}.
${modeInstruction}

${taskDirective}`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: systemPrompt.slice(0, 7500),
            config: {
              thinkingConfig: {
                thinkingLevel: mode === 'deep' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
              },
            },
          }),
        { timeoutMs: mode === 'deep' ? 42_000 : 28_000, maxRetries: 1, label: 'CS Entrance Exam tutor' }
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'The tutor returned an empty reply. Please retry.' });
        return;
      }
      res.json({ reply: text, mode, action });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // CS2. Generate Targeted Similar Questions for Black Book Retests or Failed Quiz Concepts
  app.post('/api/cs-entrance/generate-similar', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Generating new questions requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const examLabel = typeof body.examLabel === 'string' ? body.examLabel.trim() : 'TMUA';
      const conceptTag = typeof body.conceptTag === 'string' ? body.conceptTag.trim() : 'Algebra & Logic';
      const sourceQuestion = typeof body.sourceQuestion === 'string' ? body.sourceQuestion.trim() : '';
      const count = Math.max(1, Math.min(3, Number(body.count) || 2));

      const prompt = `Create ${count} ORIGINAL, mathematically verified multiple-choice practice question(s) for ${examLabel} targeting the exact concept "${conceptTag}".
Do NOT reproduce any copyrighted past paper — write fresh, original problems with clean no-calculator arithmetic.
${sourceQuestion ? `Mirror the reasoning pattern (with new numbers/scenario) of:\n${sourceQuestion.slice(0, 800)}` : ''}
Double-check EVERY answer index (0-based, matching options[0..3]) and verify the calculation step by step so the solution is 100% mathematically sound. Use LaTeX $...$ with clean single backslashes inside strings.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['questions'],
                properties: {
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['prompt', 'options', 'correctIndex', 'hints', 'solutionSteps', 'correctAnswerDisplay', 'conceptTag'],
                      properties: {
                        prompt: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctIndex: { type: Type.INTEGER },
                        hints: { type: Type.ARRAY, items: { type: Type.STRING } },
                        solutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctAnswerDisplay: { type: Type.STRING },
                        conceptTag: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          }),
        { timeoutMs: 36_000, maxRetries: 1, label: 'CS Entrance similar question generator' }
      );

      let parsed: { questions?: Array<Record<string, unknown>> };
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as { questions?: Array<Record<string, unknown>> };
      } catch {
        res.status(502).json({ error: 'Could not parse generated questions. Please retry once.' });
        return;
      }

      const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
      const sanitized = rawList.slice(0, count).map((q, idx) => {
        const opts = Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : ['A', 'B', 'C', 'D'];
        const cIdx = Math.max(0, Math.min(opts.length - 1, Number(q.correctIndex) || 0));
        return {
          id: `ai-cs-${Date.now()}-${idx}`,
          format: 'mcq' as const,
          prompt: String(q.prompt || '').trim(),
          options: opts,
          correctIndex: cIdx,
          hints: Array.isArray(q.hints) ? q.hints.map(String).slice(0, 3) : [],
          solutionSteps: Array.isArray(q.solutionSteps) ? q.solutionSteps.map(String).slice(0, 6) : [],
          correctAnswerDisplay: String(q.correctAnswerDisplay || opts[cIdx] || ''),
          conceptTag: String(q.conceptTag || conceptTag),
          defaultMistakeCategory: 'misunderstood_concept' as const,
          difficulty: 'exam' as const,
          origin: 'ai_generated' as const,
        };
      }).filter((q) => q.prompt.length > 5 && q.options.length >= 2);

      if (sanitized.length === 0) {
        res.status(502).json({ error: 'No valid questions were returned. Please retry.' });
        return;
      }

      res.json({ questions: sanitized });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L1. Language Academy Active AI Tutor (DET, HSK 4–5 / HSKK, TestDaF / DSH)
  app.post('/api/language/tutor', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI language tutoring requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = typeof body.language === 'string' ? body.language.trim() : 'English (DET)';
      const levelLabel = typeof body.levelLabel === 'string' ? body.levelLabel.trim() : 'Intermediate';
      const action = typeof body.action === 'string' ? body.action.trim() : 'ask';
      const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle.trim() : '';
      const weakTopics = Array.isArray(body.weakTopics)
        ? body.weakTopics.map(String).slice(0, 8)
        : [];
      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
      const priorExplanation = typeof body.priorExplanation === 'string' ? body.priorExplanation.trim() : '';
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      const studentAnswer = typeof body.studentAnswer === 'string' ? body.studentAnswer.trim() : '';
      const correctAnswer = typeof body.correctAnswer === 'string' ? body.correctAnswer.trim() : '';

      let taskDirective = `Answer the student's question clearly from first principles:\n${userMessage || question || 'How should I study this level effectively?'}`;
      if (action === 'i_dont_understand') {
        taskDirective = `The student clicked "I don't understand". Do NOT repeat the prior wording. Re-teach "${lessonTitle || userMessage || 'this concept'}" from a COMPLETELY DIFFERENT, simpler everyday analogy using short examples with zero unexplained grammar jargon.${priorExplanation ? `\nPrevious explanation to AVOID repeating:\n${priorExplanation.slice(0, 600)}` : ''}`;
      } else if (action === 'hint') {
        taskDirective = `Give a single progressive HINT that nudges the student toward solving "${question || userMessage || lessonTitle}" independently WITHOUT revealing the final answer or spoiling the solution.`;
      } else if (action === 'university_link') {
        taskDirective = `Explain specifically how mastering "${lessonTitle || levelLabel}" in ${language} supports university admission, academic reading/lectures, seminars, lab writing, and target exam thresholds (e.g. DET 115–135+, HSK 4–5 / HSKK, TestDaF TDN 4–5 / DSH-2–3). Keep it concrete and realistic.`;
      } else if (action === 'explain_mistake') {
        taskDirective = `Diagnose the student's exact language mistake calmly and teach how to avoid repeating it.\nPrompt: ${question}\nStudent's answer: ${studentAnswer || '(blank)'}\nCorrect answer: ${correctAnswer}\nExplain WHY the error happened, give 2 clean contrast examples (wrong vs right), and end with 1 quick rule to remember.`;
      }

      const systemPrompt = `You are an elite, patient, first-principles university language tutor specializing in ${language}.
Current level: ${levelLabel}
Current lesson/topic: ${lessonTitle || 'General'}
Recorded weak areas: ${weakTopics.join(', ') || 'None recorded yet'}
Rules:
- Teach clearly from basics; explain grammar terms in plain English before using them.
- For Chinese, include Hanzi + Pinyin with tone marks + natural English meaning.
- For German, mark articles (der/die/das), case triggers, and verb positions clearly.
- For English (DET), distinguish everyday vs academic register and explain sentence function.
- Never invent official exam guarantees or fake past papers. Be concise, well-structured, and encouraging without filler.

${taskDirective}`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: systemPrompt.slice(0, 7500),
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        { timeoutMs: 30_000, maxRetries: 1, label: 'Language Academy tutor' }
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'The language tutor returned an empty reply. Please retry.' });
        return;
      }
      res.json({ reply: text, action });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L2. Language Academy Writing & Speaking Transcript Evaluator (strict JSON schema + honest disclaimers)
  app.post('/api/language/evaluate', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI evaluation requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = typeof body.language === 'string' ? body.language.trim() : 'English (DET)';
      const taskKind = body.taskKind === 'speaking' ? 'speaking' : 'writing';
      const levelLabel = typeof body.levelLabel === 'string' ? body.levelLabel.trim() : 'Intermediate';
      const promptText = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const responseText = typeof body.responseText === 'string' ? body.responseText.trim() : '';

      if (responseText.length < 10) {
        res.status(400).json({ error: 'Please enter or dictate at least 10 characters before requesting AI feedback.' });
        return;
      }

      const isSpeaking = taskKind === 'speaking';
      const evalPrompt = `You are a strict, constructive academic language tutor evaluating ${language} (${levelLabel}) ${taskKind}.
Prompt: ${promptText.slice(0, 1200)}
Student ${isSpeaking ? 'Speaking Transcript' : 'Written Response'} (${responseText.split(/\s+/).filter(Boolean).length} words):
${responseText.slice(0, 4000)}

Provide realistic, honest, evidence-based practice feedback — do NOT inflate scores or flatter weak work.
Evaluate 4 relevant criteria for ${language} ${taskKind}:
${isSpeaking
  ? '- Fluency & Coherence\n- Vocabulary & Register\n- Grammar Accuracy\n- Pronunciation & Delivery (IMPORTANT: clearly state inside the note that pitch/tones/accent/intonation cannot be scored accurately from text transcript alone without raw audio.)'
  : '- Task Completion\n- Organization & Cohesion\n- Vocabulary & Academic Register\n- Grammar & Accuracy'}
Include:
- scoreEstimate (e.g., "Practice EST: B2 / ~110–115", "HSK 4 Pass Pace", or "TDN 3–4 Pace")
- criteria (array of 4 objects: name, score, note)
- strengths (2–3 concrete points quoting the student's actual phrasing)
- improvements (2–3 concrete prioritized fixes)
- upgradedSample (1 short upgraded sentence/paragraph preserving the student's meaning)
- disclaimer (one honest sentence noting this is unofficial AI practice feedback${isSpeaking ? ' and accent/tone/intonation cannot be graded from text alone' : ''}).`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: evalPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['scoreEstimate', 'criteria', 'strengths', 'improvements', 'upgradedSample', 'disclaimer'],
                properties: {
                  scoreEstimate: { type: Type.STRING },
                  criteria: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['name', 'score', 'note'],
                      properties: {
                        name: { type: Type.STRING },
                        score: { type: Type.STRING },
                        note: { type: Type.STRING },
                      },
                    },
                  },
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  upgradedSample: { type: Type.STRING },
                  disclaimer: { type: Type.STRING },
                },
              },
            },
          }),
        { timeoutMs: 32_000, maxRetries: 1, label: 'Language Academy evaluator' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse AI evaluation response. Please retry once.' });
        return;
      }

      res.json({
        feedback: {
          scoreEstimate: String(parsed.scoreEstimate || 'Practice Estimate'),
          criteria: Array.isArray(parsed.criteria)
            ? parsed.criteria.slice(0, 4).map((c) => {
                const obj = (c ?? {}) as Record<string, unknown>;
                return {
                  name: String(obj.name || 'Criterion'),
                  score: String(obj.score || '—'),
                  note: String(obj.note || ''),
                };
              })
            : [],
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).slice(0, 4) : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String).slice(0, 4) : [],
          upgradedSample: String(parsed.upgradedSample || ''),
          disclaimer:
            String(parsed.disclaimer || '').trim() ||
            (isSpeaking
              ? 'This is unofficial AI practice feedback based on your transcript. Pronunciation, accent, tones, and intonation cannot be graded accurately without raw audio.'
              : 'This is unofficial AI practice feedback and is not an official exam score.'),
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L3. Language Academy Targeted Revision Practice Generator
  app.post('/api/language/generate-practice', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Generating targeted practice requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = typeof body.language === 'string' ? body.language.trim() : 'English (DET)';
      const levelLabel = typeof body.levelLabel === 'string' ? body.levelLabel.trim() : 'Intermediate';
      const focusTopic = typeof body.focusTopic === 'string' ? body.focusTopic.trim() : 'Core grammar & vocabulary';
      const count = Math.max(1, Math.min(4, Number(body.count) || 3));

      const prompt = `Create ${count} ORIGINAL multiple-choice revision question(s) for ${language} (${levelLabel}) targeting the weak area: "${focusTopic}".
Do NOT reproduce copyrighted official past papers — write original, realistic academic/everyday examples.
For Chinese include Hanzi + Pinyin inside options/explanations where helpful.
For German ensure articles, cases, and verb positions are 100% grammatically accurate.
Double-check EVERY correctIndex (0-based integer matching options[0..3]) so there is exactly ONE clearly correct answer.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['questions'],
                properties: {
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ['prompt', 'options', 'correctIndex', 'hint', 'explanation', 'errorCategory'],
                      properties: {
                        prompt: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctIndex: { type: Type.INTEGER },
                        hint: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                        errorCategory: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          }),
        { timeoutMs: 34_000, maxRetries: 1, label: 'Language Academy practice generator' }
      );

      let parsed: { questions?: Array<Record<string, unknown>> };
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as { questions?: Array<Record<string, unknown>> };
      } catch {
        res.status(502).json({ error: 'Could not parse generated revision questions. Please retry once.' });
        return;
      }

      const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
      const sanitized = rawList
        .slice(0, count)
        .map((q, idx) => {
          const opts = Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : ['A', 'B', 'C', 'D'];
          const cIdx = Math.max(0, Math.min(opts.length - 1, Number(q.correctIndex) || 0));
          return {
            id: `ai-lang-${Date.now()}-${idx}`,
            skillKey: 'skill1' as const,
            format: 'mcq' as const,
            prompt: String(q.prompt || '').trim(),
            options: opts,
            correctIndex: cIdx,
            hints: [String(q.hint || 'Re-read the grammar trigger or context clue carefully.')],
            explanation: String(q.explanation || '').trim(),
            errorCategory: String(q.errorCategory || focusTopic).trim(),
          };
        })
        .filter((q) => q.prompt.length > 5 && q.options.length >= 2);

      if (sanitized.length === 0) {
        res.status(502).json({ error: 'No valid questions were returned. Please retry.' });
        return;
      }

      res.json({ questions: sanitized });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L4. Wave 6 — Live AI Native Roleplay Simulator (multi-turn + 6-point Native Upgrade)
  app.post('/api/language/roleplay', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Live AI roleplay requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = typeof body.language === 'string' ? body.language.trim() : 'English';
      const levelLabel = typeof body.levelLabel === 'string' ? body.levelLabel.trim() : 'Intermediate';
      const characterName = typeof body.characterName === 'string' ? body.characterName.trim() : 'Host';
      const characterRole = typeof body.characterRole === 'string' ? body.characterRole.trim() : 'Native Speaker';
      const setting = typeof body.setting === 'string' ? body.setting.trim() : 'Everyday conversation';
      const scenarioTitle = typeof body.scenarioTitle === 'string' ? body.scenarioTitle.trim() : 'Roleplay';
      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

      if (userMessage.length < 2) {
        res.status(400).json({ error: 'Please enter or speak a response before sending.' });
        return;
      }

      const historyText = history
        .map((h) => {
          const obj = (h ?? {}) as Record<string, unknown>;
          return `${obj.role === 'learner' ? 'Learner' : characterName}: ${String(obj.text || '').slice(0, 400)}`;
        })
        .join('\n');

      const prompt = `You are playing "${characterName}" (${characterRole}) in a realistic ${language} roleplay: "${scenarioTitle}" — ${setting}.
Learner proficiency target: ${levelLabel}.
Recent transcript:
${historyText || '(Conversation started)'}
Latest learner message: "${userMessage.slice(0, 1000)}"

Respond strictly in JSON with two jobs:
1. "reply": Continue the conversation NATURALLY in ${language} (1–3 concise, realistic sentences appropriate to ${levelLabel}, staying in character; for Chinese include Hanzi + brief Pinyin in parentheses only if beginner/intermediate, otherwise natural Hanzi).
2. "nativeUpgrade": Provide honest, specific coaching on the learner's latest sentence:
   - original: echo the learner's sentence verbatim
   - naturalNative: how a real native speaker of ${language} would say the same idea naturally
   - corrections: concrete grammar/vocabulary/register corrections (or confirm if already accurate)
   - whyMoreNatural: explain the nuance, collocation, word order, or particle difference
   - idiomsAndCulture: 1 relevant idiom, collocation, or cultural etiquette note
   - formalVsInformal: brief side-by-side comparison of formal/exam vs casual/native phrasing`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: ['reply', 'nativeUpgrade'],
                properties: {
                  reply: { type: Type.STRING },
                  nativeUpgrade: {
                    type: Type.OBJECT,
                    required: [
                      'original',
                      'naturalNative',
                      'corrections',
                      'whyMoreNatural',
                      'idiomsAndCulture',
                      'formalVsInformal',
                    ],
                    properties: {
                      original: { type: Type.STRING },
                      naturalNative: { type: Type.STRING },
                      corrections: { type: Type.STRING },
                      whyMoreNatural: { type: Type.STRING },
                      idiomsAndCulture: { type: Type.STRING },
                      formalVsInformal: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          }),
        { timeoutMs: 32_000, maxRetries: 1, label: 'Language Roleplay simulator' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse AI roleplay reply. Please try sending again.' });
        return;
      }

      const nu = (parsed.nativeUpgrade ?? {}) as Record<string, unknown>;
      res.json({
        reply: String(parsed.reply || '').trim() || 'Could you repeat that slightly differently?',
        nativeUpgrade: {
          original: String(nu.original || userMessage),
          naturalNative: String(nu.naturalNative || userMessage),
          corrections: String(nu.corrections || 'No major issues flagged.'),
          whyMoreNatural: String(nu.whyMoreNatural || ''),
          idiomsAndCulture: String(nu.idiomsAndCulture || ''),
          formalVsInformal: String(nu.formalVsInformal || ''),
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L5. Wave 6 — Rapid 10-Second Reflex Game Evaluator
  app.post('/api/language/reflex', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI reflex scoring requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = typeof body.language === 'string' ? body.language.trim() : 'English';
      const difficulty = typeof body.difficulty === 'string' ? body.difficulty.trim() : 'Everyday';
      const scenarioPrompt = typeof body.scenarioPrompt === 'string' ? body.scenarioPrompt.trim() : '';
      const responseText = typeof body.responseText === 'string' ? body.responseText.trim() : '';
      const timeUsedSeconds = Number(body.timeUsedSeconds) || 10;

      if (responseText.length < 2) {
        res.status(400).json({ error: 'Provide a spoken or typed response before scoring.' });
        return;
      }

      const evalPrompt = `Evaluate this rapid ${timeUsedSeconds}s ${language} reflex response (${difficulty}).
Scenario: ${scenarioPrompt.slice(0, 600)}
Learner response: "${responseText.slice(0, 800)}"

Be honest, concise, and constructive (do NOT inflate weak work). Return strict JSON:
- scoreBand: short label (e.g., "Natural Reflex", "Clear & Usable", "Needs Revision")
- grammarNote: 1 sentence checking grammar/syntax
- vocabularyNote: 1 sentence checking word choice/register
- relevanceNote: 1 sentence checking if it answers the scenario directly
- naturalnessNote: 1 sentence checking natural native phrasing
- modelNativeResponse: 1 crisp, natural native-speaker response in ${language}
- errorCategory: one of "Vocabulary", "Grammar", "Speaking", "Syntax"
- shouldLogMistake: true if the learner made a meaningful error or gave an off-topic/fragmentary answer, false if solid
- disclaimer: one sentence noting this is an unofficial AI practice evaluation of text only (not accent/tone audio).`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: evalPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: [
                  'scoreBand',
                  'grammarNote',
                  'vocabularyNote',
                  'relevanceNote',
                  'naturalnessNote',
                  'modelNativeResponse',
                  'errorCategory',
                  'shouldLogMistake',
                  'disclaimer',
                ],
                properties: {
                  scoreBand: { type: Type.STRING },
                  grammarNote: { type: Type.STRING },
                  vocabularyNote: { type: Type.STRING },
                  relevanceNote: { type: Type.STRING },
                  naturalnessNote: { type: Type.STRING },
                  modelNativeResponse: { type: Type.STRING },
                  errorCategory: { type: Type.STRING },
                  shouldLogMistake: { type: Type.BOOLEAN },
                  disclaimer: { type: Type.STRING },
                },
              },
            },
          }),
        { timeoutMs: 28_000, maxRetries: 1, label: 'Language Reflex evaluator' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse AI reflex evaluation.' });
        return;
      }

      res.json({
        evaluation: {
          scoreBand: String(parsed.scoreBand || 'Practice Check'),
          grammarNote: String(parsed.grammarNote || ''),
          vocabularyNote: String(parsed.vocabularyNote || ''),
          relevanceNote: String(parsed.relevanceNote || ''),
          naturalnessNote: String(parsed.naturalnessNote || ''),
          modelNativeResponse: String(parsed.modelNativeResponse || ''),
          errorCategory: String(parsed.errorCategory || 'Speaking'),
          shouldLogMistake: Boolean(parsed.shouldLogMistake),
          disclaimer:
            String(parsed.disclaimer || '').trim() ||
            'Unofficial AI practice evaluation of text only — accent, pitch, and tones cannot be scored without raw audio.',
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // L5b. Verified Chinese Stroke-Order Vector Lookup (9,500+ Simplified chars from hanzi-writer-data)
  const strokeDataCache = new Map<string, Record<string, unknown>>();
  app.get('/api/handwriting/stroke-data/:char', async (req, res) => {
    try {
      const raw = String(req.params.char || '').trim();
      const chars = Array.from(raw);
      if (chars.length !== 1 || !/^\p{Script=Han}$/u.test(chars[0])) {
        res.status(400).json({ error: 'Provide a single valid Chinese character.' });
        return;
      }
      const ch = chars[0];
      const cached = strokeDataCache.get(ch);
      if (cached) {
        res.json({ data: cached });
        return;
      }

      const dataPath = path.join(process.cwd(), 'node_modules', 'hanzi-writer-data', `${ch}.json`);
      let fileRaw: string;
      try {
        fileRaw = await fs.promises.readFile(dataPath, 'utf-8');
      } catch {
        res.status(404).json({
          error: `Verified stroke-order vector data is unavailable for "${ch}". No animation was invented.`,
          char: ch,
          available: false,
        });
        return;
      }

      const parsed = JSON.parse(fileRaw) as {
        medians?: number[][][];
        radStrokes?: number[];
      };
      const medians = Array.isArray(parsed.medians) ? parsed.medians : [];
      if (medians.length === 0) {
        res.status(404).json({
          error: `Verified stroke medians are unavailable for "${ch}".`,
          char: ch,
          available: false,
        });
        return;
      }

      const radSet = new Set<number>(Array.isArray(parsed.radStrokes) ? parsed.radStrokes : []);
      // Normalize MakeMeAHanzi coordinate space (0..1024, y up from -124..900) into centered 0..256 Tianzige
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const m of medians) {
        for (const [x, y] of m) {
          const fy = 900 - y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (fy < minY) minY = fy;
          if (fy > maxY) maxY = fy;
        }
      }
      const spanX = Math.max(120, maxX - minX);
      const spanY = Math.max(120, maxY - minY);
      const scale = Math.min(186 / spanX, 186 / spanY);
      const tx = (256 - spanX * scale) / 2 - minX * scale;
      const ty = (256 - spanY * scale) / 2 - minY * scale;

      const strokes = medians.map((pts, idx) => {
        const mapped = pts.map(([x, y]) => [
          Number((x * scale + tx).toFixed(1)),
          Number(((900 - y) * scale + ty).toFixed(1)),
        ]);
        let d = `M ${mapped[0][0]} ${mapped[0][1]}`;
        for (let i = 1; i < mapped.length - 1; i++) {
          const mx = Number(((mapped[i][0] + mapped[i + 1][0]) / 2).toFixed(1));
          const my = Number(((mapped[i][1] + mapped[i + 1][1]) / 2).toFixed(1));
          d += ` Q ${mapped[i][0]} ${mapped[i][1]} ${mx} ${my}`;
        }
        const last = mapped[mapped.length - 1];
        if (mapped.length > 1) d += ` L ${last[0]} ${last[1]}`;

        const dx = last[0] - mapped[0][0];
        const dy = last[1] - mapped[0][1];
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const absA = Math.abs(angle);
        const len = Math.hypot(dx, dy);

        let shortDir: 'heng' | 'shu' | 'pie' | 'na' | 'dian' | 'ti' | 'turn' | 'other' = 'other';
        let name = '笔画 (Stroke)';
        let direction = 'Start → End';

        if (mapped.length >= 4 && len > 25) {
          shortDir = 'turn';
          name = '折/钩 (Zhé / Gōu)';
          direction = 'Continuous multi-segment stroke';
        } else if (len < 52 && dx > 4 && dy > 4) {
          shortDir = 'dian';
          name = '点 (Diǎn)';
          direction = 'Upper Left → Lower Right (dot)';
        } else if (absA <= 25) {
          shortDir = 'heng';
          name = '横 (Héng)';
          direction = 'Left → Right';
        } else if (angle >= 68 && angle <= 112) {
          shortDir = 'shu';
          name = '竖 (Shù)';
          direction = 'Top → Bottom';
        } else if (angle > 112 && angle < 155) {
          shortDir = 'pie';
          name = '撇 (Piě)';
          direction = 'Upper Right → Lower Left';
        } else if (angle > 25 && angle < 68) {
          shortDir = 'na';
          name = '捺 (Nà)';
          direction = 'Upper Left → Lower Right';
        } else if (angle < -15 && angle > -75) {
          shortDir = 'ti';
          name = '提 (Tí)';
          direction = 'Lower Left → Upper Right';
        }

        return {
          number: idx + 1,
          name,
          direction,
          shortDir,
          path: d,
          startX: mapped[0][0],
          startY: mapped[0][1],
          endX: last[0],
          endY: last[1],
          labelX: Number(Math.max(18, Math.min(238, mapped[0][0] - 8)).toFixed(1)),
          labelY: Number(Math.max(18, Math.min(238, mapped[0][1] - 12)).toFixed(1)),
          isRadical: radSet.has(idx),
          durationMs: 600,
        };
      });

      const payload = {
        char: ch,
        pinyin: '',
        meaning: 'Verified character lookup',
        radical: radSet.size > 0 ? 'Highlighted in accent color' : 'Single component',
        category: 'hsk',
        strokeCount: strokes.length,
        verifiedSource: 'hanzi-writer-data (MakeMeAHanzi PRC stroke-order dataset)',
        coordSize: 256,
        strokes,
      };
      strokeDataCache.set(ch, payload);
      res.json({ data: payload });
    } catch (err) {
      res.status(500).json({ error: 'Could not read verified stroke data.' });
    }
  });

  // L6. Interactive Handwriting & Script Studio — Real Gemini Vision Evaluator (Chinese HSK & German TestDaF/DSH)
  app.post('/api/handwriting/evaluate', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Real AI handwriting evaluation requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const language = body.language === 'german' ? 'german' : body.language === 'chinese' ? 'chinese' : '';
      const mode =
        body.mode === 'basics' || body.mode === 'words' || body.mode === 'sentences' ? body.mode : 'words';
      const inputKind = body.inputKind === 'typed_german' ? 'typed_german' : 'canvas';
      const target = typeof body.target === 'string' ? body.target.trim().slice(0, 240) : '';
      const targetPinyin = typeof body.targetPinyin === 'string' ? body.targetPinyin.trim().slice(0, 200) : '';
      const targetMeaning = typeof body.targetMeaning === 'string' ? body.targetMeaning.trim().slice(0, 240) : '';
      const typedText = typeof body.typedText === 'string' ? body.typedText.trim().slice(0, 500) : '';
      const germanScriptStyle = body.germanScriptStyle === 'cursive' ? 'cursive' : 'print';
      const sentencePracticeKind =
        body.sentencePracticeKind === 'memory' || body.sentencePracticeKind === 'dictation'
          ? body.sentencePracticeKind
          : 'copy';
      const traceGuideUsed = Boolean(body.traceGuideUsed);
      const drawnStrokeCount =
        typeof body.drawnStrokeCount === 'number' && Number.isFinite(body.drawnStrokeCount)
          ? Math.max(0, Math.round(body.drawnStrokeCount))
          : 0;
      const requiredStrokeCount =
        typeof body.requiredStrokeCount === 'number' &&
        Number.isFinite(body.requiredStrokeCount) &&
        body.requiredStrokeCount > 0
          ? Math.round(body.requiredStrokeCount)
          : null;
      const rawStrokeSummary = typeof body.strokeSummary === 'string' ? body.strokeSummary.trim().slice(0, 2200) : '';
      const rawImageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';

      if (!language) {
        res.status(400).json({ error: 'language must be "chinese" or "german".' });
        return;
      }
      if (!target) {
        res.status(400).json({ error: 'target character, word, or sentence is required.' });
        return;
      }

      if (inputKind === 'typed_german') {
        if (language !== 'german' || typedText.length === 0) {
          res.status(400).json({ error: 'Provide typedText for German typed sentence evaluation.' });
          return;
        }
      } else {
        if (!rawImageDataUrl) {
          res.status(400).json({ error: 'Canvas imageDataUrl is required for handwriting evaluation.' });
          return;
        }
        if (drawnStrokeCount === 0) {
          res.status(400).json({ error: 'Please write on the canvas before submitting for evaluation.' });
          return;
        }
      }

      let imageMimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png';
      let imageBase64 = '';
      if (inputKind === 'canvas') {
        const match = rawImageDataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/);
        if (!match) {
          res.status(400).json({ error: 'Invalid canvas image format. Expected base64 PNG, JPEG, or WebP.' });
          return;
        }
        imageMimeType = match[1] as 'image/png' | 'image/jpeg' | 'image/webp';
        imageBase64 = match[2].replace(/\s+/g, '');
        if (imageBase64.length > 6_500_000) {
          res.status(400).json({ error: 'Canvas image payload is too large. Please try clearing and writing again.' });
          return;
        }
      }

      // Deterministic Chinese stroke-count math (never delegated to LLM guessing)
      const strokeCountMatch =
        language === 'chinese' && requiredStrokeCount !== null ? drawnStrokeCount === requiredStrokeCount : null;
      const missingStrokes =
        language === 'chinese' && requiredStrokeCount !== null
          ? Math.max(0, requiredStrokeCount - drawnStrokeCount)
          : null;
      const extraStrokes =
        language === 'chinese' && requiredStrokeCount !== null
          ? Math.max(0, drawnStrokeCount - requiredStrokeCount)
          : null;

      const targetHasUmlaut = /[äöüÄÖÜ]/.test(target);
      const targetHasEszett = /ß/.test(target);

      const promptText =
        inputKind === 'typed_german'
          ? `You are a strict, encouraging German TestDaF/DSH writing examiner.
Evaluate the student's TYPED German attempt against the target.

Mode: ${mode} (${sentencePracticeKind})
Target German: "${target}"
English meaning: "${targetMeaning}"
Student typed: "${typedText}"

Rules:
- Be completely honest and exact. Do NOT ignore missing umlauts (ä/ö/ü/Ä/Ö/Ü), ss vs ß, noun capitalization, formal "Sie", punctuation, or grammar.
- Compare character-by-character carefully.
- For germanMetrics: set umlautAccuracy=${targetHasUmlaut ? '0..100 integer' : 'null (no umlaut in target)'}, eszettAccuracy=${targetHasEszett ? '0..100 integer' : 'null (no ß in target)'}, capitalizationAccuracy=0..100, spellingAccuracy=0..100, grammarScore=${mode === 'sentences' ? '0..100' : 'null'}.
- Set legibilityScore to null (this is typed text, not handwriting).
- Set unreadableFlag to false and confidence to "high".
- If there is ANY error or mismatch, set mistakeSummary.shouldLog=true with a clear 4-option multiple choice practiceQuestion (exact 4 options, 0-based correctIndex).
- If completely accurate, set matchesTarget=true, mistakeSummary.shouldLog=false.`
          : language === 'chinese'
          ? `You are a careful, honest Chinese HSK calligraphy & handwriting teacher.
Analyze the attached handwriting canvas image carefully. NOTE: the image shows ONLY the student's actual drawn strokes on a clean background (no trace guide is shown).

Mode: ${mode} (${sentencePracticeKind})
Trace guide was visible to student while drawing: ${traceGuideUsed ? 'Yes' : 'No (written from memory/independent)'}
Target Hanzi: "${target}"
Pinyin: "${targetPinyin}"
Meaning: "${targetMeaning}"
Drawn stroke count (exact from canvas recorder): ${drawnStrokeCount}
Required stroke count: ${requiredStrokeCount ?? 'not specified'}
Deterministic stroke-count comparison: ${
              strokeCountMatch === null
                ? 'not applicable'
                : strokeCountMatch
                ? 'EXACT MATCH'
                : `MISMATCH (missing: ${missingStrokes}, extra: ${extraStrokes})`
            }
Recorded stroke sequence (start->end in normalized 0..100 box coordinates):
${rawStrokeSummary || '(sequence unavailable)'}

CRITICAL HONESTY RULES:
1. First identify what the strokes in the image ACTUALLY look like. If blank, random scribbles, or genuinely unrecognizable, set unreadableFlag=true, confidence="unreadable", recognizedText="(unreadable)", matchesTarget=false, legibilityScore=null, overallScore=null, chineseMetrics.characterAccuracy=null, and explain honestly what to do next. Do NOT hallucinate a match!
2. NEVER assume strokeOrderStatus is "correct" just because drawnStrokeCount equals requiredStrokeCount! Evaluate stroke order ONLY using the recorded stroke sequence (S1, S2, ...) against standard PRC stroke order (笔顺). If the sequence is missing, ambiguous, too complex (e.g., long sentence), or you are not confident, set strokeOrderStatus="uncertain" or "not_assessed" and explain why honestly in strokeOrderNote.
3. Explicitly note missing or extra strokes if stroke-count mismatched (${missingStrokes ?? 0} missing, ${extraStrokes ?? 0} extra).
4. Evaluate balance/proportions (left-right, top-bottom, enclosure, centering) honestly.
5. Set mistakeSummary.shouldLog=true whenever the character is wrong, unreadable, missing/extra strokes, wrong stroke order, or poorly formed — include a focused 4-option multiple choice practiceQuestion (exact 4 options, 0-based correctIndex).`
          : `You are a careful, honest German handwriting & TestDaF/DSH script examiner.
Analyze the attached handwriting canvas image carefully. NOTE: the image shows ONLY the student's actual drawn strokes on a clean background (no trace guide is shown).

Mode: ${mode} (${sentencePracticeKind})
Script style selected: ${germanScriptStyle}
Trace guide was visible to student while drawing: ${traceGuideUsed ? 'Yes' : 'No (written independently/from memory)'}
Target German: "${target}"
English meaning: "${targetMeaning}"
Drawn stroke count: ${drawnStrokeCount}

CRITICAL HONESTY RULES:
1. First read what is ACTUALLY written in the image. If it is blank, scribbled, or genuinely unreadable, set unreadableFlag=true, confidence="unreadable", recognizedText="(unreadable)", matchesTarget=false, legibilityScore=null, overallScore=null, and set germanMetrics numeric scores to null. Do NOT fabricate a match!
2. Check carefully:
   - Umlaut dots (ä, ö, ü, Ä, Ö, Ü): present? properly positioned above the vowel? two distinct dots?
   - Eszett (ß): tall ascender? clearly distinct from uppercase B? not written as ss?
   - Capitalization & noun capitalization: uppercase letters visibly taller than lowercase? German nouns capitalized?
   - Spelling & letter formation & line alignment.
   - Grammar if mode is "sentences".
3. For germanMetrics: return null for umlautAccuracy if target has no umlaut (${targetHasUmlaut ? 'HAS umlaut' : 'NO umlaut'}), null for eszettAccuracy if target has no ß (${targetHasEszett ? 'HAS ß' : 'NO ß'}), null for grammarScore unless mode === 'sentences'.
4. Set mistakeSummary.shouldLog=true whenever there is any umlaut, ß, capitalization, spelling, grammar, or legibility problem — include a focused 4-option practiceQuestion (exact 4 options, 0-based correctIndex).`;

      const schema = {
        type: 'object',
        required: [
          'recognizedText',
          'matchesTarget',
          'confidence',
          'unreadableFlag',
          'legibilityScore',
          'overallScore',
          'correctPoints',
          'issues',
          'specificCorrections',
          'nextExercise',
          'mistakeSummary',
        ],
        properties: {
          recognizedText: { type: 'string' },
          matchesTarget: { type: 'boolean' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'unreadable'] },
          unreadableFlag: { type: 'boolean' },
          legibilityScore: { type: ['integer', 'null'] },
          overallScore: { type: ['integer', 'null'] },
          correctPoints: { type: 'array', items: { type: 'string' } },
          issues: { type: 'array', items: { type: 'string' } },
          specificCorrections: { type: 'array', items: { type: 'string' } },
          nextExercise: { type: 'string' },
          chineseMetrics: {
            type: ['object', 'null'],
            properties: {
              characterAccuracy: { type: ['integer', 'null'] },
              strokeOrderStatus: {
                type: 'string',
                enum: ['correct', 'needs_correction', 'uncertain', 'not_assessed'],
              },
              strokeOrderNote: { type: 'string' },
              proportionsNote: { type: 'string' },
            },
          },
          germanMetrics: {
            type: ['object', 'null'],
            properties: {
              umlautAccuracy: { type: ['integer', 'null'] },
              eszettAccuracy: { type: ['integer', 'null'] },
              capitalizationAccuracy: { type: ['integer', 'null'] },
              spellingAccuracy: { type: ['integer', 'null'] },
              grammarScore: { type: ['integer', 'null'] },
              weakPatterns: { type: 'array', items: { type: 'string' } },
            },
          },
          mistakeSummary: {
            type: 'object',
            required: [
              'shouldLog',
              'conceptTag',
              'errorCategory',
              'exactMistake',
              'whyItHappened',
              'simpleCorrection',
              'correctRule',
              'newExample',
              'practiceQuestion',
            ],
            properties: {
              shouldLog: { type: 'boolean' },
              conceptTag: { type: 'string' },
              errorCategory: {
                type: 'string',
                enum: [
                  'stroke_count',
                  'stroke_order',
                  'character_form',
                  'umlaut',
                  'eszett',
                  'capitalization',
                  'spelling',
                  'grammar',
                  'legibility',
                ],
              },
              exactMistake: { type: 'string' },
              whyItHappened: { type: 'string' },
              simpleCorrection: { type: 'string' },
              correctRule: { type: 'string' },
              newExample: { type: 'string' },
              practiceQuestion: {
                type: 'object',
                required: ['prompt', 'options', 'correctIndex', 'explanation'],
                properties: {
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' }, minItems: 4, maxItems: 4 },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
              },
            },
          },
        },
      };

      const inputBlocks =
        inputKind === 'canvas'
          ? [
              {
                type: 'image' as const,
                mime_type: imageMimeType,
                data: imageBase64,
              },
              {
                type: 'text' as const,
                text: promptText,
              },
            ]
          : promptText;

      const interaction = await callGeminiWithRetry(
        () =>
          ai.interactions.create({
            model: 'gemini-helium',
            input: inputBlocks,
            system_instruction:
              'You are an honest, accurate language handwriting examiner. Return strictly valid JSON matching the schema. Never fabricate recognition or scores when handwriting is unreadable or unassessed.',
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema,
            },
            store: false,
          }),
        { timeoutMs: 45_000, maxRetries: 1, label: 'Handwriting Vision Evaluator' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((interaction.output_text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'Could not parse AI handwriting evaluation response. Please submit again.',
        });
        return;
      }

      const clampNullableScore = (v: unknown): number | null => {
        if (typeof v !== 'number' || !Number.isFinite(v)) return null;
        return Math.max(0, Math.min(100, Math.round(v)));
      };

      const rawConf = String(parsed.confidence || 'low');
      const confidence =
        rawConf === 'high' || rawConf === 'medium' || rawConf === 'low' || rawConf === 'unreadable'
          ? rawConf
          : 'low';
      const unreadableFlag = Boolean(parsed.unreadableFlag) || confidence === 'unreadable';

      const rawChinese = (parsed.chineseMetrics ?? {}) as Record<string, unknown>;
      const rawOrderStatus = String(rawChinese.strokeOrderStatus || 'not_assessed');
      const strokeOrderStatus =
        rawOrderStatus === 'correct' ||
        rawOrderStatus === 'needs_correction' ||
        rawOrderStatus === 'uncertain' ||
        rawOrderStatus === 'not_assessed'
          ? rawOrderStatus
          : 'not_assessed';

      const rawGerman = (parsed.germanMetrics ?? {}) as Record<string, unknown>;
      const rawMistake = (parsed.mistakeSummary ?? {}) as Record<string, unknown>;
      const rawPq = (rawMistake.practiceQuestion ?? {}) as Record<string, unknown>;
      const rawOptions = Array.isArray(rawPq.options)
        ? rawPq.options.slice(0, 4).map((o) => String(o))
        : [];
      const optionsTuple: [string, string, string, string] = [
        rawOptions[0] || target,
        rawOptions[1] || 'Review guide stroke-by-stroke',
        rawOptions[2] || 'Check diacritics / stroke count',
        rawOptions[3] || 'Rewrite slowly from memory',
      ];
      const correctIndex =
        typeof rawPq.correctIndex === 'number' && rawPq.correctIndex >= 0 && rawPq.correctIndex <= 3
          ? Math.round(rawPq.correctIndex)
          : 0;

      const chineseMetrics =
        language === 'chinese'
          ? {
              characterAccuracy: unreadableFlag ? null : clampNullableScore(rawChinese.characterAccuracy),
              drawnStrokeCount,
              requiredStrokeCount,
              strokeCountMatch,
              missingStrokes,
              extraStrokes,
              // Never allow LLM to force 'correct' if unreadable or stroke sequence absent
              strokeOrderStatus:
                unreadableFlag || !rawStrokeSummary ? 'not_assessed' : strokeOrderStatus,
              strokeOrderNote:
                unreadableFlag || !rawStrokeSummary
                  ? 'Not assessed — stroke order requires clear strokes with sequence data.'
                  : String(rawChinese.strokeOrderNote || 'Stroke order could not be fully confirmed.'),
              proportionsNote: String(rawChinese.proportionsNote || ''),
            }
          : undefined;

      const germanMetrics =
        language === 'german'
          ? {
              umlautAccuracy:
                unreadableFlag || !targetHasUmlaut ? null : clampNullableScore(rawGerman.umlautAccuracy),
              eszettAccuracy:
                unreadableFlag || !targetHasEszett ? null : clampNullableScore(rawGerman.eszettAccuracy),
              capitalizationAccuracy: unreadableFlag
                ? null
                : clampNullableScore(rawGerman.capitalizationAccuracy),
              spellingAccuracy: unreadableFlag ? null : clampNullableScore(rawGerman.spellingAccuracy),
              grammarScore:
                unreadableFlag || mode !== 'sentences' ? null : clampNullableScore(rawGerman.grammarScore),
              weakPatterns: Array.isArray(rawGerman.weakPatterns)
                ? rawGerman.weakPatterns.map((w) => String(w)).filter(Boolean).slice(0, 6)
                : [],
            }
          : undefined;

      const shouldLogMistake =
        Boolean(rawMistake.shouldLog) ||
        unreadableFlag ||
        !Boolean(parsed.matchesTarget) ||
        strokeCountMatch === false ||
        strokeOrderStatus === 'needs_correction';

      res.json({
        evaluation: {
          id: `hw_eval_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          language,
          mode,
          target,
          inputKind,
          typedText: inputKind === 'typed_german' ? typedText : undefined,
          recognizedText: String(parsed.recognizedText || (unreadableFlag ? '(unreadable)' : '')),
          matchesTarget: Boolean(parsed.matchesTarget) && !unreadableFlag && strokeCountMatch !== false,
          confidence,
          unreadableFlag,
          legibilityScore:
            inputKind === 'typed_german' || unreadableFlag ? null : clampNullableScore(parsed.legibilityScore),
          overallScore: unreadableFlag ? null : clampNullableScore(parsed.overallScore),
          correctPoints: Array.isArray(parsed.correctPoints)
            ? parsed.correctPoints.map((p) => String(p)).filter(Boolean).slice(0, 6)
            : [],
          issues: Array.isArray(parsed.issues)
            ? parsed.issues.map((p) => String(p)).filter(Boolean).slice(0, 6)
            : [],
          specificCorrections: Array.isArray(parsed.specificCorrections)
            ? parsed.specificCorrections.map((p) => String(p)).filter(Boolean).slice(0, 6)
            : [],
          nextExercise: String(parsed.nextExercise || `Practice writing "${target}" once with guide on, then once from memory.`),
          chineseMetrics,
          germanMetrics,
          mistakeSummary: {
            shouldLog: shouldLogMistake,
            conceptTag: String(rawMistake.conceptTag || `${language}-handwriting-${target}`).slice(0, 120),
            errorCategory: String(rawMistake.errorCategory || (language === 'chinese' ? 'character_form' : 'spelling')),
            exactMistake: String(
              rawMistake.exactMistake ||
                (language === 'chinese' && strokeCountMatch === false
                  ? `Drew ${drawnStrokeCount} strokes instead of ${requiredStrokeCount} for "${target}".`
                  : `Attempt for "${target}" recognized as "${String(parsed.recognizedText || 'unclear')}".`)
            ),
            whyItHappened: String(
              rawMistake.whyItHappened || 'Formation, spacing, diacritics, or stroke sequence diverged from the standard model.'
            ),
            simpleCorrection: String(rawMistake.simpleCorrection || 'Review the target guide slowly and rewrite cleanly.'),
            correctRule: String(rawMistake.correctRule || target),
            newExample: String(rawMistake.newExample || target),
            practiceQuestion: {
              prompt: String(rawPq.prompt || `Which item matches the target "${targetMeaning || target}" accurately?`),
              options: optionsTuple,
              correctIndex,
              explanation: String(rawPq.explanation || `Target model is "${target}".`),
            },
          },
          evaluatedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // K1. 13-Unit Khan-Style Mastery Engine — Adaptive AI Error-Diagnosis Tutor
  app.post('/api/khan13/tutor', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. AI adaptive tutoring requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const courseTitle = typeof body.courseTitle === 'string' ? body.courseTitle.trim().slice(0, 120) : 'Mastery Course';
      const skillTitle = typeof body.skillTitle === 'string' ? body.skillTitle.trim().slice(0, 160) : 'Core Skill';
      const prerequisiteLabel = typeof body.prerequisiteLabel === 'string' ? body.prerequisiteLabel.trim().slice(0, 160) : 'Foundational Concept';
      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1800) : '';
      const userAnswer = typeof body.userAnswer === 'string' ? body.userAnswer.trim().slice(0, 600) : '';
      const correctAnswer = typeof body.correctAnswer === 'string' ? body.correctAnswer.trim().slice(0, 600) : '';
      const repeatCount = Math.max(1, Math.min(20, Math.floor(Number(body.repeatCount) || 1)));

      if (!question && !skillTitle) {
        res.status(400).json({ error: 'A question or skill title is required for tutoring feedback.' });
        return;
      }

      const repeatDirective =
        repeatCount > 1
          ? `CRITICAL: The student has made a mistake on this skill ${repeatCount} time(s). Clearly flag this as a recurring pattern, slow down, break the prerequisite "${prerequisiteLabel}" into baby steps using a fresh simple analogy, and avoid repeating a textbook formula dump.`
          : `Link any gap gently back to the prerequisite "${prerequisiteLabel}" so the student sees the exact foundation needed.`;

      const prompt = `You are an elite, patient, first-principles university entrance tutor for "${courseTitle}".
Skill: ${skillTitle}
Prerequisite foundation: ${prerequisiteLabel}
Repeated mistakes recorded on this skill: ${repeatCount}

Problem prompt:
${question || '(General skill guidance requested)'}

Student's submitted answer: ${userAnswer || '(blank / skipped)'}
Expected correct answer: ${correctAnswer || '(not provided)'}

${repeatDirective}

Write a concise, crystal-clear tutoring response with these 4 short sections:
1. **What Happened** — Identify the exact misconception or reasoning slip in plain, beginner-friendly language (no condescension).
2. **Why Each Step Matters** — Walk through the key mathematical, reading, or scientific reasoning steps briefly and clearly. Use $...$ LaTeX only where it genuinely clarifies math.
3. **Foundation Check** — Connect directly back to "${prerequisiteLabel}" with one quick mental check question (without giving away a new test answer).
4. **Next Difficulty Step** — Recommend whether to revisit the prerequisite, retry a similar foundation drill, or step up to the next checkpoint level.

Keep it focused, accurate, and genuinely educational — never fabricate exam scores or fake official guarantees.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt.slice(0, 7500),
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        { timeoutMs: 30_000, maxRetries: 1, label: 'Khan13 adaptive tutor' }
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'The adaptive tutor returned an empty reply. Please retry.' });
        return;
      }
      res.json({ reply: text });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // K2. 13-Unit Khan-Style Mastery Engine — Weakness-Targeted Question Generator
  app.post('/api/khan13/generate-question', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Generating adaptive questions requires server credentials.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const courseTitle = typeof body.courseTitle === 'string' ? body.courseTitle.trim().slice(0, 120) : 'Mathematics Mastery';
      const conceptTitle = typeof body.conceptTitle === 'string' ? body.conceptTitle.trim().slice(0, 180) : 'Linear Equations';
      const unitNumber = Math.max(2, Math.min(14, Math.floor(Number(body.unitNumber) || 2)));
      const rawDiff = typeof body.difficulty === 'string' ? body.difficulty.trim().toLowerCase() : 'foundation';
      const difficulty: 'foundation' | 'intermediate' | 'advanced' | 'challenge' =
        rawDiff === 'challenge' || rawDiff === 'advanced' || rawDiff === 'intermediate' ? rawDiff : 'foundation';

      const prompt = `Create ONE ORIGINAL, mathematically and logically VERIFIED multiple-choice practice question for "${courseTitle}" (Unit ${unitNumber}, Difficulty: ${difficulty}) targeting the concept: "${conceptTitle}".
Requirements:
- Original question only (never copy copyrighted official exam items).
- Provide exactly 4 DISTINCT, plausible answer options in "options".
- Carefully verify the math, logic, grammar, or scientific reasoning BEFORE choosing "correctIndex" (0-based integer: 0, 1, 2, or 3) so there is strictly ONE unambiguously correct option.
- Include 2 progressive "hints" that guide thinking without revealing the final answer.
- Include 2–4 concise numbered "solutionSteps" explaining WHY each step is necessary.
- Include a clear "explanation" summarizing why the correct answer holds and why the main trap fails.
- Include a short "commonTrap" naming the mistake students most often make here.
- Use clean Unicode or $...$ LaTeX for math expressions.`;

      const response = await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                required: [
                  'prompt',
                  'options',
                  'correctIndex',
                  'hints',
                  'solutionSteps',
                  'explanation',
                  'commonTrap',
                ],
                properties: {
                  prompt: { type: Type.STRING },
                  passage: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  hints: { type: Type.ARRAY, items: { type: Type.STRING } },
                  solutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  explanation: { type: Type.STRING },
                  commonTrap: { type: Type.STRING },
                },
              },
            },
          }),
        { timeoutMs: 32_000, maxRetries: 1, label: 'Khan13 adaptive question generator' }
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse the generated practice question. Please retry once.' });
        return;
      }

      const rawOptions = Array.isArray(parsed.options)
        ? parsed.options.map((o) => String(o ?? '').trim()).filter(Boolean)
        : [];
      const uniqueOptions = Array.from(new Set(rawOptions)).slice(0, 4);
      const qPrompt = String(parsed.prompt ?? '').trim();

      if (qPrompt.length < 8 || uniqueOptions.length < 4) {
        res.status(502).json({ error: 'The generated question did not have 4 unique valid choices. Please retry.' });
        return;
      }

      const rawIdx = Math.floor(Number(parsed.correctIndex));
      const safeOriginalOpt =
        Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < rawOptions.length
          ? rawOptions[rawIdx]
          : rawOptions[0];
      const remappedIdx = uniqueOptions.indexOf(safeOriginalOpt);
      const correctIndex = remappedIdx >= 0 && remappedIdx < uniqueOptions.length ? remappedIdx : 0;

      const hints = Array.isArray(parsed.hints)
        ? parsed.hints.map((h) => String(h ?? '').trim()).filter(Boolean).slice(0, 3)
        : [];
      const solutionSteps = Array.isArray(parsed.solutionSteps)
        ? parsed.solutionSteps.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, 6)
        : [];

      const passage = typeof parsed.passage === 'string' && parsed.passage.trim().length > 0
        ? parsed.passage.trim().slice(0, 1500)
        : undefined;

      res.json({
        question: {
          id: `ai-k13-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          skillId: `adaptive-u${unitNumber}`,
          unitNumber,
          conceptTag: conceptTitle,
          format: 'mcq' as const,
          difficulty,
          prompt: qPrompt,
          ...(passage ? { passage } : {}),
          options: uniqueOptions,
          correctIndex,
          hints: hints.length > 0 ? hints : ['Identify what the question asks for and check the key relationship first.'],
          solutionSteps: solutionSteps.length > 0 ? solutionSteps : [String(parsed.explanation ?? '').trim()],
          explanation: String(parsed.explanation ?? '').trim() || 'Check each step against the definition.',
          commonTrap: String(parsed.commonTrap ?? '').trim() || 'Watch for sign errors or answering an intermediate quantity.',
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Clean JSON 404 & error handling for /api/* routes (never return HTML stack traces on bad JSON or unknown API paths)
  app.use('/api', (_req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(404).type('application/json').json({ error: 'API endpoint not found.' });
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (!req.path.startsWith('/api')) {
        next(err);
        return;
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).type('application/json').json({ error: 'Malformed JSON request payload.' });
        return;
      }
      res
        .status(500)
        .type('application/json')
        .json({ error: 'Unexpected server error. Please try again in a moment.' });
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cosmos Legacy & Global Scholar server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
