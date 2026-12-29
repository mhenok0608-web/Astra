import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';
import type {
  AdaptiveCourse,
  CoreLearningPathwayId,
  DocumentChunk,
  ParsedDataTable,
  RagPassageHit,
  StorageQuotaStatus,
  StudyDocumentRecord,
  StudyFileCategory,
  UnitMasteryRecord,
  XpAuditEntry,
} from '../src/types/adaptiveLearning';

const VAULT_ROOT = path.resolve(process.cwd(), '.study_vault');
const FILES_DIR = path.resolve(VAULT_ROOT, 'files');
const DOCS_FILE = path.resolve(VAULT_ROOT, 'documents.json');
const COURSES_FILE = path.resolve(VAULT_ROOT, 'courses.json');
const MASTERY_FILE = path.resolve(VAULT_ROOT, 'mastery.json');
const XP_FILE = path.resolve(VAULT_ROOT, 'xp_ledger.json');

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per file
export const TOTAL_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB persistent server vault

export const SUPPORTED_FORMATS: StorageQuotaStatus['supportedFormats'] = [
  {
    category: 'pdf',
    label: 'PDF Documents (Text & Scanned OCR)',
    extensions: ['.pdf'],
    method: 'Page-aware PDF text parser with Gemini multimodal OCR fallback for scanned pages',
  },
  {
    category: 'text',
    label: 'Plain Text & Markdown Notes',
    extensions: ['.txt', '.md', '.markdown', '.json'],
    method: 'Direct UTF-8 structural heading & paragraph segmentation',
  },
  {
    category: 'docx',
    label: 'Word Documents (DOCX)',
    extensions: ['.docx'],
    method: 'Server-side Mammoth DOCX text & heading extraction',
  },
  {
    category: 'pptx',
    label: 'PowerPoint Slides (PPTX)',
    extensions: ['.pptx'],
    method: 'Slide-by-slide PPTX XML extraction preserving exact slide numbers',
  },
  {
    category: 'image',
    label: 'Images & Scanned Pages (OCR)',
    extensions: ['.png', '.jpg', '.jpeg', '.webp'],
    method: 'Gemini multimodal OCR extracting formulas, diagrams, tables, and notes',
  },
  {
    category: 'csv',
    label: 'CSV & Tabular Spreadsheets',
    extensions: ['.csv', '.tsv'],
    method: 'Structured table parser preserving headers and rows for split-screen problems',
  },
  {
    category: 'audio',
    label: 'Lecture Audio Recordings',
    extensions: ['.mp3', '.wav', '.m4a', '.ogg', '.webm'],
    method: 'Gemini 3.5 Transcribe audio-to-text lecture transcription',
  },
  {
    category: 'video',
    label: 'Short Study Videos',
    extensions: ['.mp4', '.mov', '.webm'],
    method: 'Gemini multimodal speech & visual slide transcription',
  },
];

async function ensureVaultDirs() {
  await fs.mkdir(VAULT_ROOT, { recursive: true });
  await fs.mkdir(FILES_DIR, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  await ensureVaultDirs();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic<T>(filePath: string, data: T): Promise<void> {
  await ensureVaultDirs();
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

/**
 * Confinement guard ensuring stored files can NEVER escape FILES_DIR.
 */
export function resolveSafeFilePath(storedFileName: string): string {
  const baseName = path.basename(storedFileName);
  const resolved = path.resolve(FILES_DIR, baseName);
  if (!resolved.startsWith(FILES_DIR + path.sep)) {
    throw new Error('Invalid file path resolution detected.');
  }
  return resolved;
}

export function classifyFileCategory(originalName: string, mimeType: string): StudyFileCategory | null {
  const ext = path.extname(originalName).toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (ext === '.pdf' || mime === 'application/pdf') return 'pdf';
  if (['.txt', '.md', '.markdown', '.json'].includes(ext) || mime.startsWith('text/plain') || mime === 'text/markdown') {
    return 'text';
  }
  if (ext === '.docx' || mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return 'docx';
  }
  if (ext === '.pptx' || mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') {
    return 'pptx';
  }
  if (['.csv', '.tsv'].includes(ext) || mime === 'text/csv' || mime === 'text/tab-separated-values') {
    return 'csv';
  }
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || mime.startsWith('image/')) {
    return 'image';
  }
  if (['.mp3', '.wav', '.m4a', '.ogg'].includes(ext) || mime.startsWith('audio/')) {
    return 'audio';
  }
  if (['.mp4', '.mov'].includes(ext) || mime.startsWith('video/')) {
    return 'video';
  }
  if (ext === '.webm') {
    return mime.startsWith('audio/') ? 'audio' : 'video';
  }
  return null;
}

function extractKeywords(text: string): string[] {
  const stop = new Set([
    'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
    'have', 'has', 'had', 'not', 'but', 'you', 'your', 'can', 'will', 'into',
    'about', 'they', 'their', 'them', 'when', 'what', 'which', 'where', 'how',
    'then', 'than', 'also', 'each', 'more', 'most', 'only', 'such', 'been',
    'being', 'over', 'after', 'before', 'between', 'through', 'during', 'under',
  ]);
  const counts = new Map<string, number>();
  const words = text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  for (const w of words) {
    if (stop.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w);
}

export function buildChunksFromSections(
  sections: { pageOrSlide: string; heading: string; text: string }[]
): { chunks: DocumentChunk[]; headings: string[]; wordCount: number } {
  const chunks: DocumentChunk[] = [];
  const headingsSet = new Set<string>();
  let totalWords = 0;

  for (const sec of sections) {
    const clean = sec.text.replace(/\r\n/g, '\n').trim();
    if (!clean) continue;
    if (sec.heading.trim()) headingsSet.add(sec.heading.trim());

    const words = clean.split(/\s+/).filter(Boolean);
    totalWords += words.length;

    const CHUNK_SIZE = 220;
    const STEP = 185;
    if (words.length <= CHUNK_SIZE + 40) {
      chunks.push({
        id: `chk_${crypto.randomBytes(4).toString('hex')}`,
        pageOrSlide: sec.pageOrSlide,
        heading: sec.heading || sec.pageOrSlide,
        text: clean,
        keywords: extractKeywords(`${sec.heading} ${clean}`),
      });
    } else {
      for (let start = 0; start < words.length; start += STEP) {
        const slice = words.slice(start, start + CHUNK_SIZE).join(' ').trim();
        if (!slice) break;
        chunks.push({
          id: `chk_${crypto.randomBytes(4).toString('hex')}`,
          pageOrSlide: sec.pageOrSlide,
          heading: sec.heading || sec.pageOrSlide,
          text: slice,
          keywords: extractKeywords(`${sec.heading} ${slice}`),
        });
        if (start + CHUNK_SIZE >= words.length) break;
      }
    }
  }

  return {
    chunks,
    headings: Array.from(headingsSet).slice(0, 24),
    wordCount: totalWords,
  };
}

function segmentPlainText(rawText: string, defaultLabel = 'Section 1'): {
  pageOrSlide: string;
  heading: string;
  text: string;
}[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const sections: { pageOrSlide: string; heading: string; text: string }[] = [];
  let currentHeading = defaultLabel;
  let currentLines: string[] = [];
  let sectionNum = 1;

  const isHeadingLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 100) return false;
    if (/^#{1,4}\s+/.test(trimmed)) return true;
    if (/^(chapter|unit|section|part|module|lesson|topic)\s+\d+/i.test(trimmed)) return true;
    if (/^\d+\.\s+[A-Z]/.test(trimmed) && !trimmed.endsWith('.')) return true;
    return false;
  };

  for (const line of lines) {
    if (isHeadingLine(line)) {
      if (currentLines.join('\n').trim().length > 0) {
        sections.push({
          pageOrSlide: `Section ${sectionNum}`,
          heading: currentHeading,
          text: currentLines.join('\n').trim(),
        });
        sectionNum += 1;
      }
      currentHeading = line.trim().replace(/^#{1,4}\s+/, '');
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.join('\n').trim().length > 0) {
    sections.push({
      pageOrSlide: `Section ${sectionNum}`,
      heading: currentHeading,
      text: currentLines.join('\n').trim(),
    });
  }

  if (sections.length === 0 && rawText.trim()) {
    sections.push({
      pageOrSlide: 'Section 1',
      heading: defaultLabel,
      text: rawText.trim(),
    });
  }

  return sections;
}

function parseCsvContent(rawCsv: string, fileName: string): {
  sections: { pageOrSlide: string; heading: string; text: string }[];
  tables: ParsedDataTable[];
} {
  const delimiter = fileName.toLowerCase().endsWith('.tsv') ? '\t' : ',';
  const rows: string[][] = [];
  const lines = rawCsv.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);

  for (const line of lines.slice(0, 120)) {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }

  const headers = rows[0] ?? ['Column 1'];
  const dataRows = rows.slice(1, 50);
  const summaryLines = [
    `Table: ${fileName}`,
    `Columns (${headers.length}): ${headers.join(' | ')}`,
    `Total data rows parsed: ${dataRows.length}`,
    ...dataRows.slice(0, 25).map((r, i) => `Row ${i + 1}: ${headers.map((h, idx) => `${h}=${r[idx] ?? ''}`).join(', ')}`),
  ];

  return {
    sections: [
      {
        pageOrSlide: 'Table 1',
        heading: `${fileName} — Tabular Dataset`,
        text: summaryLines.join('\n'),
      },
    ],
    tables: [
      {
        title: fileName,
        headers,
        rows: dataRows.slice(0, 20),
      },
    ],
  };
}

async function extractPptxSlides(buffer: Buffer): Promise<{
  pageOrSlide: string;
  heading: string;
  text: string;
}[]> {
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      return na - nb;
    });

  const sections: { pageOrSlide: string; heading: string; text: string }[] = [];
  for (let i = 0; i < slideEntries.length; i++) {
    const xml = await zip.files[slideEntries[i]].async('string');
    const textMatches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map((m) =>
      m[1]
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim()
    );
    const cleaned = textMatches.filter(Boolean);
    if (cleaned.length === 0) continue;
    const heading = cleaned[0].slice(0, 90);
    sections.push({
      pageOrSlide: `Slide ${i + 1}`,
      heading,
      text: cleaned.join('\n'),
    });
  }
  return sections;
}

async function extractPdfPages(
  buffer: Buffer,
  ai: GoogleGenAI | null
): Promise<{
  sections: { pageOrSlide: string; heading: string; text: string }[];
  notes: string;
}> {
  let extractedText = '';
  let numPages = 1;
  try {
    const pdfParseMod = (await import('pdf-parse')) as unknown as {
      PDFParse?: new (opts: { data: Buffer }) => {
        getText: () => Promise<{ text?: string; total?: number; pages?: { num: number; text: string }[] }>;
        destroy?: () => Promise<void>;
      };
      default?: (b: Buffer) => Promise<{ text: string; numpages?: number }>;
    };
    if (typeof pdfParseMod.PDFParse === 'function') {
      const parser = new pdfParseMod.PDFParse({ data: buffer });
      try {
        const res = await parser.getText();
        if (Array.isArray(res?.pages) && res.pages.length > 0) {
          extractedText = res.pages.map((p) => p.text ?? '').join('\f').trim();
          numPages = res.total || res.pages.length;
        } else {
          extractedText = (res?.text ?? '').trim();
          numPages = res?.total || 1;
        }
      } finally {
        if (typeof parser.destroy === 'function') {
          await parser.destroy().catch(() => undefined);
        }
      }
    } else if (typeof pdfParseMod.default === 'function') {
      const parsed = await pdfParseMod.default(buffer);
      extractedText = (parsed?.text ?? '').trim();
      numPages = parsed?.numpages || 1;
    }
  } catch {
    extractedText = '';
  }

  if (extractedText.length >= 60) {
    const rawPages = extractedText.split(/\f+/g).filter((p) => p.trim().length > 0);
    if (rawPages.length > 1) {
      const sections = rawPages.map((pg, idx) => {
        const firstLine = pg.trim().split('\n').find((l) => l.trim().length > 3) ?? `Page ${idx + 1}`;
        return {
          pageOrSlide: `Page ${idx + 1}`,
          heading: firstLine.trim().slice(0, 90),
          text: pg.trim(),
        };
      });
      return {
        sections,
        notes: `Extracted text directly across ${sections.length} PDF page(s).`,
      };
    }

    const segmented = segmentPlainText(extractedText, 'Page 1');
    return {
      sections: segmented.map((s, idx) => ({
        ...s,
        pageOrSlide: numPages > 1 ? `Page ${Math.min(idx + 1, numPages)}` : s.pageOrSlide,
      })),
      notes: `Extracted text from ${numPages}-page PDF document.`,
    };
  }

  if (!ai) {
    throw new Error(
      'This PDF appears to be a scanned image with no selectable text layer, and GEMINI_API_KEY is not configured for server-side OCR.'
    );
  }

  const ocrResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: buffer.toString('base64'),
          },
        },
        {
          text: 'Perform faithful OCR and structural extraction on this PDF document. Preserve exact chapter/topic headings, definitions, equations, and label page breaks as "--- Page N ---". Do not invent content not visible in the document.',
        },
      ],
    },
  });

  const ocrText = (ocrResponse.text ?? '').trim();
  if (!ocrText) {
    throw new Error('Scanned PDF OCR returned no readable text. Please check document clarity.');
  }

  const pageSplits = ocrText.split(/---\s*Page\s*\d+\s*---/i).filter((s) => s.trim().length > 0);
  const sections =
    pageSplits.length > 1
      ? pageSplits.map((pg, idx) => ({
          pageOrSlide: `Page ${idx + 1} (OCR)`,
          heading: pg.trim().split('\n')[0]?.replace(/^#+\s*/, '').slice(0, 90) || `Page ${idx + 1}`,
          text: pg.trim(),
        }))
      : segmentPlainText(ocrText, 'OCR Page 1');

  return {
    sections,
    notes: 'Extracted via Gemini multimodal OCR (scanned PDF detected).',
  };
}

export async function extractStudyDocumentContent(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  category: StudyFileCategory;
  ai: GoogleGenAI | null;
}): Promise<{
  chunks: DocumentChunk[];
  headings: string[];
  wordCount: number;
  pageOrSectionCount: number;
  parsedTables?: ParsedDataTable[];
  processingNotes: string;
}> {
  const { buffer, originalName, mimeType, category, ai } = params;

  if (category === 'text') {
    const raw = buffer.toString('utf-8');
    const sections = segmentPlainText(raw, originalName.replace(/\.[^.]+$/, ''));
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: Math.max(1, sections.length),
      processingNotes: `Parsed ${built.wordCount} words across ${sections.length} section(s) from text/markdown.`,
    };
  }

  if (category === 'csv') {
    const raw = buffer.toString('utf-8');
    const parsed = parseCsvContent(raw, originalName);
    const built = buildChunksFromSections(parsed.sections);
    return {
      ...built,
      pageOrSectionCount: parsed.tables.length,
      parsedTables: parsed.tables,
      processingNotes: `Parsed structured table (${parsed.tables[0]?.headers.length ?? 0} columns, ${parsed.tables[0]?.rows.length ?? 0} rows).`,
    };
  }

  if (category === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    const raw = (result.value ?? '').trim();
    if (!raw) throw new Error('No readable text found inside this DOCX file.');
    const sections = segmentPlainText(raw, originalName.replace(/\.[^.]+$/, ''));
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: Math.max(1, sections.length),
      processingNotes: `Extracted ${built.wordCount} words from DOCX across ${sections.length} section(s).`,
    };
  }

  if (category === 'pptx') {
    const sections = await extractPptxSlides(buffer);
    if (sections.length === 0) throw new Error('No slide text could be extracted from this PPTX file.');
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: sections.length,
      processingNotes: `Extracted ${sections.length} slide(s) (${built.wordCount} words) from PPTX presentation.`,
    };
  }

  if (category === 'pdf') {
    const pdfRes = await extractPdfPages(buffer, ai);
    const built = buildChunksFromSections(pdfRes.sections);
    return {
      ...built,
      pageOrSectionCount: Math.max(1, pdfRes.sections.length),
      processingNotes: pdfRes.notes,
    };
  }

  if (category === 'image') {
    if (!ai) {
      throw new Error('GEMINI_API_KEY is not configured on the server for image OCR extraction.');
    }
    const ocrRes = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/png',
              data: buffer.toString('base64'),
            },
          },
          {
            text: 'Perform accurate OCR on this study image or scanned page. Transcribe all visible headings, text, formulas, labels, and tables faithfully. Preserve original terminology.',
          },
        ],
      },
    });
    const text = (ocrRes.text ?? '').trim();
    if (!text) throw new Error('No readable text could be extracted from this image.');
    const sections = segmentPlainText(text, `Image OCR · ${originalName}`);
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: 1,
      processingNotes: `Extracted ${built.wordCount} words via Gemini image OCR.`,
    };
  }

  if (category === 'audio') {
    if (!ai) {
      throw new Error('GEMINI_API_KEY is not configured on the server for audio transcription.');
    }
    const transcribeRes = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'audio/mpeg',
              data: buffer.toString('base64'),
            },
          },
          { text: 'Transcribe this educational audio recording accurately with clear paragraph breaks.' },
        ],
      },
    });
    const text = (transcribeRes.text ?? '').trim();
    if (!text) throw new Error('Audio transcription returned no speech content.');
    const sections = segmentPlainText(text, `Audio Transcript · ${originalName}`);
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: Math.max(1, sections.length),
      processingNotes: `Transcribed ${built.wordCount} words using Gemini 3.5 Transcribe.`,
    };
  }

  if (category === 'video') {
    if (!ai) {
      throw new Error('GEMINI_API_KEY is not configured on the server for video transcription.');
    }
    const videoRes = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'video/mp4',
              data: buffer.toString('base64'),
            },
          },
          {
            text: 'Transcribe the spoken lecture and key visible slide text/equations from this study video in chronological sections with approximate timestamps (e.g., "[00:00] Topic"). Stay strictly grounded in what is spoken or shown.',
          },
        ],
      },
    });
    const text = (videoRes.text ?? '').trim();
    if (!text) throw new Error('Video extraction returned no readable speech or slide content.');
    const sections = segmentPlainText(text, `Video Transcript · ${originalName}`);
    const built = buildChunksFromSections(sections);
    return {
      ...built,
      pageOrSectionCount: Math.max(1, sections.length),
      processingNotes: `Extracted ${built.wordCount} words from study video speech & slides.`,
    };
  }

  throw new Error('Unsupported file format.');
}

export async function listStudyDocuments(): Promise<StudyDocumentRecord[]> {
  return readJsonFile<StudyDocumentRecord[]>(DOCS_FILE, []);
}

export async function saveStudyDocuments(docs: StudyDocumentRecord[]): Promise<void> {
  await writeJsonAtomic(DOCS_FILE, docs);
}

export async function listAdaptiveCourses(): Promise<AdaptiveCourse[]> {
  return readJsonFile<AdaptiveCourse[]>(COURSES_FILE, []);
}

export async function saveAdaptiveCourses(courses: AdaptiveCourse[]): Promise<void> {
  await writeJsonAtomic(COURSES_FILE, courses);
}

export async function listMasteryRecords(): Promise<UnitMasteryRecord[]> {
  return readJsonFile<UnitMasteryRecord[]>(MASTERY_FILE, []);
}

export async function saveMasteryRecords(records: UnitMasteryRecord[]): Promise<void> {
  await writeJsonAtomic(MASTERY_FILE, records);
}

export async function listXpAuditEntries(): Promise<XpAuditEntry[]> {
  return readJsonFile<XpAuditEntry[]>(XP_FILE, []);
}

export async function saveXpAuditEntries(entries: XpAuditEntry[]): Promise<void> {
  await writeJsonAtomic(XP_FILE, entries);
}

export async function writeUploadedBinary(buffer: Buffer, originalName: string): Promise<string> {
  await ensureVaultDirs();
  const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
  const storedFileName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = resolveSafeFilePath(storedFileName);
  await fs.writeFile(fullPath, buffer);
  return storedFileName;
}

export async function deleteUploadedBinary(storedFileName: string): Promise<void> {
  if (!storedFileName) return;
  try {
    const fullPath = resolveSafeFilePath(storedFileName);
    await fs.unlink(fullPath);
  } catch {
    // Already removed
  }
}

export async function computeStorageQuotaStatus(): Promise<StorageQuotaStatus> {
  const [docs, courses] = await Promise.all([listStudyDocuments(), listAdaptiveCourses()]);
  const usedBytes = docs.reduce((sum, d) => sum + (Number(d.sizeBytes) || 0), 0);
  const usedPct = Math.min(100, Math.round((usedBytes / TOTAL_STORAGE_QUOTA_BYTES) * 1000) / 10);
  return {
    usedBytes,
    quotaBytes: TOTAL_STORAGE_QUOTA_BYTES,
    usedPct,
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    documentCount: docs.length,
    courseCount: courses.length,
    supportedFormats: SUPPORTED_FORMATS,
  };
}

export function retrieveRelevantPassages(
  docs: StudyDocumentRecord[],
  query: string,
  limit = 6
): RagPassageHit[] {
  const qTokens = (query.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).filter(
    (t) => !['the', 'and', 'for', 'what', 'how', 'why', 'this', 'that', 'with', 'from'].includes(t)
  );

  const hits: RagPassageHit[] = [];

  for (const doc of docs) {
    if (doc.status !== 'ready') continue;
    for (const chunk of doc.chunks) {
      const haystack = `${chunk.heading} ${chunk.text}`.toLowerCase();
      let score = 0;
      if (qTokens.length === 0) {
        score = 1;
      } else {
        for (const tok of qTokens) {
          if (chunk.heading.toLowerCase().includes(tok)) score += 3.5;
          if (chunk.keywords.includes(tok)) score += 2.5;
          const occurrences = haystack.split(tok).length - 1;
          if (occurrences > 0) score += Math.min(4, occurrences * 1.2);
        }
      }

      if (score > 0) {
        hits.push({
          documentId: doc.id,
          documentName: doc.originalName,
          chunkId: chunk.id,
          pageOrSlide: chunk.pageOrSlide,
          heading: chunk.heading,
          excerpt: chunk.text.slice(0, 650),
          score: Math.round(score * 10) / 10,
        });
      }
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function normalizePathwayId(input?: string): CoreLearningPathwayId {
  const valid: CoreLearningPathwayId[] = [
    'mathematics',
    'english_literature',
    'sat_prep',
    'ielts_det',
    'essay_writing',
    'act_prep',
    'toefl_prep',
    'german_testdaf',
    'chinese_hsk',
    'entrance_exams',
    'business_academy',
    'computer_science',
    'custom',
  ];
  if (input && valid.includes(input as CoreLearningPathwayId)) {
    return input as CoreLearningPathwayId;
  }
  return 'custom';
}
