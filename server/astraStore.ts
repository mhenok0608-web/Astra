import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import type {
  AstraChatMessage,
  AstraConversation,
  AstraConversationSummary,
  AstraDepthMode,
  AstraPracticeQuestion,
  AstraStatePayload,
  BlackNotebookEntry,
  BlueNotebookEntry,
  SpacedRetentionRecord,
} from '../src/types/astraMentor';

const VAULT_ROOT = path.resolve(process.cwd(), '.study_vault');
const ASTRA_STATE_FILE = path.resolve(VAULT_ROOT, 'astra_mentor_state.json');

const SPACED_INTERVALS = [3, 7, 14, 30];

function addDaysIso(baseIso: string, days: number): string {
  const base = new Date(`${baseIso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

async function ensureVaultDir() {
  await fs.mkdir(VAULT_ROOT, { recursive: true });
}

export async function readAstraState(): Promise<AstraStatePayload> {
  await ensureVaultDir();
  try {
    const raw = await fs.readFile(ASTRA_STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AstraStatePayload>;
    return {
      blackNotebook: Array.isArray(parsed.blackNotebook) ? parsed.blackNotebook : [],
      blueNotebook: Array.isArray(parsed.blueNotebook) ? parsed.blueNotebook : [],
      retentionRecords: Array.isArray(parsed.retentionRecords) ? parsed.retentionRecords : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
    };
  } catch {
    return {
      blackNotebook: [],
      blueNotebook: [],
      retentionRecords: [],
      conversations: [],
    };
  }
}

export async function writeAstraState(state: AstraStatePayload): Promise<void> {
  await ensureVaultDir();
  const tmp = `${ASTRA_STATE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), 'utf-8');
  await fs.rename(tmp, ASTRA_STATE_FILE);
}

export async function upsertBlackNotebookEntry(input: {
  id?: string;
  conceptTag: string;
  subject: string;
  exactMistake: string;
  whyItHappened: string;
  simpleCorrection: string;
  correctRule: string;
  newExample: string;
  practiceQuestion: AstraPracticeQuestion;
  sourceContext?: string;
}): Promise<{ entry: BlackNotebookEntry; state: AstraStatePayload }> {
  const state = await readAstraState();
  const nowIso = new Date().toISOString();
  const today = todayIso();

  const existingIdx = input.id
    ? state.blackNotebook.findIndex((b) => b.id === input.id)
    : state.blackNotebook.findIndex(
        (b) =>
          b.conceptTag.trim().toLowerCase() === input.conceptTag.trim().toLowerCase() &&
          b.subject.trim().toLowerCase() === input.subject.trim().toLowerCase()
      );

  if (existingIdx >= 0) {
    const prev = state.blackNotebook[existingIdx];
    const updated: BlackNotebookEntry = {
      ...prev,
      exactMistake: input.exactMistake.trim() || prev.exactMistake,
      whyItHappened: input.whyItHappened.trim() || prev.whyItHappened,
      simpleCorrection: input.simpleCorrection.trim() || prev.simpleCorrection,
      correctRule: input.correctRule.trim() || prev.correctRule,
      newExample: input.newExample.trim() || prev.newExample,
      practiceQuestion: input.practiceQuestion || prev.practiceQuestion,
      sourceContext: input.sourceContext?.trim() || prev.sourceContext,
      // Re-logging an active mistake reopens weakness immediately
      status: 'active_weakness',
      consecutiveCorrectSessions: 0,
      lastAttemptDate: today,
      nextReviewDate: addDaysIso(today, 2),
      updatedAt: nowIso,
    };
    state.blackNotebook[existingIdx] = updated;
    await writeAstraState(state);
    return { entry: updated, state };
  }

  const created: BlackNotebookEntry = {
    id: `blk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    conceptTag: input.conceptTag.trim().slice(0, 140),
    subject: input.subject.trim().slice(0, 80) || 'General Study',
    exactMistake: input.exactMistake.trim().slice(0, 500),
    whyItHappened: input.whyItHappened.trim().slice(0, 500),
    simpleCorrection: input.simpleCorrection.trim().slice(0, 500),
    correctRule: input.correctRule.trim().slice(0, 500),
    newExample: input.newExample.trim().slice(0, 600),
    practiceQuestion: input.practiceQuestion,
    sourceContext: (input.sourceContext || 'Astra Adaptive Mentor').trim().slice(0, 160),
    reassessmentCount: 0,
    consecutiveCorrectSessions: 0,
    requiredCorrectSessions: 3, // NEVER erase weakness after 1 correct answer
    lastAttemptDate: today,
    nextReviewDate: addDaysIso(today, 2),
    status: 'active_weakness',
    history: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  state.blackNotebook.unshift(created);
  await writeAstraState(state);
  return { entry: created, state };
}

/**
 * Enforces the multi-session retention rule:
 * A weakness in the Black Notebook is NEVER erased or marked resolved after 1 correct answer.
 * It requires `requiredCorrectSessions` (default 3) substantiated correct reassessments across separate sessions.
 */
export async function recordBlackNotebookReassessment(params: {
  id: string;
  correct: boolean;
  questionPrompt?: string;
  note?: string;
  sessionDate?: string;
}): Promise<{ entry: BlackNotebookEntry; state: AstraStatePayload; sessionCounted: boolean; message: string }> {
  const state = await readAstraState();
  const idx = state.blackNotebook.findIndex((b) => b.id === params.id);
  if (idx === -1) {
    throw new Error('Black Notebook entry not found.');
  }

  const entry = state.blackNotebook[idx];
  const date = (params.sessionDate || todayIso()).slice(0, 10);
  const nowIso = new Date().toISOString();

  const alreadyPassedOnSameDate = entry.history.some((h) => h.date === date && h.correct);

  const nextHistory = [
    ...entry.history,
    {
      date,
      timestamp: nowIso,
      correct: params.correct,
      questionPrompt: (params.questionPrompt || entry.practiceQuestion.prompt).slice(0, 300),
      note: params.note?.slice(0, 240),
    },
  ].slice(-25);

  let nextConsecutive = entry.consecutiveCorrectSessions;
  let sessionCounted = false;
  let nextStatus: BlackNotebookEntry['status'] = entry.status;
  let nextReviewDays = 2;
  let message = '';

  if (!params.correct) {
    nextConsecutive = 0;
    nextStatus = 'active_weakness';
    nextReviewDays = 2;
    message =
      'Mistake recorded. Weakness stays active in your Black Notebook and is scheduled for re-testing in 2 days with a fresh variation.';
  } else {
    if (!alreadyPassedOnSameDate) {
      nextConsecutive = entry.consecutiveCorrectSessions + 1;
      sessionCounted = true;
    } else {
      sessionCounted = false;
    }

    if (nextConsecutive >= entry.requiredCorrectSessions) {
      nextStatus = 'resolved';
      nextReviewDays = 14;
      message = `Verified across ${nextConsecutive} separate sessions. Marked resolved while preserved in your Black Notebook history for long-term checkups.`;
    } else {
      nextStatus = 'improving';
      nextReviewDays = nextConsecutive === 1 ? 3 : 7;
      message = alreadyPassedOnSameDate
        ? `Correct again today (${nextConsecutive}/${entry.requiredCorrectSessions} distinct sessions). A single day cannot erase a weakness — return on ${addDaysIso(date, nextReviewDays)} to prove retention.`
        : `Good recall (${nextConsecutive}/${entry.requiredCorrectSessions} separate sessions verified). Kept in your Black Notebook — next spaced reassessment scheduled for ${addDaysIso(date, nextReviewDays)}.`;
    }
  }

  const updated: BlackNotebookEntry = {
    ...entry,
    reassessmentCount: entry.reassessmentCount + 1,
    consecutiveCorrectSessions: nextConsecutive,
    lastAttemptDate: date,
    nextReviewDate: addDaysIso(date, nextReviewDays),
    status: nextStatus,
    history: nextHistory,
    updatedAt: nowIso,
  };

  state.blackNotebook[idx] = updated;
  await writeAstraState(state);
  return { entry: updated, state, sessionCounted, message };
}

export async function addBlueNotebookEntry(input: {
  title: string;
  subject: string;
  discoverySummary: string;
  whyItMatters: string;
  connectionToGoals?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  tags?: string[];
}): Promise<{ entry: BlueNotebookEntry; state: AstraStatePayload }> {
  const state = await readAstraState();
  const nowIso = new Date().toISOString();

  const created: BlueNotebookEntry = {
    id: `blu_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    title: input.title.trim().slice(0, 160),
    subject: (input.subject || 'Personal Discovery').trim().slice(0, 80),
    discoverySummary: input.discoverySummary.trim().slice(0, 800),
    whyItMatters: input.whyItMatters.trim().slice(0, 600),
    connectionToGoals: (input.connectionToGoals || '').trim().slice(0, 400),
    sourceTitle: input.sourceTitle?.trim().slice(0, 160),
    sourceUrl: input.sourceUrl?.trim().slice(0, 400),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
      : [],
    date: todayIso(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  state.blueNotebook.unshift(created);
  await writeAstraState(state);
  return { entry: created, state };
}

export async function deleteBlueNotebookEntry(id: string): Promise<AstraStatePayload> {
  const state = await readAstraState();
  state.blueNotebook = state.blueNotebook.filter((b) => b.id !== id);
  await writeAstraState(state);
  return state;
}

/**
 * Records either initial mastery or a spaced retrieval review.
 * CRITICAL RULE: `previouslyMastered` stays `true` permanently once mastered,
 * tracked completely separately from `currentRetentionPct` and `retentionStatus`.
 * If performance declines (< 70%), revision is explicitly reopened without erasing `previouslyMastered`.
 */
export async function recordSpacedRetention(input: {
  id?: string;
  topic: string;
  subject: string;
  pathwayId?: string;
  scorePct: number;
  variationType?: string;
  reviewDate?: string;
}): Promise<{ record: SpacedRetentionRecord; state: AstraStatePayload }> {
  const state = await readAstraState();
  const nowIso = new Date().toISOString();
  const date = (input.reviewDate || todayIso()).slice(0, 10);
  const clampedScore = Math.max(0, Math.min(100, Math.round(Number(input.scorePct) || 0)));
  const passed = clampedScore >= 75;

  const existingIdx = input.id
    ? state.retentionRecords.findIndex((r) => r.id === input.id)
    : state.retentionRecords.findIndex(
        (r) =>
          r.topic.trim().toLowerCase() === input.topic.trim().toLowerCase() &&
          r.subject.trim().toLowerCase() === input.subject.trim().toLowerCase()
      );

  if (existingIdx >= 0) {
    const prev = state.retentionRecords[existingIdx];
    const currentIntervalIdx = SPACED_INTERVALS.indexOf(prev.intervalDays);
    const nextIntervalDays = passed
      ? SPACED_INTERVALS[Math.min(SPACED_INTERVALS.length - 1, Math.max(0, currentIntervalIdx) + 1)]
      : 3;

    const declined = clampedScore < 70;
    const nextStatus: SpacedRetentionRecord['retentionStatus'] = declined
      ? 'Declining — Revision Reopened'
      : passed
      ? 'Strong'
      : 'Due for Review';

    const updated: SpacedRetentionRecord = {
      ...prev,
      // Permanently keep previouslyMastered true once achieved!
      previouslyMastered: prev.previouslyMastered || clampedScore >= 80,
      currentRetentionPct: clampedScore,
      retentionStatus: nextStatus,
      intervalDays: nextIntervalDays,
      nextReviewDate: addDaysIso(date, nextIntervalDays),
      lastReviewedAt: nowIso,
      revisionReopenedCount: declined
        ? prev.revisionReopenedCount + 1
        : prev.revisionReopenedCount,
      reviewHistory: [
        ...prev.reviewHistory,
        {
          date,
          timestamp: nowIso,
          scorePct: clampedScore,
          variationType: (input.variationType || 'Unfamiliar Variation Check').slice(0, 100),
          passed,
        },
      ].slice(-20),
      updatedAt: nowIso,
    };

    state.retentionRecords[existingIdx] = updated;
    await writeAstraState(state);
    return { record: updated, state };
  }

  const initiallyMastered = clampedScore >= 80;
  const created: SpacedRetentionRecord = {
    id: `ret_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    topic: input.topic.trim().slice(0, 160),
    subject: (input.subject || 'General Study').trim().slice(0, 80),
    pathwayId: input.pathwayId,
    previouslyMastered: initiallyMastered,
    masteredAt: initiallyMastered ? date : '',
    currentRetentionPct: clampedScore,
    retentionStatus: clampedScore < 70 ? 'Declining — Revision Reopened' : 'Strong',
    intervalDays: SPACED_INTERVALS[0],
    nextReviewDate: addDaysIso(date, SPACED_INTERVALS[0]),
    lastReviewedAt: nowIso,
    revisionReopenedCount: clampedScore < 70 ? 1 : 0,
    reviewHistory: [
      {
        date,
        timestamp: nowIso,
        scorePct: clampedScore,
        variationType: (input.variationType || 'Initial Mastery Verification').slice(0, 100),
        passed,
      },
    ],
    updatedAt: nowIso,
  };

  state.retentionRecords.unshift(created);
  await writeAstraState(state);
  return { record: created, state };
}

// ============================================================================
// PERSISTENT MULTI-CONVERSATION CHAT HISTORY CRUD & SEARCH
// ============================================================================

const MAX_CONVERSATIONS = 2000;
const MAX_MESSAGES_PER_THREAD = 500;

export function generateConversationTitle(text: string): string {
  const cleaned = text
    .replace(/\s+/g, ' ')
    .replace(/^(please|can you|could you|help me|astra[,\s]+|explain|tell me)\s+/i, '')
    .trim();
  if (!cleaned) return 'New Conversation';
  const sentence = cleaned.split(/[.!?\n]/)[0]?.trim() || cleaned;
  if (sentence.length <= 54) {
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  const clipped = sentence.slice(0, 52).replace(/\s+\S*$/, '').trim();
  return `${clipped.charAt(0).toUpperCase() + clipped.slice(1)}…`;
}

function toConversationSummary(conv: AstraConversation): AstraConversationSummary {
  const lastMsg = conv.messages[conv.messages.length - 1];
  const previewSource = lastMsg?.text || 'No messages yet';
  const preview = previewSource.replace(/\s+/g, ' ').trim().slice(0, 110);
  return {
    id: conv.id,
    title: conv.title,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    lastSection: conv.lastSection,
    depthMode: conv.depthMode,
    messageCount: conv.messages.length,
    preview: preview.length < previewSource.trim().length ? `${preview}…` : preview,
  };
}

function sanitizeMessageForStorage(msg: AstraChatMessage): AstraChatMessage {
  // Never write huge base64 image payloads into JSON state file; keep small thumbnails only (< 180KB)
  const cleanAttachments = Array.isArray(msg.attachments)
    ? msg.attachments.map((att) => ({
        ...att,
        previewDataUrl:
          att.previewDataUrl &&
          att.previewDataUrl.startsWith('data:image/') &&
          att.previewDataUrl.length < 180_000
            ? att.previewDataUrl
            : undefined,
        extractedSnippet: att.extractedSnippet ? att.extractedSnippet.slice(0, 600) : undefined,
      }))
    : undefined;

  return {
    ...msg,
    text: String(msg.text || '').slice(0, 24_000),
    attachments: cleanAttachments,
  };
}

function extractSnippet(text: string, queryLower: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const idx = clean.toLowerCase().indexOf(queryLower);
  if (idx === -1) return clean.slice(0, 96);
  const start = Math.max(0, idx - 26);
  const end = Math.min(clean.length, idx + queryLower.length + 52);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < clean.length ? '…' : '';
  return `${prefix}${clean.slice(start, end)}${suffix}`;
}

export interface AstraConversationPageResult {
  conversations: AstraConversationSummary[];
  total: number;
  hasMore: boolean;
  offset: number;
  limit: number;
}

export async function listAstraConversationsPage(params?: {
  searchQuery?: string;
  limit?: number;
  offset?: number;
}): Promise<AstraConversationPageResult> {
  const state = await readAstraState();
  const q = (params?.searchQuery ?? '').trim().toLowerCase();
  const safeOffset = Math.max(0, Math.floor(params?.offset ?? 0));
  const rawLimit = params?.limit;
  const safeLimit =
    rawLimit === undefined
      ? 25
      : Math.max(1, Math.min(200, Math.floor(rawLimit)));

  const sorted = [...state.conversations].sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );

  let matched: AstraConversationSummary[];
  if (!q) {
    matched = sorted.map(toConversationSummary);
  } else {
    matched = [];
    for (const conv of sorted) {
      const titleHit = conv.title.toLowerCase().includes(q);
      const matchingMessage = conv.messages.find((m) => m.text.toLowerCase().includes(q));
      const matchingAttachment = conv.messages
        .flatMap((m) => m.attachments ?? [])
        .find((a) => a.name.toLowerCase().includes(q));

      if (!titleHit && !matchingMessage && !matchingAttachment) continue;

      const base = toConversationSummary(conv);
      if (matchingMessage) {
        matched.push({
          ...base,
          matchSource: 'message',
          matchedSnippet: extractSnippet(matchingMessage.text, q),
        });
      } else if (matchingAttachment) {
        matched.push({
          ...base,
          matchSource: 'attachment',
          matchedSnippet: `File: ${matchingAttachment.name}`,
        });
      } else {
        matched.push({
          ...base,
          matchSource: 'title',
        });
      }
    }
  }

  const total = matched.length;
  const page = matched.slice(safeOffset, safeOffset + safeLimit);
  return {
    conversations: page,
    total,
    hasMore: safeOffset + page.length < total,
    offset: safeOffset,
    limit: safeLimit,
  };
}

export async function listAstraConversations(searchQuery?: string): Promise<AstraConversationSummary[]> {
  const result = await listAstraConversationsPage({
    searchQuery,
    limit: MAX_CONVERSATIONS,
    offset: 0,
  });
  return result.conversations;
}

export async function getAstraConversation(id: string): Promise<AstraConversation | null> {
  const state = await readAstraState();
  return state.conversations.find((c) => c.id === id) ?? null;
}

export async function createAstraConversation(input?: {
  title?: string;
  depthMode?: AstraDepthMode;
  lastSection?: string;
}): Promise<AstraConversation> {
  const state = await readAstraState();
  const nowIso = new Date().toISOString();
  const conv: AstraConversation = {
    id: `conv_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    title: input?.title?.trim().slice(0, 80) || 'New Conversation',
    createdAt: nowIso,
    updatedAt: nowIso,
    lastSection: input?.lastSection,
    depthMode: input?.depthMode === 'low' || input?.depthMode === 'high' ? input.depthMode : 'medium',
    messages: [],
  };
  state.conversations = [conv, ...state.conversations].slice(0, MAX_CONVERSATIONS);
  await writeAstraState(state);
  return conv;
}

export async function updateAstraConversation(
  id: string,
  patch: {
    title?: string;
    depthMode?: AstraDepthMode;
    lastSection?: string;
  }
): Promise<AstraConversation | null> {
  const state = await readAstraState();
  const idx = state.conversations.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const prev = state.conversations[idx];
  const updated: AstraConversation = {
    ...prev,
    title: typeof patch.title === 'string' && patch.title.trim() ? patch.title.trim().slice(0, 80) : prev.title,
    depthMode:
      patch.depthMode === 'low' || patch.depthMode === 'medium' || patch.depthMode === 'high'
        ? patch.depthMode
        : prev.depthMode,
    lastSection: typeof patch.lastSection === 'string' ? patch.lastSection : prev.lastSection,
    updatedAt: new Date().toISOString(),
  };
  state.conversations[idx] = updated;
  await writeAstraState(state);
  return updated;
}

export async function appendAstraConversationMessages(params: {
  conversationId?: string;
  depthMode: AstraDepthMode;
  lastSection?: string;
  userMessage: AstraChatMessage;
  assistantMessage: AstraChatMessage;
}): Promise<AstraConversation> {
  const state = await readAstraState();
  const nowIso = new Date().toISOString();

  let idx = params.conversationId
    ? state.conversations.findIndex((c) => c.id === params.conversationId)
    : -1;

  if (idx === -1) {
    const newConv: AstraConversation = {
      id: params.conversationId || `conv_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      title: generateConversationTitle(params.userMessage.text || 'Attached file question'),
      createdAt: nowIso,
      updatedAt: nowIso,
      lastSection: params.lastSection,
      depthMode: params.depthMode,
      messages: [],
    };
    state.conversations.unshift(newConv);
    idx = 0;
  }

  const target = state.conversations[idx];
  const isDefaultTitle = !target.title || target.title === 'New Conversation';
  const nextMessages = [
    ...target.messages,
    sanitizeMessageForStorage(params.userMessage),
    sanitizeMessageForStorage(params.assistantMessage),
  ].slice(-MAX_MESSAGES_PER_THREAD);

  const updated: AstraConversation = {
    ...target,
    title: isDefaultTitle
      ? generateConversationTitle(params.userMessage.text || params.userMessage.attachments?.[0]?.name || 'New Conversation')
      : target.title,
    depthMode: params.depthMode,
    lastSection: params.lastSection ?? target.lastSection,
    updatedAt: nowIso,
    messages: nextMessages,
  };

  state.conversations.splice(idx, 1);
  state.conversations.unshift(updated);
  state.conversations = state.conversations.slice(0, MAX_CONVERSATIONS);
  await writeAstraState(state);
  return updated;
}

export async function deleteAstraConversation(id: string): Promise<boolean> {
  const state = await readAstraState();
  const before = state.conversations.length;
  state.conversations = state.conversations.filter((c) => c.id !== id);
  if (state.conversations.length === before) return false;
  await writeAstraState(state);
  return true;
}
