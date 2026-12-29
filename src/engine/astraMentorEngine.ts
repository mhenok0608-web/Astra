import type { FoundationStateData } from '../db/indexedDb';
import { createId } from '../db/indexedDb';
import type { EvidenceProgressSummary, LearningIntelligenceReport } from './evidenceEngine';
import { buildCalendarUpcomingItems } from './journalAndAuditEngine';
import type {
  ActiveUniversityContext,
  NavSectionKey,
} from '../context/FoundationContext';
import type { StudyDocumentRecord } from '../types/adaptiveLearning';
import type { AssessmentDomain, JournalEntry } from '../types/foundation';
import type {
  AstraContextualAction,
  AstraDepthMode,
  AstraStudentEvidenceSnapshot,
  AstraTeachingMethod,
  BlackNotebookEntry,
  BlueNotebookEntry,
  SpacedRetentionRecord,
} from '../types/astraMentor';
import { buildWritingHistorySnapshotForAstra } from '../utils/handwritingStore';
import { buildConnectedLearningSnapshot } from '../utils/connectedLearningSnapshot';

export const ASTRA_DEPTH_LABELS: Record<
  AstraDepthMode,
  { short: string; label: 'FAST' | 'MEDIUM' | 'DEEP'; description: string; detailBadge: string; personality: string }
> = {
  low: {
    short: 'FAST',
    label: 'FAST',
    personality: 'Strict Direct Coach',
    description: 'Laser-direct verdict, real gaps, zero fluff, and one immediate fix.',
    detailBadge: 'Strict · Fast',
  },
  medium: {
    short: 'MEDIUM',
    label: 'MEDIUM',
    personality: 'Strict Academic Mentor',
    description: 'Honest diagnostics, dynamic visuals, and structured step-by-step rigor.',
    detailBadge: 'Balanced · Rigorous',
  },
  high: {
    short: 'DEEP',
    label: 'DEEP',
    personality: 'Truth-Seeker & Admissions Strategist',
    description:
      'Full first-principles depth: real exam traps, competitive admissions benchmarks, and honest gap analysis.',
    detailBadge: 'Full Depth · Strict',
  },
};

export function normalizeAstraDepthMode(input?: string | null): AstraDepthMode {
  const v = (input ?? '').trim().toLowerCase();
  if (v === 'low' || v === 'normal' || v === 'fast') return 'low';
  if (v === 'high' || v === 'strong' || v === 'deep') return 'high';
  return 'medium';
}

/**
 * Automatically selects the best effort/depth mode from the student's request
 * while letting the student override manually at any time.
 */
export function inferAstraDepthMode(
  text: string,
  hasAttachments = false
): { mode: AstraDepthMode; label: 'FAST' | 'MEDIUM' | 'DEEP'; reason: string } {
  const q = text.trim().toLowerCase();

  if (hasAttachments) {
    return {
      mode: 'high',
      label: 'DEEP',
      reason: 'Uploaded material benefits from careful foundational breakdown.',
    };
  }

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
      mode: 'low',
      label: 'FAST',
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
      mode: 'high',
      label: 'DEEP',
      reason: 'Complex analysis, derivation, or multi-part decision detected.',
    };
  }

  return {
    mode: 'medium',
    label: 'MEDIUM',
    reason: 'Step-by-step mentor explanation with practical examples and exercises.',
  };
}

export function isLearningTopicRequest(text: string, hasAttachments = false): boolean {
  if (hasAttachments) return true;
  const q = text.trim().toLowerCase();
  if (q.length < 8) return false;
  return /\b(teach me|help me learn|i want to learn|learn about|explain|walk me through|study guide|flashcard|quiz me|test me|exam prep|lesson on|understand|basics of|from scratch|how does .* work|what are the stages)\b/.test(
    q
  );
}

/**
 * Detects mathematics questions across calculus, algebra, logs, trig,
 * probability, geometry, linear algebra, equations, and symbolic expressions.
 */
export function isMathQuestion(text: string): boolean {
  const q = text.trim().toLowerCase();
  if (q.length < 2) return false;
  const mathKeywords =
    /\b(differentiate|derivative|integrate|integral|antiderivative|calculus|limit|chain rule|product rule|quotient rule|logarithm|logarithmic|exponential|quadratic|polynomial|equation|solve for|factor|simplify|inequality|matrix|determinant|eigenvalue|vector|probability|permutation|combination|variance|standard deviation|binomial|theorem|trigonometry|sine|cosine|tangent|pythagorean|triangle|slope|intercept|parabola|gradient|partial derivative|series|taylor|convergence|induction|proof|algebra|geometry|fraction|exponent|radical|big[- ]o)\b/;
  const mathSymbols =
    /(d\/dx|dy\/dx|\bln\s*\(|\blog\s*\(|\bsin\s*\(|\bcos\s*\(|\btan\s*\(|\bsec\s*\(|[²³√∫∑∏πθΔ]|x\s*\^\s*\d|\d\s*x\s*[+\-*/=^])/i;
  return mathKeywords.test(q) || mathSymbols.test(text);
}

export function buildConversationTitleFromMessage(message: string): string {
  const cleaned = message
    .replace(/\s+/g, ' ')
    .replace(/^(please|can you|could you|help me|astra[,\s]+|explain|tell me)\s+/i, '')
    .trim();
  if (!cleaned) return 'New Conversation';
  const sentence = cleaned.split(/[.!?\n]/)[0]?.trim() || cleaned;
  if (sentence.length <= 52) {
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  const clipped = sentence.slice(0, 50).replace(/\s+\S*$/, '').trim();
  return `${clipped.charAt(0).toUpperCase() + clipped.slice(1)}…`;
}

export const ASTRA_TEACHING_METHODS: {
  id: AstraTeachingMethod;
  label: string;
}[] = [
  { id: 'basics', label: 'First Principles' },
  { id: 'analogy', label: 'Everyday Analogy' },
  { id: 'diagram', label: 'Visual Diagram' },
  { id: 'worked_example', label: 'Worked Example' },
  { id: 'story', label: 'Real-World Story' },
  { id: 'step_breakdown', label: 'Step-by-Step' },
];

export function pickNextTeachingMethod(
  triedMethods: AstraTeachingMethod[]
): AstraTeachingMethod {
  const order: AstraTeachingMethod[] = [
    'analogy',
    'diagram',
    'worked_example',
    'step_breakdown',
    'story',
    'basics',
  ];
  for (const method of order) {
    if (!triedMethods.includes(method)) return method;
  }
  return order[triedMethods.length % order.length];
}

export function isDateDueOrPast(isoDate: string, todayIso?: string): boolean {
  const today = todayIso ?? new Date().toISOString().slice(0, 10);
  if (!isoDate) return false;
  return isoDate.slice(0, 10) <= today;
}

export function getEffectiveRetentionStatus(
  record: SpacedRetentionRecord,
  todayIso?: string
): SpacedRetentionRecord['retentionStatus'] {
  if (
    record.retentionStatus === 'Declining — Revision Reopened' ||
    record.currentRetentionPct < 70
  ) {
    return 'Declining — Revision Reopened';
  }
  if (isDateDueOrPast(record.nextReviewDate, todayIso)) {
    return 'Due for Review';
  }
  return 'Strong';
}

export function inferDomainFromText(text: string): AssessmentDomain {
  const q = text.toLowerCase();
  if (q.includes('sat')) return 'SAT';
  if (q.includes('act')) return 'ACT';
  if (q.includes('ielts')) return 'IELTS';
  if (q.includes('toefl')) return 'TOEFL';
  if (q.includes('det') || q.includes('duolingo')) return 'DET';
  if (q.includes('german') || q.includes('testdaf')) return 'German';
  if (q.includes('hsk') || q.includes('mandarin')) return 'HSK';
  if (q.includes('english') || q.includes('literature') || q.includes('rhetoric')) {
    return 'English';
  }
  if (q.includes('essay') || q.includes('writing')) return 'Writing';
  if (q.includes('business') || q.includes('startup') || q.includes('finance') || q.includes('market')) {
    return 'Business';
  }
  if (q.includes('computer') || q.includes('algorithm') || q.includes('code')) {
    return 'Computer Science';
  }
  if (q.includes('astro') || q.includes('space') || q.includes('physics') || q.includes('science') || q.includes('lab')) {
    return 'Science';
  }
  return 'Mathematics';
}

export function buildAstraEvidenceSnapshot(params: {
  data: FoundationStateData;
  progress: EvidenceProgressSummary;
  learningReport: LearningIntelligenceReport;
  activeSection: NavSectionKey;
  activeUniversityContext: ActiveUniversityContext | null;
  vaultDocuments: StudyDocumentRecord[];
  blackNotebook: BlackNotebookEntry[];
  retentionRecords: SpacedRetentionRecord[];
}): AstraStudentEvidenceSnapshot {
  const {
    data,
    progress,
    learningReport,
    activeSection,
    activeUniversityContext,
    vaultDocuments,
    blackNotebook,
    retentionRecords,
  } = params;

  const today = new Date().toISOString().slice(0, 10);
  const upcomingBundle = buildCalendarUpcomingItems({
    activities: data.activities,
    universities: data.universities,
    opportunities: data.opportunities,
    extracurriculars: data.extracurriculars,
    matrixCategories: data.settings.matrixCategories,
  });
  const upcomingDeadlines = upcomingBundle.deadlinesAndEvents.slice(0, 6).map((item) => ({
    title: item.title,
    date: item.date,
    category: item.sourceLabel || item.kind,
  }));

  const activeBlack = blackNotebook
    .filter((b) => b.status !== 'resolved')
    .slice(0, 8)
    .map((b) => `${b.conceptTag} (${b.subject})`);

  const dueRetention = retentionRecords
    .filter((r) => getEffectiveRetentionStatus(r, today) === 'Due for Review')
    .slice(0, 6)
    .map((r) => `${r.topic} (${r.currentRetentionPct}% retention, due ${r.nextReviewDate})`);

  const decliningRetention = retentionRecords
    .filter((r) => getEffectiveRetentionStatus(r, today) === 'Declining — Revision Reopened')
    .slice(0, 6)
    .map((r) => `${r.topic} (previously mastered, dropped to ${r.currentRetentionPct}%)`);

  const sortedActivities = [...data.activities]
    .sort((a, b) => (b.activityDate || '').localeCompare(a.activityDate || ''))
    .slice(0, 6)
    .map((a) => ({
      title: a.title,
      domain: a.assessment?.domain || a.subject || a.module,
      date: a.activityDate,
      scorePct:
        a.assessment && a.assessment.totalQuestions > 0
          ? Math.round((a.assessment.correctCount / a.assessment.totalQuestions) * 100)
          : undefined,
    }));

  const targetCountries = Array.from(
    new Set(data.universities.map((u) => u.country).filter(Boolean))
  ).slice(0, 5);

  return {
    studentName: data.studentProfile.displayName || 'Scholar',
    currentGradeOrLevel:
      data.studentProfile.curriculumType ||
      `Target Entry ${data.studentProfile.targetEntryYear || 'Upcoming'}`,
    intendedMajors: data.studentProfile.intendedMajor
      ? [data.studentProfile.intendedMajor]
      : ['Computer Science'],
    targetCountries,
    activeSection,
    activeUniversityName: activeUniversityContext?.universityName ?? null,
    totalStudyHours: Number((progress.totalRecordedMinutes / 60).toFixed(1)),
    substantiatedCompletions: progress.totalVerifiedActivities,
    verifiedXp: progress.totalXp,
    currentLevel: progress.level ?? 0,
    masteredConcepts: learningReport.conceptsMastered.slice(0, 10).map((c) => c.concept),
    weakConcepts: learningReport.conceptsNeedingRevision.slice(0, 10).map((c) => c.concept),
    activeBlackNotebookConcepts: activeBlack,
    dueRetentionTopics: dueRetention,
    decliningRetentionTopics: decliningRetention,
    upcomingDeadlines,
    currentProjects: data.extracurriculars
      .slice(0, 5)
      .map((e) => `${e.title} (${e.role}, ${e.status})`),
    targetUniversities: data.universities.slice(0, 6).map((u) => ({
      name: u.name,
      country: u.country,
      status: u.costVerificationStatus ?? 'Needs verification',
    })),
    uploadedDocuments: vaultDocuments.slice(0, 8).map((d) => ({
      id: d.id,
      name: d.originalName,
      pathwayId: d.pathwayId,
    })),
    recentActivities: sortedActivities,
    writingSkillHistory: buildWritingHistorySnapshotForAstra(),
    connectedLearning: buildConnectedLearningSnapshot(),
  };
}

/**
 * Builds the 7 required contextual action buttons grounded in the student's live state.
 */
export function buildAstraContextualActions(params: {
  data: FoundationStateData;
  learningReport: LearningIntelligenceReport;
  activeUniversityContext: ActiveUniversityContext | null;
  blackNotebook: BlackNotebookEntry[];
  vaultDocuments: StudyDocumentRecord[];
}): AstraContextualAction[] {
  const { data, learningReport, activeUniversityContext, blackNotebook, vaultDocuments } = params;

  const activeWeakness = blackNotebook.find((b) => b.status !== 'resolved');
  const weakConceptLabel =
    activeWeakness?.conceptTag ||
    learningReport.conceptsNeedingRevision[0]?.concept ||
    '';
  const weakDomain: AssessmentDomain = weakConceptLabel
    ? inferDomainFromText(activeWeakness?.subject || weakConceptLabel)
    : 'Mathematics';

  const latestActivity = [...data.activities].sort((a, b) =>
    (b.activityDate || '').localeCompare(a.activityDate || '')
  )[0];

  const isLatestBusiness =
    latestActivity?.categoryId === 'm08' ||
    latestActivity?.assessment?.domain === 'Business' ||
    latestActivity?.subject === 'Business';

  const continueDomain: AssessmentDomain =
    latestActivity?.assessment?.domain && latestActivity.assessment.domain !== 'Business'
      ? latestActivity.assessment.domain
      : weakDomain;

  const targetUniversity =
    (activeUniversityContext
      ? data.universities.find((u) => u.id === activeUniversityContext.universityId)
      : undefined) || data.universities[0];

  const firstVaultDoc = vaultDocuments[0];

  return [
    {
      key: 'continue_lesson',
      label: 'Continue My Lesson',
      detail: isLatestBusiness
        ? 'Resume Business Academy pathway'
        : `Resume ${continueDomain} adaptive lesson`,
      section: isLatestBusiness ? 'business_academy' : 'learning_intelligence',
      intent: isLatestBusiness
        ? { businessPathwayId: 'foundations', businessTab: 'lessons' }
        : { prepDomain: continueDomain, openCourse: true },
    },
    {
      key: 'review_weakness',
      label: 'Review My Weakness',
      detail: activeWeakness
        ? `Black Notebook: ${activeWeakness.conceptTag}`
        : weakConceptLabel
        ? `Drill ${weakConceptLabel}`
        : 'Open Black Notebook tracker',
      drawerTab: 'black_notebook',
    },
    {
      key: 'practice_again',
      label: 'Practice Again',
      detail: `Re-practice ${weakDomain} questions`,
      section: 'learning_intelligence',
      intent: { prepDomain: weakDomain, openCourse: true },
    },
    {
      key: 'open_pdf',
      label: 'Open Recommended PDF',
      detail: firstVaultDoc
        ? `Library & Vault (${firstVaultDoc.originalName})`
        : 'Open E-Book Library & Study PDFs',
      section: 'journals_library',
      intent: { journalSection: 'ebook_library' },
    },
    {
      key: 'start_assessment',
      label: 'Start Assessment',
      detail: `Scored mastery check in ${continueDomain}`,
      section: 'learning_intelligence',
      intent: { prepDomain: continueDomain, openCourse: true },
    },
    {
      key: 'view_journal',
      label: 'View My Journal',
      detail: `${data.journals.length} central development records`,
      section: 'journals_library',
      intent: { journalViewMode: 'central' },
    },
    {
      key: 'research_university',
      label: 'Research This University',
      detail: targetUniversity
        ? `${targetUniversity.name} (${targetUniversity.country})`
        : 'Open University Admissions Explorer',
      section: 'university_explorer',
      intent: targetUniversity
        ? { universityTab: 'level2', universityId: targetUniversity.id }
        : { universityTab: 'level1' },
    },
  ];
}

export function buildJournalEntryFromBlackNotebook(entry: BlackNotebookEntry): JournalEntry {
  const nowIso = new Date().toISOString();
  return {
    id: createId('jrn'),
    section: 'student_personal',
    journalCategory: 'personal_reflections',
    title: `Black Notebook Weakness: ${entry.conceptTag}`,
    date: entry.lastAttemptDate || nowIso.slice(0, 10),
    activityTime: nowIso.slice(11, 16),
    status: 'verified',
    subject: entry.subject,
    relatedSubject: entry.subject,
    keyLearning: `${entry.correctRule} — Example: ${entry.newExample}`,
    whatCompleted: `Recorded structured Black Notebook correction (${entry.consecutiveCorrectSessions}/${entry.requiredCorrectSessions} distinct reassessment sessions passed).`,
    mistakesAndWeakPoints: `Exact mistake: ${entry.exactMistake} | Why it happened: ${entry.whyItHappened}`,
    reflections: `Simple correction: ${entry.simpleCorrection}`,
    nextActions: [
      `Reassess "${entry.conceptTag}" with a fresh variation on or after ${entry.nextReviewDate}.`,
    ],
    tags: ['black-notebook', 'astra-mentor', entry.subject.toLowerCase()],
    sourceType: 'user_recorded',
    createdAt: nowIso,
    updatedAt: nowIso,
    history: [
      {
        id: createId('chg'),
        timestamp: nowIso,
        action: 'created',
        summary: 'Synced from Astra Black Notebook',
      },
    ],
  };
}

export function buildJournalEntryFromBlueNotebook(entry: BlueNotebookEntry): JournalEntry {
  const nowIso = new Date().toISOString();
  return {
    id: createId('jrn'),
    section: 'student_personal',
    journalCategory: 'personal_reflections',
    title: `Blue Notebook Discovery: ${entry.title}`,
    date: entry.date || nowIso.slice(0, 10),
    activityTime: nowIso.slice(11, 16),
    status: 'verified',
    subject: entry.subject,
    relatedSubject: entry.subject,
    keyLearning: entry.discoverySummary,
    whatCompleted: 'Captured personal discovery in Astra Blue Notebook.',
    reflections: entry.whyItMatters,
    personalNotes: entry.connectionToGoals,
    resourcesAndLinks: entry.sourceUrl ? [entry.sourceUrl] : undefined,
    sourceUrl: entry.sourceUrl,
    sourceName: entry.sourceTitle,
    nextActions: [
      entry.connectionToGoals || 'Connect this discovery to upcoming study or research notes.',
    ],
    tags: ['blue-notebook', 'astra-mentor', ...entry.tags],
    sourceType: 'user_recorded',
    createdAt: nowIso,
    updatedAt: nowIso,
    history: [
      {
        id: createId('chg'),
        timestamp: nowIso,
        action: 'created',
        summary: 'Synced from Astra Blue Notebook',
      },
    ],
  };
}
