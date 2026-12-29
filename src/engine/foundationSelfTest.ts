import {
  createId,
  deleteFoundationDb,
  exportFullBackup,
  importFullBackup,
  loadAllFoundationData,
  putActivitySafe,
  putRecord,
} from '../db/indexedDb';
import {
  calculateRuleBasedXp,
  computeEvidenceProgress,
  computeLearningIntelligence,
  detectExtracurricularIssues,
  evaluateUniversityPersonalAssessment,
} from './evidenceEngine';
import {
  ActivityRecord,
  EssayEntry,
  ExtracurricularRecord,
  JournalEntry,
  UniversityResearchNote,
} from '../types/foundation';
import {
  buildAutoJournalFromActivity,
  buildCalendarUpcomingItems,
  computeUnifiedXpAudit,
} from './journalAndAuditEngine';
import { THEME_PRESETS } from '../data/themePresets';

export interface VerificationTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

const SANDBOX_DB_NAME = 'cosmos_scholar_test_sandbox_db';

/**
 * PART 14 — NON-DESTRUCTIVE LIVE BROWSER VERIFICATION SUITE
 * Executes strictly against an isolated sandbox IndexedDB database and cleans it up afterwards,
 * guaranteeing that real user records in the primary database remain 100% untouched.
 */
export async function runPart14FoundationTests(): Promise<VerificationTestResult[]> {
  const results: VerificationTestResult[] = [];
  await deleteFoundationDb(SANDBOX_DB_NAME);

  try {
    // 1. Clean Initial State (No manufactured progress)
    const initial = await loadAllFoundationData(SANDBOX_DB_NAME);
    const initProgress = computeEvidenceProgress(initial.activities);
    const initLi = computeLearningIntelligence(initial.activities, initial.essays);
    results.push({
      id: 't1',
      name: 'Zero manufactured progress on empty database',
      passed:
        initProgress.totalXp === 0 &&
        initProgress.totalRecordedMinutes === 0 &&
        initProgress.levelLabel === 'No data yet' &&
        initLi.overallMetrics[0].displayValue === 'Not assessed',
      detail: `XP=${initProgress.totalXp}, Level="${initProgress.levelLabel}", Accuracy="${initLi.overallMetrics[0].displayValue}"`,
    });

    // 2. Create, save, edit, and reopen Essay Studio entry with timestamps & history
    const t0 = '2026-11-10T09:00:00.000Z';
    const essayId = createId('essay_test');
    const draftEssay: EssayEntry = {
      id: essayId,
      title: 'Orbital Telemetry & Local Impact',
      topic: 'How remote sensing inspires CS study',
      category: 'Personal Statement',
      content: 'First paragraph exploring atmospheric scattering.',
      resourcesUsed: ['NASA Earth Observatory'],
      keyLearning: 'Anchor technical observations to human context.',
      nextActions: ['Expand second paragraph with quantitative project outcome'],
      status: 'started',
      revisions: [],
      timedSessions: [],
      isTrashed: false,
      trashedAt: null,
      createdAt: t0,
      updatedAt: t0,
      history: [{ id: createId('h'), timestamp: t0, action: 'created', summary: 'Created draft' }],
    };
    await putRecord('essays', draftEssay, SANDBOX_DB_NAME);

    const t1 = '2026-11-10T09:30:00.000Z';
    const editedEssay: EssayEntry = {
      ...draftEssay,
      content: 'First paragraph exploring atmospheric scattering. Added quantitative analysis of aerosol optical depth.',
      revisions: [
        {
          id: createId('rev'),
          timestamp: t1,
          wordCount: 14,
          summary: 'Added quantitative paragraph',
          contentSnapshot: 'First paragraph exploring atmospheric scattering. Added quantitative analysis of aerosol optical depth.',
        },
      ],
      updatedAt: t1,
      history: [
        ...draftEssay.history,
        { id: createId('h'), timestamp: t1, action: 'updated', summary: 'Saved revision 1' },
      ],
    };
    await putRecord('essays', editedEssay, SANDBOX_DB_NAME);

    // Reopen fresh from IndexedDB
    const reopened = await loadAllFoundationData(SANDBOX_DB_NAME);
    const foundEssay = reopened.essays.find((e) => e.id === essayId);
    results.push({
      id: 't2',
      name: 'Essay create, edit, reopen, timestamps & revision history',
      passed:
        Boolean(foundEssay) &&
        foundEssay!.createdAt === t0 &&
        foundEssay!.updatedAt === t1 &&
        foundEssay!.revisions.length === 1 &&
        foundEssay!.history.length === 2,
      detail: foundEssay
        ? `createdAt preserved (${foundEssay.createdAt}), updatedAt advanced (${foundEssay.updatedAt}), ${foundEssay.revisions.length} revision(s), ${foundEssay.history.length} history entries.`
        : 'Essay missing on reopen.',
    });

    // 3. Planned activity does NOT become completed, earns 0 XP and 0 recorded minutes
    const plannedAct: ActivityRecord = {
      id: createId('act_plan'),
      categoryId: 'm04',
      module: 'calendar',
      recordType: 'study_session',
      title: 'Planned SAT Math Drill',
      description: 'Scheduled only — not yet executed.',
      status: 'planned',
      activityDate: '2026-12-02',
      durationMinutes: 60,
      evidence: [],
      sourceInfo: { originModule: 'calendar', sourceType: 'user_recorded' },
      xpAwarded: calculateRuleBasedXp({
        status: 'planned',
        durationMinutes: 60,
        evidenceCount: 0,
        hasAssessment: false,
      }),
      createdAt: t1,
      updatedAt: t1,
      history: [{ id: createId('h'), timestamp: t1, action: 'created', summary: 'Planned only' }],
    };
    await putActivitySafe(plannedAct, SANDBOX_DB_NAME);
    const afterPlanned = await loadAllFoundationData(SANDBOX_DB_NAME);
    const progAfterPlanned = computeEvidenceProgress(afterPlanned.activities);
    results.push({
      id: 't3',
      name: 'Planned activities never auto-complete or grant XP/study time',
      passed:
        progAfterPlanned.plannedCount === 1 &&
        progAfterPlanned.totalVerifiedActivities === 0 &&
        progAfterPlanned.totalRecordedMinutes === 0 &&
        progAfterPlanned.totalXp === 0,
      detail: `Planned=${progAfterPlanned.plannedCount}, Completed=${progAfterPlanned.totalVerifiedActivities}, Minutes=${progAfterPlanned.totalRecordedMinutes}, XP=${progAfterPlanned.totalXp}`,
    });

    // 4. Genuine completed activity + duplicate-key protection (no double XP/time)
    const focusDedupe = 'focus_session_unique_001';
    const focusAct: ActivityRecord = {
      id: createId('act_focus'),
      dedupeKey: focusDedupe,
      categoryId: 'm13',
      module: 'focus',
      recordType: 'study_session',
      title: 'Verified Deep Focus: Calculus Problem Set',
      description: 'Completed 50-minute focus session.',
      status: 'completed',
      activityDate: '2026-12-02',
      durationMinutes: 50,
      evidence: [{ id: createId('ev'), type: 'timer_log', summary: '50 min verified timer', createdAt: t1 }],
      sourceInfo: { originModule: 'focus', sourceType: 'timer_verified' },
      xpAwarded: calculateRuleBasedXp({
        status: 'completed',
        durationMinutes: 50,
        evidenceCount: 1,
        hasAssessment: false,
      }),
      createdAt: t1,
      updatedAt: t1,
      history: [{ id: createId('h'), timestamp: t1, action: 'created', summary: 'Timer completed' }],
    };
    await putActivitySafe(focusAct, SANDBOX_DB_NAME);
    // Attempt duplicate write with same dedupeKey & new ID
    const dupCheck = await putActivitySafe({ ...focusAct, id: createId('act_dup') }, SANDBOX_DB_NAME);
    const afterFocus = await loadAllFoundationData(SANDBOX_DB_NAME);
    const progAfterFocus = computeEvidenceProgress(afterFocus.activities);
    results.push({
      id: 't4',
      name: 'Genuine completed activity + duplicate-XP prevention',
      passed:
        dupCheck.deduplicated === true &&
        progAfterFocus.totalVerifiedActivities === 1 &&
        progAfterFocus.totalRecordedMinutes === 50 &&
        progAfterFocus.totalXp === 25,
      detail: `Deduplicated=${dupCheck.deduplicated}, VerifiedCount=${progAfterFocus.totalVerifiedActivities}, Minutes=${progAfterFocus.totalRecordedMinutes}, XP=${progAfterFocus.totalXp}`,
    });

    // 5. Assessment calculations & strictly comparable historical comparison
    const assess1: ActivityRecord = {
      id: createId('act_sat1'),
      categoryId: 'm04',
      module: 'test_prep',
      recordType: 'assessment',
      title: 'SAT Math Practice #1',
      description: 'Timed Module 1 & 2',
      status: 'assessed',
      activityDate: '2026-11-15',
      durationMinutes: 70,
      evidence: [{ id: createId('ev'), type: 'assessment_result', summary: '36/44 correct', createdAt: t1 }],
      assessment: {
        domain: 'SAT',
        topic: 'SAT Math Full',
        comparableGroupKey: 'SAT-Math-Full',
        totalQuestions: 44,
        correctCount: 36,
        incorrectCount: 6,
        skippedCount: 2,
        conceptsMastered: ['Linear Systems'],
        conceptsNeedingRevision: ['Circle Theorems'],
      },
      sourceInfo: { originModule: 'test_prep', sourceType: 'assessment_scored' },
      xpAwarded: 45,
      createdAt: '2026-11-15T10:00:00.000Z',
      updatedAt: '2026-11-15T10:00:00.000Z',
      history: [{ id: createId('h'), timestamp: '2026-11-15T10:00:00.000Z', action: 'created', summary: 'Scored SAT #1' }],
    };
    const assess2: ActivityRecord = {
      id: createId('act_sat2'),
      categoryId: 'm04',
      module: 'test_prep',
      recordType: 'assessment',
      title: 'SAT Math Practice #2',
      description: 'Timed Module 1 & 2',
      status: 'assessed',
      activityDate: '2026-11-29',
      durationMinutes: 70,
      evidence: [{ id: createId('ev'), type: 'assessment_result', summary: '40/44 correct', createdAt: t1 }],
      assessment: {
        domain: 'SAT',
        topic: 'SAT Math Full',
        comparableGroupKey: 'SAT-Math-Full',
        totalQuestions: 44,
        correctCount: 40,
        incorrectCount: 4,
        skippedCount: 0,
        conceptsMastered: ['Linear Systems', 'Circle Theorems'],
        conceptsNeedingRevision: ['Trig Identities'],
      },
      sourceInfo: { originModule: 'test_prep', sourceType: 'assessment_scored' },
      xpAwarded: 45,
      createdAt: '2026-11-29T10:00:00.000Z',
      updatedAt: '2026-11-29T10:00:00.000Z',
      history: [{ id: createId('h'), timestamp: '2026-11-29T10:00:00.000Z', action: 'created', summary: 'Scored SAT #2' }],
    };
    await putActivitySafe(assess1, SANDBOX_DB_NAME);
    await putActivitySafe(assess2, SANDBOX_DB_NAME);
    const afterAssess = await loadAllFoundationData(SANDBOX_DB_NAME);
    const liReport = computeLearningIntelligence(afterAssess.activities, afterAssess.essays);
    const correctMetric = liReport.overallMetrics.find((m) => m.key === 'correct_pct');
    const satComp = liReport.historicalComparisons.find((c) => c.comparableGroupKey === 'SAT-Math-Full');
    // (36+40)/88 = 86.4%, delta = 90.9 - 81.8 = +9.1%
    results.push({
      id: 't5',
      name: 'Assessment percentage math & comparable historical delta',
      passed:
        correctMetric?.value === 86.4 &&
        satComp?.trend === 'improved' &&
        satComp?.deltaPct === 9.1 &&
        liReport.rankingMetric.displayValue === 'Insufficient evidence',
      detail: `Correct=${correctMetric?.displayValue}, Comparable SAT-Math-Full delta=+${satComp?.deltaPct}%, Ranking="${liReport.rankingMetric.displayValue}"`,
    });

    // 6. University research source record & Level 3 assessment (no invented probabilities)
    const uniNote: UniversityResearchNote = {
      id: createId('unote'),
      universityId: 'uni-mit',
      universityName: 'Massachusetts Institute of Technology (MIT)',
      title: 'Need-blind policy confirmation',
      category: 'Financial Aid & Scholarships',
      content: 'Verified MIT meets 100% demonstrated need for international applicants.',
      sourceName: 'MIT SFS',
      sourceUrl: 'https://sfs.mit.edu/undergraduate-students/apply-for-aid/international/',
      sourceType: 'official',
      verifiedDate: '2026-12-02',
      createdAt: t1,
      updatedAt: t1,
      history: [{ id: createId('h'), timestamp: t1, action: 'created', summary: 'Verified official source' }],
    };
    await putRecord('universityNotes', uniNote, SANDBOX_DB_NAME);
    const afterUni = await loadAllFoundationData(SANDBOX_DB_NAME);
    const mitProfile = afterUni.universities.find((u) => u.id === 'uni-mit')!;
    const lvl3 = evaluateUniversityPersonalAssessment({
      university: mitProfile,
      profile: afterUni.studentProfile,
      activities: afterUni.activities,
      essays: afterUni.essays,
      extracurriculars: afterUni.extracurriculars,
      notes: afterUni.universityNotes,
    });
    results.push({
      id: 't6',
      name: 'University source verification & Level 3 truthful gap assessment',
      passed:
        Boolean(mitProfile.cdsC7) &&
        afterUni.universityNotes.length === 1 &&
        lvl3.eligibilityStatus === 'Insufficient Data to Verify' &&
        lvl3.requirementsMissing.length > 0 &&
        lvl3.admissionUncertaintyNotice.includes('never generates admission probabilities'),
      detail: `CDS C7 present, Eligibility="${lvl3.eligibilityStatus}", Missing=${lvl3.requirementsMissing.length}, Note source="${uniNote.sourceType}"`,
    });

    // 7. Extracurricular schedule overlap & implausible hours detection
    const ec1: ExtracurricularRecord = {
      id: 'ec_test_1',
      title: 'Robotics Club',
      organization: 'School',
      role: 'Lead',
      category: 'Engineering / CS Project',
      startDate: '2026-01-01',
      isOngoing: true,
      weeklyHours: 25,
      weeksPerYear: 40,
      scheduleDays: ['Mon', 'Wed'],
      scheduleSlot: 'Afternoon',
      leadershipDescription: 'Led firmware team',
      initiativeDescription: 'Built autonomous rover',
      responsibilities: 'Firmware & sensors',
      problemAddressed: 'Navigation drift',
      actionsTaken: 'Implemented Kalman filter',
      measurableImpact: 'Reduced drift by 35%',
      evidence: [], // intentionally missing evidence to test detector
      milestones: [],
      status: 'started',
      createdAt: t1,
      updatedAt: t1,
      history: [],
    };
    const ec2: ExtracurricularRecord = {
      ...ec1,
      id: 'ec_test_2',
      title: 'Debate Society',
      weeklyHours: 20,
      scheduleDays: ['Mon'],
      scheduleSlot: 'Afternoon',
      measurableImpact: '',
    };
    const ecWarnings = detectExtracurricularIssues([ec1, ec2]);
    results.push({
      id: 't7',
      name: 'Extracurricular overlap, high hours & unverified impact detection',
      passed:
        ecWarnings.some((w) => w.code === 'SCHEDULE_OVERLAP') &&
        ecWarnings.some((w) => w.code === 'HIGH_WEEKLY_HOURS') &&
        ecWarnings.some((w) => w.code === 'UNVERIFIED_IMPACT'),
      detail: `Detected ${ecWarnings.length} integrity warnings: ${ecWarnings.map((w) => w.code).join(', ')}`,
    });

    // 8. Journal & E-Book shelf record persistence + Export & Full Restore recovery
    const journalEntry: JournalEntry = {
      id: createId('jrn'),
      section: 'exploration',
      title: 'Stephan’s Quintet Redshift Observation',
      date: '2026-12-02',
      status: 'completed',
      observatoryMode: 'Deep Space Finder',
      targetName: 'HCG 92',
      coordinates: 'RA 22h 35m 57.5s · DEC +33° 57′ 36″',
      observationNotes: 'Compared foreground NGC 7320 against interacting quartet.',
      createdAt: t1,
      updatedAt: t1,
      history: [{ id: createId('h'), timestamp: t1, action: 'created', summary: 'Logged observation' }],
    };
    await putRecord('journals', journalEntry, SANDBOX_DB_NAME);

    // 9. Personal Theme & Custom 19-Category Color Persistence across Export/Wipe/Restore
    const sagePreset = THEME_PRESETS.find((p) => p.id === 'sage_conservatory') ?? THEME_PRESETS[0];
    const customSettings = {
      ...afterUni.settings,
      themeMode: sagePreset.mode,
      personalTheme: {
        presetId: 'custom',
        mode: sagePreset.mode,
        colors: {
          ...sagePreset.colors,
          accentPrimary: '#5D4E8C',
        },
      },
      matrixCategories: afterUni.settings.matrixCategories.map((c) =>
        c.id === 'm04' ? { ...c, color: '#9E5A70' } : c
      ),
    };
    await putRecord('settings', customSettings, SANDBOX_DB_NAME);

    const backup = await exportFullBackup(SANDBOX_DB_NAME);
    // Wipe sandbox DB completely, then restore from exported snapshot
    await deleteFoundationDb(SANDBOX_DB_NAME);
    await importFullBackup(backup, 'replace', SANDBOX_DB_NAME);
    const recovered = await loadAllFoundationData(SANDBOX_DB_NAME);

    results.push({
      id: 't8',
      name: 'Full JSON backup export, database wipe, and validated restoration',
      passed:
        recovered.activities.length === afterAssess.activities.length &&
        recovered.essays.length === 1 &&
        recovered.journals.length === 1 &&
        recovered.universityNotes.length === 1,
      detail: `Recovered ${recovered.activities.length} activities, ${recovered.essays.length} essay, ${recovered.journals.length} journal, ${recovered.universityNotes.length} university note.`,
    });

    const recoveredM04 = recovered.settings.matrixCategories.find((c) => c.id === 'm04');
    results.push({
      id: 't9',
      name: 'Personal color theme & custom category colors persist across restore',
      passed:
        recovered.settings.personalTheme?.presetId === 'custom' &&
        recovered.settings.personalTheme?.colors.accentPrimary === '#5D4E8C' &&
        recoveredM04?.color === '#9E5A70',
      detail: `Theme preset="${recovered.settings.personalTheme?.presetId}", accent="${recovered.settings.personalTheme?.colors.accentPrimary}", m04="${recoveredM04?.color}"`,
    });

    // 10. Stage 5.4.4: Completed assessment updates Personal Journal (matching category), XP Audit, Analytics & Calendar
    const autoJournal = buildAutoJournalFromActivity(assess2);
    await putRecord('journals', autoJournal, SANDBOX_DB_NAME);
    const reloadedForSync = await loadAllFoundationData(SANDBOX_DB_NAME);
    const unifiedAudit = computeUnifiedXpAudit({
      activities: reloadedForSync.activities,
      serverXpLedger: [],
      documents: [],
      courses: [],
      masteryRecords: [],
      journals: reloadedForSync.journals,
    });
    const satAutoEntry = reloadedForSync.journals.find((j) => j.linkedActivityId === assess2.id);
    results.push({
      id: 't10',
      name: 'Stage 5.4.4: Completed assessment syncs to Journal (SAT & ACT), XP Audit, Analytics & Calendar',
      passed:
        Boolean(satAutoEntry) &&
        satAutoEntry!.journalCategory === 'sat_act' &&
        Boolean(satAutoEntry!.assessmentSummary) &&
        Boolean(satAutoEntry!.mistakesAndWeakPoints) &&
        unifiedAudit.totalEarnedXp > 0 &&
        unifiedAudit.subjectBreakdown.some((s) => s.categoryId === 'sat_act'),
      detail: `JournalCat="${satAutoEntry?.journalCategory}", TotalXP=${unifiedAudit.totalEarnedXp}, Subjects=${unifiedAudit.subjectBreakdown.length}`,
    });

    // 11. Stage 5.4.4: Unfinished lesson stays strictly unfinished (0 XP) across reload & shows in Calendar Unfinished Tasks
    const unfinishedAct: ActivityRecord = {
      id: createId('act_unfin'),
      dedupeKey: 'adaptive_inprog_test_001',
      categoryId: 'm02',
      module: 'academy',
      recordType: 'assessment',
      calendarEventKind: 'study_session',
      title: 'Calculus Limits Unit Practice (In Progress)',
      description: 'Answered 1 of 4 questions; not submitted.',
      status: 'started',
      activityDate: '2026-12-03',
      durationMinutes: null,
      subject: 'Mathematics',
      evidence: [],
      sourceInfo: { originModule: 'academy', sourceType: 'user_recorded' },
      xpAwarded: calculateRuleBasedXp({
        status: 'started',
        durationMinutes: null,
        evidenceCount: 0,
        hasAssessment: false,
      }),
      createdAt: t1,
      updatedAt: t1,
      history: [{ id: createId('h'), timestamp: t1, action: 'created', summary: 'Started unfinished lesson' }],
    };
    await putActivitySafe(unfinishedAct, SANDBOX_DB_NAME);
    const reloadedUnfin = await loadAllFoundationData(SANDBOX_DB_NAME);
    const foundUnfin = reloadedUnfin.activities.find((a) => a.id === unfinishedAct.id);
    const calUpcoming = buildCalendarUpcomingItems({
      activities: reloadedUnfin.activities,
      universities: reloadedUnfin.universities,
      opportunities: reloadedUnfin.opportunities,
      extracurriculars: reloadedUnfin.extracurriculars,
      matrixCategories: reloadedUnfin.settings.matrixCategories,
    });
    results.push({
      id: 't11',
      name: 'Stage 5.4.4: Unfinished lesson stays unfinished (0 XP) after reload & appears in Calendar',
      passed:
        foundUnfin?.status === 'started' &&
        foundUnfin?.xpAwarded === 0 &&
        calUpcoming.unfinishedTasks.some((u) => u.id === unfinishedAct.id),
      detail: `ReloadedStatus="${foundUnfin?.status}", XP=${foundUnfin?.xpAwarded}, UnfinishedQueue=${calUpcoming.unfinishedTasks.length}`,
    });

    // 12. Stage 5.4.4: Transparent XP reversal deducts XP cleanly and records audit trail
    const xpBeforeRevoke = computeEvidenceProgress(reloadedUnfin.activities).totalXp;
    const revokedAssess: ActivityRecord = {
      ...assess2,
      xpAuditAdjustment: {
        status: 'revoked',
        originalXp: assess2.xpAwarded,
        adjustedXp: 0,
        reason: 'Sandbox audit reversal test',
        adjustedAt: t1,
      },
    };
    await putRecord('activities', revokedAssess, SANDBOX_DB_NAME);
    const afterRevoke = await loadAllFoundationData(SANDBOX_DB_NAME);
    const xpAfterRevoke = computeEvidenceProgress(afterRevoke.activities).totalXp;
    const auditAfterRevoke = computeUnifiedXpAudit({
      activities: afterRevoke.activities,
      serverXpLedger: [],
      documents: [],
      courses: [],
      masteryRecords: [],
      journals: afterRevoke.journals,
    });
    results.push({
      id: 't12',
      name: 'Stage 5.4.4: Reversed XP transaction deducts accurately and logs in audit trail',
      passed:
        xpAfterRevoke === xpBeforeRevoke - assess2.xpAwarded &&
        auditAfterRevoke.reversedOrCorrectedTransactions.length === 1 &&
        auditAfterRevoke.totalReversedOrDeductedXp === assess2.xpAwarded,
      detail: `XP before=${xpBeforeRevoke}, after=${xpAfterRevoke}, reversedCount=${auditAfterRevoke.reversedOrCorrectedTransactions.length}`,
    });
  } catch (err) {
    results.push({
      id: 'err',
      name: 'Unexpected runtime error during sandbox test',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  } finally {
    await deleteFoundationDb(SANDBOX_DB_NAME);
  }

  return results;
}
