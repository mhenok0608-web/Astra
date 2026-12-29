/**
 * Automated Node/TSX verification script for Stage 0 Evidence Engine & Backup Validator.
 * Run with: npx tsx scripts/verify-foundation.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateRuleBasedXp,
  computeActivityHeatmap,
  computeEvidenceProgress,
  computeLearningIntelligence,
  computeLevelProgression,
  computeMatrixBreakdown,
  computeRichActivityHeatmap,
  computeSubjectFocusDonut,
  computeSubjectFocusDonutFiltered,
  computeTaskPerformance,
  computeWeeklySegmentedBars,
  detectExtracurricularIssues,
  evaluateUniversityPersonalAssessment,
  evaluateVerifiedAchievements,
} from '../src/engine/evidenceEngine';
import { validateBackupSnapshot } from '../src/db/indexedDb';
import {
  DEFAULT_CORE_19_MATRIX,
  DEFAULT_STUDENT_PROFILE,
  REFERENCE_UNIVERSITIES,
} from '../src/data/referenceCatalog';
import {
  DEFAULT_PERSONAL_THEME,
  THEME_PRESETS,
  getContrastRatio,
  pickReadableTextOn,
} from '../src/data/themePresets';
import {
  ActivityRecord,
  EssayEntry,
  ExtracurricularRecord,
  JournalEntry,
  JournalSection,
  UniversityResearchNote,
} from '../src/types/foundation';
import {
  MAIN_NAV_PILLARS,
  SCHOLAR_AVATARS,
  SECTION_META,
} from '../src/data/navigationConfig';
import { VALID_NAV_SECTIONS } from '../src/context/FoundationContext';
import {
  AVATAR_CHARACTER_IDENTITY,
  AVATAR_EXPRESSION_LABELS,
  AvatarExpression,
  answerContextualQuestion,
  buildContextualGuideForPage,
} from '../src/data/avatarCharacterConfig';

function run() {
  // 1. Verify 19-item core matrix integrity
  assert.equal(DEFAULT_CORE_19_MATRIX.length, 19, 'Core activity matrix must preserve all 19 items');

  // 2. Empty state produces zero manufactured progress
  const emptyProg = computeEvidenceProgress([]);
  assert.equal(emptyProg.totalXp, 0);
  assert.equal(emptyProg.totalRecordedMinutes, 0);
  assert.equal(emptyProg.levelLabel, 'No data yet');
  const emptyLi = computeLearningIntelligence([], []);
  assert.equal(emptyLi.overallMetrics[0].displayValue, 'Not assessed');
  assert.equal(emptyLi.rankingMetric.displayValue, 'Insufficient evidence');

  // 3. Planned / Started / Attempted NEVER yield XP or completed minutes
  for (const status of ['planned', 'started', 'attempted'] as const) {
    assert.equal(
      calculateRuleBasedXp({ status, durationMinutes: 90, evidenceCount: 2, hasAssessment: false }),
      0,
      `${status} must award 0 XP`
    );
  }

  const plannedAct: ActivityRecord = {
    id: 'act_1',
    categoryId: 'm04',
    module: 'calendar',
    recordType: 'study_session',
    title: 'Planned SAT session',
    description: 'Not done yet',
    status: 'planned',
    activityDate: '2026-12-02',
    durationMinutes: 60,
    evidence: [],
    sourceInfo: { originModule: 'calendar', sourceType: 'user_recorded' },
    xpAwarded: 0,
    createdAt: '2026-12-02T08:00:00.000Z',
    updatedAt: '2026-12-02T08:00:00.000Z',
    history: [],
  };
  const progWithPlanned = computeEvidenceProgress([plannedAct]);
  assert.equal(progWithPlanned.plannedCount, 1);
  assert.equal(progWithPlanned.totalVerifiedActivities, 0);
  assert.equal(progWithPlanned.totalRecordedMinutes, 0);
  assert.equal(progWithPlanned.totalXp, 0);

  // 4. Completed focus session + Comparable assessments
  const completedFocus: ActivityRecord = {
    ...plannedAct,
    id: 'act_2',
    categoryId: 'm13',
    module: 'focus',
    title: 'Completed Deep Focus',
    status: 'completed',
    durationMinutes: 50,
    xpAwarded: calculateRuleBasedXp({
      status: 'completed',
      durationMinutes: 50,
      evidenceCount: 1,
      hasAssessment: false,
    }),
  };
  assert.equal(completedFocus.xpAwarded, 25);

  const sat1: ActivityRecord = {
    id: 'act_sat1',
    categoryId: 'm04',
    module: 'test_prep',
    recordType: 'assessment',
    title: 'SAT Math #1',
    description: '36/44',
    status: 'assessed',
    activityDate: '2026-11-10',
    durationMinutes: 70,
    evidence: [],
    assessment: {
      domain: 'SAT',
      topic: 'Math Full',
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
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-11-10T10:00:00.000Z',
    history: [],
  };

  const sat2: ActivityRecord = {
    ...sat1,
    id: 'act_sat2',
    title: 'SAT Math #2',
    activityDate: '2026-11-24',
    assessment: {
      ...sat1.assessment!,
      correctCount: 40,
      incorrectCount: 4,
      skippedCount: 0,
    },
  };

  const ielts1: ActivityRecord = {
    ...sat1,
    id: 'act_ielts1',
    categoryId: 'm05',
    title: 'IELTS Reading #1',
    assessment: {
      domain: 'Reading Comprehension',
      topic: 'IELTS Reading',
      comparableGroupKey: 'IELTS-Reading',
      totalQuestions: 40,
      correctCount: 34,
      incorrectCount: 6,
      skippedCount: 0,
      conceptsMastered: ['Inference'],
      conceptsNeedingRevision: ['True/False/Not Given'],
    },
  };

  const unfinishedEssay: EssayEntry = {
    id: 'essay_1',
    title: 'Draft Personal Statement',
    topic: 'CS & Earth Observation',
    category: 'Personal Statement',
    content: 'Work in progress...',
    resourcesUsed: [],
    keyLearning: '',
    nextActions: [],
    status: 'started',
    revisions: [],
    timedSessions: [],
    isTrashed: false,
    trashedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    history: [],
  };

  const li = computeLearningIntelligence([plannedAct, completedFocus, sat1, sat2, ielts1], [unfinishedEssay]);
  // Writing performance MUST remain "Not assessed" for unfinished draft essay
  const writingMetric = li.overallMetrics.find((m) => m.key === 'writing_perf');
  assert.equal(writingMetric?.displayValue, 'Not assessed');

  // Historical comparison ONLY compares SAT-Math-Full against SAT-Math-Full (2 attempts -> improved +9.1%)
  const satComp = li.historicalComparisons.find((c) => c.comparableGroupKey === 'SAT-Math-Full');
  assert.equal(satComp?.trend, 'improved');
  assert.equal(satComp?.deltaPct, 9.1);
  // IELTS-Reading has only 1 attempt -> insufficient
  const ieltsComp = li.historicalComparisons.find((c) => c.comparableGroupKey === 'IELTS-Reading');
  assert.equal(ieltsComp?.trend, 'insufficient');

  // 5. Extracurricular overlap, high hours, and unverified impact detection
  const ecs: ExtracurricularRecord[] = [
    {
      id: 'ec1',
      title: 'Robotics',
      organization: 'Club',
      role: 'Lead',
      category: 'Engineering / CS Project',
      startDate: '2026-01-01',
      isOngoing: true,
      weeklyHours: 22,
      weeksPerYear: 40,
      scheduleDays: ['Mon', 'Wed'],
      scheduleSlot: 'Afternoon',
      leadershipDescription: 'Lead',
      initiativeDescription: 'Build',
      responsibilities: 'Code',
      problemAddressed: 'Nav',
      actionsTaken: 'Coded',
      measurableImpact: '30% faster',
      evidence: [],
      milestones: [],
      status: 'started',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      history: [],
    },
    {
      id: 'ec2',
      title: 'Math Circle',
      organization: 'School',
      role: 'Member',
      category: 'Competition',
      startDate: '2026-01-01',
      isOngoing: true,
      weeklyHours: 18,
      weeksPerYear: 40,
      scheduleDays: ['Mon'],
      scheduleSlot: 'Afternoon',
      leadershipDescription: '',
      initiativeDescription: '',
      responsibilities: '',
      problemAddressed: '',
      actionsTaken: '',
      measurableImpact: '',
      evidence: [],
      milestones: [],
      status: 'started',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      history: [],
    },
  ];
  const warnings = detectExtracurricularIssues(ecs);
  assert.ok(warnings.some((w) => w.code === 'SCHEDULE_OVERLAP'));
  assert.ok(warnings.some((w) => w.code === 'HIGH_WEEKLY_HOURS'));
  assert.ok(warnings.some((w) => w.code === 'UNVERIFIED_IMPACT'));

  // 6. University Level 3 Personal Assessment (strict separation, zero probabilities)
  const mit = REFERENCE_UNIVERSITIES.find((u) => u.id === 'uni-mit')!;
  const uniNotes: UniversityResearchNote[] = [];
  const lvl3 = evaluateUniversityPersonalAssessment({
    university: mit,
    profile: DEFAULT_STUDENT_PROFILE,
    activities: [completedFocus, sat1],
    essays: [unfinishedEssay],
    extracurriculars: ecs,
    notes: uniNotes,
  });
  assert.equal(lvl3.eligibilityStatus, 'Insufficient Data to Verify');
  assert.ok(lvl3.requirementsMissing.length >= 4);
  assert.ok(lvl3.admissionUncertaintyNotice.includes('never generates admission probabilities'));

  // 7. Visual aggregators strictly exclude planned-only activities
  const donut = computeSubjectFocusDonut([plannedAct, completedFocus], DEFAULT_CORE_19_MATRIX);
  assert.equal(donut.length, 1);
  assert.equal(donut[0].categoryId, 'm13');
  const heatmap = computeActivityHeatmap([plannedAct], 14);
  assert.ok(heatmap.every((c) => c.completedCount === 0));

  // 8. Backup snapshot validator rejects malformed payloads and accepts valid snapshots
  assert.equal(validateBackupSnapshot({ invalid: true }).valid, false);
  assert.equal(
    validateBackupSnapshot({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      platformIdentity: 'Cosmos Legacy / UNIVERSE — My Global Scholar Journey',
      storageNote: 'Local snapshot',
      data: {
        activities: [completedFocus],
        essays: [unfinishedEssay],
        journals: [],
        universities: REFERENCE_UNIVERSITIES,
        universityNotes: [],
        extracurriculars: ecs,
        opportunities: [],
        studentProfile: DEFAULT_STUDENT_PROFILE,
        settings: null,
      },
    }).valid,
    true
  );

  // 9. Stage 1B Theme Presets & WCAG AA Contrast Guarantees
  assert.ok(THEME_PRESETS.length >= 6, 'Must provide at least 6 curated theme presets');
  assert.equal(DEFAULT_PERSONAL_THEME.presetId, 'ivory_rose_atelier');
  for (const preset of THEME_PRESETS) {
    assert.equal(
      preset.categoryWheel.length,
      19,
      `Preset ${preset.id} must define 19 harmonized category colors`
    );
    const canvasContrast = getContrastRatio(preset.colors.canvas, preset.colors.textPrimary);
    const surfaceContrast = getContrastRatio(preset.colors.surface, preset.colors.textPrimary);
    assert.ok(
      canvasContrast >= 4.5,
      `Preset ${preset.id} canvas contrast (${canvasContrast}) must pass WCAG AA (>= 4.5)`
    );
    assert.ok(
      surfaceContrast >= 4.5,
      `Preset ${preset.id} surface contrast (${surfaceContrast}) must pass WCAG AA (>= 4.5)`
    );
    const btnText = pickReadableTextOn(preset.colors.accentPrimary);
    assert.ok(btnText === '#FFFDF9' || btnText === '#1F1826');
  }

  // 10. Stage 1B Filtered Subject Focus Donut (timeframe, date range, avg/day, zero-fabrication)
  const emptyFilteredDonut = computeSubjectFocusDonutFiltered([], DEFAULT_CORE_19_MATRIX, 'monthly', '2026-12-02');
  assert.equal(emptyFilteredDonut.slices.length, 0);
  assert.equal(emptyFilteredDonut.avgMinutesPerActiveDay, null);
  assert.equal(emptyFilteredDonut.dateRange, null);

  const filteredDonutAll = computeSubjectFocusDonutFiltered(
    [plannedAct, completedFocus, sat1, sat2],
    DEFAULT_CORE_19_MATRIX,
    'all',
    '2026-12-02'
  );
  assert.equal(filteredDonutAll.totalCompletedCount, 3, 'Planned activity must be excluded');
  assert.equal(filteredDonutAll.totalMinutes, 190, '50 + 70 + 70 = 190 verified minutes');
  assert.equal(filteredDonutAll.activeDaysCount, 3);
  assert.equal(filteredDonutAll.avgMinutesPerActiveDay, Math.round(190 / 3));
  assert.equal(filteredDonutAll.dateRange, '2026-11-10 to 2026-12-02');

  const filteredDonutDaily = computeSubjectFocusDonutFiltered(
    [plannedAct, completedFocus, sat1, sat2],
    DEFAULT_CORE_19_MATRIX,
    'daily',
    '2026-12-02'
  );
  assert.equal(filteredDonutDaily.totalCompletedCount, 1);
  assert.equal(filteredDonutDaily.totalMinutes, 50);

  // 11. Stage 1B Weekly Activity Segmented Vertical Bars (W1-W5 vs W1-W4)
  const decBars = computeWeeklySegmentedBars(
    [plannedAct, completedFocus],
    DEFAULT_CORE_19_MATRIX,
    2026,
    11 // December 2026 (31 days -> W1..W5)
  );
  assert.equal(decBars.length, 5, 'December (31 days) must render W1 through W5');
  assert.equal(decBars[0].weekKey, 'W1');
  assert.equal(decBars[4].weekKey, 'W5');
  assert.equal(decBars[0].completedCount, 1);
  assert.equal(decBars[0].plannedCount, 1);
  assert.equal(decBars[0].totalMinutes, 50, 'Planned 60m must not inflate W1 totalMinutes');
  assert.equal(decBars[0].segments.length, 1);
  assert.equal(decBars[0].segments[0].categoryId, 'm13');

  const febBars = computeWeeklySegmentedBars([], DEFAULT_CORE_19_MATRIX, 2026, 1); // Feb 2026 = 28 days
  assert.equal(febBars.length, 4, 'Non-leap February (28 days) must render W1 through W4');

  // 12. Stage 1B Rich Activity Heatmap (cubic tiles, intensity, category filter)
  const richHeatAll = computeRichActivityHeatmap(
    [plannedAct, completedFocus],
    DEFAULT_CORE_19_MATRIX,
    14,
    'all',
    '2026-12-02'
  );
  assert.equal(richHeatAll.length, 14);
  const todayCell = richHeatAll[richHeatAll.length - 1];
  assert.equal(todayCell.date, '2026-12-02');
  assert.equal(todayCell.completedCount, 1);
  assert.equal(todayCell.plannedCount, 1);
  assert.equal(todayCell.completedMinutes, 50);
  assert.equal(todayCell.intensity, 2);
  assert.equal(todayCell.dominantCategoryId, 'm13');

  const richHeatPlannedOnlyCat = computeRichActivityHeatmap(
    [plannedAct, completedFocus],
    DEFAULT_CORE_19_MATRIX,
    14,
    'm04',
    '2026-12-02'
  );
  const m04Today = richHeatPlannedOnlyCat[richHeatPlannedOnlyCat.length - 1];
  assert.equal(m04Today.plannedCount, 1);
  assert.equal(m04Today.completedCount, 0);
  assert.equal(m04Today.intensity, 0, 'Planned-only category day must stay intensity 0');

  // 13. Stage 1B 19-Item Core Activity Matrix Breakdown & Deterministic Next Focus
  const matrixBreakdown = computeMatrixBreakdown(
    [plannedAct, completedFocus, sat1, sat2],
    DEFAULT_CORE_19_MATRIX,
    'all',
    '2026-12-02'
  );
  assert.equal(matrixBreakdown.items.length, 19);
  assert.equal(matrixBreakdown.totals.planned, 1);
  assert.equal(matrixBreakdown.totals.completed, 3);
  assert.equal(matrixBreakdown.totals.verifiedMinutes, 190);
  assert.equal(matrixBreakdown.totals.unfinished, 1);
  assert.equal(matrixBreakdown.recommendedNextFocus.length, 1);
  assert.equal(matrixBreakdown.recommendedNextFocus[0].categoryId, 'm04');

  // 14. Stage 1B Task Performance Summary (null rate on empty, exact ratio on records)
  const emptyPerf = computeTaskPerformance([], 'weekly', '2026-12-02');
  assert.equal(emptyPerf.completionRatePct, null);
  assert.equal(emptyPerf.totalCount, 0);
  const realPerf = computeTaskPerformance([plannedAct, completedFocus], 'weekly', '2026-12-02');
  assert.equal(realPerf.completedCount, 1);
  assert.equal(realPerf.plannedCount, 1);
  assert.equal(realPerf.completionRatePct, 50);

  // 15. Stage 2 Navigation Integrity — zero dead links, zero orphaned routes, equal pillars
  const validSet = new Set(VALID_NAV_SECTIONS);
  for (const key of VALID_NAV_SECTIONS) {
    assert.ok(SECTION_META[key], `SECTION_META must define metadata for route "${key}"`);
  }
  const seenItemIds = new Set<string>();
  const reachableSections = new Set<string>(['profile']); // Profile is dedicated utility route in top bar
  for (const pillar of MAIN_NAV_PILLARS) {
    if (pillar.directSection) {
      assert.ok(validSet.has(pillar.directSection), `Invalid directSection ${pillar.directSection}`);
      reachableSections.add(pillar.directSection);
    }
    for (const group of pillar.groups ?? []) {
      assert.ok(group.heading.trim().length > 0, 'Dropdown group must have a clear heading');
      assert.ok(group.items.length > 0, 'Dropdown group must contain at least one destination');
      for (const item of group.items) {
        assert.ok(!seenItemIds.has(item.id), `Duplicate dropdown item id "${item.id}"`);
        seenItemIds.add(item.id);
        assert.ok(validSet.has(item.section), `Dead link section "${item.section}" on item ${item.id}`);
        reachableSections.add(item.section);
      }
    }
  }
  for (const key of VALID_NAV_SECTIONS) {
    assert.ok(
      reachableSections.has(key),
      `Route "${key}" must be reachable via top navigation without dead ends`
    );
  }

  // 16. Stage 2 Distinct 6-Journal Separation & Avatar Personas
  const journalsPillar = MAIN_NAV_PILLARS.find((p) => p.id === 'journals');
  assert.ok(journalsPillar?.groups, 'Journals & E-Book pillar must expose grouped dropdown options');
  const journalDropdownSections = new Set(
    journalsPillar.groups
      .flatMap((g) => g.items)
      .map((i) => i.intent?.journalSection)
      .filter(Boolean)
  );
  const expectedJournals: JournalSection[] = [
    'exploration',
    'laboratory',
    'student_personal',
    'completion_records',
    'ebook_library',
    'custom_workspace',
  ];
  for (const jSec of expectedJournals) {
    assert.ok(
      journalDropdownSections.has(jSec),
      `Journals dropdown must link directly to distinct journal "${jSec}"`
    );
  }
  assert.equal(SCHOLAR_AVATARS.length, 6, 'Profile must offer 6 distinct scholar avatar personas');
  assert.equal(new Set(SCHOLAR_AVATARS.map((a) => a.id)).size, 6, 'Avatar IDs must be unique');

  // 17. Stage 3 Persistent Avatar Character Identity & Replaceable Asset Manifest
  assert.equal(
    AVATAR_CHARACTER_IDENTITY.isTemporaryReplaceableAsset,
    true,
    'Temporary character renders must be transparently flagged as replaceable'
  );
  assert.ok(
    AVATAR_CHARACTER_IDENTITY.assetNotice.toLowerCase().includes('replaceable'),
    'Asset notice must honestly disclose replaceable temporary renders'
  );
  const allExpressions: AvatarExpression[] = [
    'idle',
    'waving',
    'thinking',
    'listening',
    'speaking',
    'happy',
    'encouraging',
    'celebrating',
  ];
  for (const expr of allExpressions) {
    assert.ok(AVATAR_EXPRESSION_LABELS[expr], `Expression "${expr}" must have a clear label`);
    const assetRelPath = AVATAR_CHARACTER_IDENTITY.assets[expr];
    assert.ok(
      assetRelPath.startsWith('/src/assets/images/avatar_mentor_') && assetRelPath.endsWith('.jpg'),
      `Expression "${expr}" must map to a valid generated mentor portrait asset`
    );
    const diskPath = path.resolve(process.cwd(), assetRelPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Avatar asset file must exist on disk: ${assetRelPath}`);
  }

  // 18. Stage 3 Page-Aware Contextual Guidance Across ALL 11 Routes (Including Essay Studio)
  const avatarCtx = {
    activities: [plannedAct, completedFocus, sat1, sat2, ielts1],
    essays: [unfinishedEssay],
    journals: [],
    universities: REFERENCE_UNIVERSITIES,
    universityNotes: uniNotes,
    extracurriculars: ecs,
    opportunities: [],
    studentProfile: DEFAULT_STUDENT_PROFILE,
    matrixCategories: DEFAULT_CORE_19_MATRIX,
    progress: computeEvidenceProgress([plannedAct, completedFocus, sat1, sat2, ielts1]),
    learningIntelligence: li,
    extracurricularWarnings: warnings,
  };
  const seenPageRoles = new Set<string>();
  const seenGreetings = new Set<string>();
  for (const section of VALID_NAV_SECTIONS) {
    const guide = buildContextualGuideForPage(section, avatarCtx);
    assert.equal(guide.section, section);
    assert.ok(guide.pageRole.trim().length > 0, `Route "${section}" must define a specific pageRole`);
    assert.ok(guide.tips.length >= 1, `Route "${section}" must provide at least one contextual tip`);
    assert.ok(!seenPageRoles.has(guide.pageRole), `Duplicate generic pageRole detected on "${section}"`);
    assert.ok(!seenGreetings.has(guide.greeting), `Duplicate generic greeting detected on "${section}"`);
    seenPageRoles.add(guide.pageRole);
    seenGreetings.add(guide.greeting);
  }
  const essayGuide = buildContextualGuideForPage('essay_studio', avatarCtx);
  assert.ok(
    essayGuide.tips.some((t) => t.id === 'essay-structure') &&
      essayGuide.tips.some((t) => t.id === 'essay-brainstorm') &&
      essayGuide.tips.some((t) => t.id === 'essay-feedback'),
    'Essay Studio guide must support essay structure, brainstorming, and self-feedback'
  );
  const essayReply = answerContextualQuestion('essay_studio', 'Help me with essay structure', avatarCtx);
  assert.equal(essayReply.expression, 'speaking');
  assert.ok(essayReply.bullets.length >= 3);
  const uniReply = answerContextualQuestion('university_explorer', 'Check MIT eligibility', avatarCtx);
  assert.ok(
    uniReply.text.includes('never inventing admission probabilities'),
    'University guidance must explicitly avoid fabricated admission probabilities'
  );

  // 19. Stage 4 Evidence-Honest Level Progression (zero fabrication on 0 XP)
  const lvl0 = computeLevelProgression(0);
  assert.equal(lvl0.level, null);
  assert.equal(lvl0.levelLabel, 'No data yet');
  assert.equal(lvl0.progressPct, 0);
  assert.equal(lvl0.xpToNextLevel, 250);

  const lvl1 = computeLevelProgression(50);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.levelLabel, 'Level 1');
  assert.equal(lvl1.progressPct, 20);
  assert.equal(lvl1.xpToNextLevel, 200);

  const lvl2 = computeLevelProgression(250);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.levelLabel, 'Level 2');
  assert.equal(lvl2.progressPct, 0);
  assert.equal(lvl2.xpToNextLevel, 250);

  // 20. Stage 4 Verified Achievements — strictly unlocked ONLY from completed/verified records
  const plannedJournal: JournalEntry = {
    id: 'jrn_planned',
    section: 'exploration',
    title: 'Planned Moon Observation',
    date: '2026-12-02',
    status: 'planned',
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
    history: [],
  };
  const emptyAchievements = evaluateVerifiedAchievements({
    activities: [],
    essays: [],
    journals: [],
    universityNotes: [],
  });
  assert.equal(emptyAchievements.length, 6);
  assert.equal(
    emptyAchievements.filter((a) => a.unlocked).length,
    0,
    'Empty state must unlock 0 achievements'
  );

  const plannedOnlyAchievements = evaluateVerifiedAchievements({
    activities: [plannedAct],
    essays: [unfinishedEssay],
    journals: [plannedJournal],
    universityNotes: [],
  });
  assert.equal(
    plannedOnlyAchievements.filter((a) => a.unlocked).length,
    0,
    'Planned/started records must unlock 0 achievements'
  );

  const completedJournal: JournalEntry = {
    ...plannedJournal,
    id: 'jrn_done',
    title: 'Completed Orion Nebula Observation',
    status: 'completed',
  };
  const revisedEssay: EssayEntry = {
    ...unfinishedEssay,
    id: 'essay_rev',
    revisions: [
      {
        id: 'rev_1',
        timestamp: '2026-12-02T11:00:00.000Z',
        wordCount: 520,
        summary: 'First structural revision',
        contentSnapshot: 'Revised essay text...',
      },
    ],
  };
  const verifiedUniNote: UniversityResearchNote = {
    id: 'unote_1',
    universityId: 'uni-mit',
    universityName: 'MIT',
    title: 'MIT EECS Curriculum Notes',
    category: 'Program & Curriculum',
    content: 'Documented 6-3 requirements and financial aid policy.',
    sourceName: 'MIT Admissions Official',
    sourceUrl: 'https://mitadmissions.org',
    sourceType: 'official',
    verifiedDate: '2026-12-02',
    createdAt: '2026-12-02T12:00:00.000Z',
    updatedAt: '2026-12-02T12:00:00.000Z',
    history: [],
  };
  const streakDay1: ActivityRecord = { ...completedFocus, id: 'act_s1', activityDate: '2026-12-01' };
  const streakDay2: ActivityRecord = { ...completedFocus, id: 'act_s2', activityDate: '2026-12-02' };
  const streakDay3: ActivityRecord = { ...completedFocus, id: 'act_s3', activityDate: '2026-12-03' };

  const unlockedAchievements = evaluateVerifiedAchievements({
    activities: [streakDay1, streakDay2, streakDay3, sat1],
    essays: [revisedEssay],
    journals: [completedJournal],
    universityNotes: [verifiedUniNote],
  });
  assert.equal(
    unlockedAchievements.filter((a) => a.unlocked).length,
    6,
    'All 6 cross-pillar achievements must unlock when verified evidence exists'
  );

  console.log(
    'ALL STAGE 0 + STAGE 1B + STAGE 2 + STAGE 3 + STAGE 4 FOUNDATION, ANALYTICS, NAVIGATION, AVATAR & POLISH ASSERTIONS PASSED (20/20).'
  );
}

run();
