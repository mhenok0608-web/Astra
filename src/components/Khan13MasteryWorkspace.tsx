import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  FileText,
  FlaskConical,
  LineChart,
  Lock,
  Menu,
  PanelRightOpen,
  Sigma,
  Target,
  X,
} from 'lucide-react';
import {
  MASTERY_POINTS_MAP,
  type Khan13Course,
  type Khan13MasteryLevel,
  type Khan13MistakeEntry,
  type Khan13PersistedState,
  type Khan13Question,
  type Khan13SkillState,
  type Khan13TierId,
  type Khan13Unit,
} from '../types/khan13Mastery';
import { Khan13MasteryMeter } from './Khan13MasteryMeter';
import {
  Khan13PlayerPanel,
  type PlayerMode,
  type RunnerResultSummary,
  type SkillReportRow,
} from './Khan13PlayerPanel';
import { useFoundation, type NavSectionKey } from '../context/FoundationContext';

const TIER_ORDER: Array<{ id: Khan13TierId; label: string; range: string; badgeCls: string }> = [
  { id: 'foundations', label: 'Tier 1: Foundations', range: 'Units 2–5', badgeCls: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30' },
  { id: 'intermediate', label: 'Tier 2: Medium', range: 'Units 6–9', badgeCls: 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border-[var(--accent-sage)]/30' },
  { id: 'advanced', label: 'Tier 3: Advanced', range: 'Units 10–13', badgeCls: 'bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] border-[var(--accent-secondary)]/30' },
  { id: 'challenge', label: 'Tier 4: Challenge', range: 'Unit 14', badgeCls: 'bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border-[var(--accent-brass)]/30' },
];

const COURSE_SWITCHERS: Array<{ id: Khan13Course['id']; section: NavSectionKey; label: string }> = [
  { id: 'math_mastery_13', section: 'math_mastery_13', label: 'Mathematics Mastery' },
  { id: 'sat_adaptive_13', section: 'sat_mastery_13', label: 'SAT Practice & Drills' },
  { id: 'act_science_13', section: 'act_science_13', label: 'ACT Preparation' },
];

type PathwayFilter = { id: string; label: string };

const SAT_PATHWAY_FILTERS: PathwayFilter[] = [
  { id: 'all', label: 'All (13)' },
  { id: 'math', label: 'Math' },
  { id: 'rw', label: 'R&W' },
];

const ACT_PATHWAY_FILTERS: PathwayFilter[] = [
  { id: 'all', label: 'All (13)' },
  { id: 'data', label: 'Data Rep' },
  { id: 'research', label: 'Research' },
  { id: 'viewpoints', label: 'Viewpoints' },
];

function matchesPathwayFilter(courseId: Khan13Course['id'], unit: Khan13Unit, filterId: string): boolean {
  if (filterId === 'all') return true;
  const focus = unit.domainFocus.toLowerCase();
  if (courseId === 'sat_adaptive_13') {
    if (filterId === 'math') return focus.includes('math') || focus.includes('full adaptive');
    if (filterId === 'rw') return focus.includes('r&w') || focus.includes('full adaptive');
  }
  if (courseId === 'act_science_13') {
    if (filterId === 'data') return focus.includes('data') || focus.includes('pacing') || focus.includes('challenge');
    if (filterId === 'research') return focus.includes('research') || focus.includes('pacing') || focus.includes('challenge');
    if (filterId === 'viewpoints') return focus.includes('viewpoints') || focus.includes('pacing') || focus.includes('challenge');
  }
  return true;
}

function emptySkillState(): Khan13SkillState {
  return {
    level: 'not_started',
    learnOpened: false,
    practiceAttempts: 0,
    practiceBestScore: 0,
    practiceTotalCorrect: 0,
    practiceTotalAnswered: 0,
    timeSpentSeconds: 0,
    needsReview: false,
  };
}

function emptyCourseState(): Khan13PersistedState {
  return {
    skills: {},
    checkpoints: {},
    unitTests: {},
    attemptHistory: [],
    mistakes: [],
    totalTimeSpentSeconds: 0,
    totalHintsUsed: 0,
    scratchpadNotes: {},
  };
}

function loadState(storageKey: string): Khan13PersistedState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return emptyCourseState();
    const parsed = JSON.parse(raw) as Partial<Khan13PersistedState>;
    return {
      skills: parsed.skills && typeof parsed.skills === 'object' ? parsed.skills : {},
      checkpoints: parsed.checkpoints && typeof parsed.checkpoints === 'object' ? parsed.checkpoints : {},
      unitTests: parsed.unitTests && typeof parsed.unitTests === 'object' ? parsed.unitTests : {},
      attemptHistory: Array.isArray(parsed.attemptHistory) ? parsed.attemptHistory : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      totalTimeSpentSeconds: typeof parsed.totalTimeSpentSeconds === 'number' ? parsed.totalTimeSpentSeconds : 0,
      totalHintsUsed: typeof parsed.totalHintsUsed === 'number' ? parsed.totalHintsUsed : 0,
      lastUnitId: parsed.lastUnitId,
      lastSkillId: parsed.lastSkillId,
      scratchpadNotes:
        parsed.scratchpadNotes && typeof parsed.scratchpadNotes === 'object' ? parsed.scratchpadNotes : {},
    };
  } catch {
    return emptyCourseState();
  }
}

const RANK: Record<Khan13MasteryLevel, number> = {
  not_started: 0,
  attempted: 1,
  familiar: 2,
  proficient: 3,
  mastered: 4,
};

function promoteLevel(current: Khan13MasteryLevel, target: Khan13MasteryLevel): Khan13MasteryLevel {
  return RANK[target] > RANK[current] ? target : current;
}

function normalizeWritten(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, '').replace(/[$,]/g, '');
}

function gradeQuestion(
  q: Khan13Question,
  val: string | number | undefined
): { isCorrect: boolean; userDisplay: string; correctDisplay: string } {
  if (q.format === 'written') {
    const raw = String(val ?? '').trim();
    const norm = normalizeWritten(raw);
    const accepted = (q.acceptedAnswers || []).map(normalizeWritten);
    let ok = norm.length > 0 && accepted.includes(norm);
    if (!ok && q.numericTolerance !== undefined && raw !== '') {
      const nVal = Number(raw);
      const targetNum = Number((q.acceptedAnswers || [''])[0]);
      if (Number.isFinite(nVal) && Number.isFinite(targetNum)) {
        ok = Math.abs(nVal - targetNum) <= q.numericTolerance;
      }
    }
    return {
      isCorrect: ok,
      userDisplay: raw || '(blank)',
      correctDisplay: (q.acceptedAnswers || [])[0] || '',
    };
  }
  const idx = typeof val === 'number' ? val : -1;
  const opts = q.options || [];
  const cIdx = q.correctIndex ?? 0;
  return {
    isCorrect: idx === cIdx,
    userDisplay: idx >= 0 && opts[idx] ? opts[idx] : '(no selection)',
    correctDisplay: opts[cIdx] || '',
  };
}

export const Khan13MasteryWorkspace: React.FC<{
  course: Khan13Course;
  onSelectCourseId?: (courseId: Khan13Course['id']) => void;
}> = ({ course, onSelectCourseId }) => {
  const { navigateTo, setActiveMentorContext } = useFoundation();
  const [state, setState] = useState<Khan13PersistedState>(() => loadState(course.storageKey));

  const initialUnitId = useMemo(() => {
    const saved = state.lastUnitId;
    if (saved && course.units.some((u) => u.id === saved)) return saved;
    return course.units[0]?.id || '';
  }, [course.units, state.lastUnitId]);

  const [selectedUnitId, setSelectedUnitId] = useState<string>(initialUnitId);
  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>({
    [initialUnitId]: true,
  });
  const [pathwayFilter, setPathwayFilter] = useState<string>('all');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Desktop player is permanently docked; only the mobile slide-over is dismissible.
  const rightOpenDesktop = true;
  const [rightOpenMobile, setRightOpenMobile] = useState(false);
  const [playerMode, setPlayerMode] = useState<PlayerMode>(() => {
    const u = course.units.find((unit) => unit.id === initialUnitId) || course.units[0];
    const s =
      (state.lastSkillId && u?.skills.find((sk) => sk.id === state.lastSkillId)) || u?.skills[0];
    return { kind: 'learn', unitId: u?.id || '', skillId: s?.id || '' };
  });

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [hintStep, setHintStep] = useState<Record<string, number>>({});
  const [runnerResult, setRunnerResult] = useState<RunnerResultSummary | null>(null);
  const [sessionStartMs, setSessionStartMs] = useState<number>(Date.now());

  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const loaded = loadState(course.storageKey);
    setState(loaded);
    const u =
      (loaded.lastUnitId && course.units.find((unit) => unit.id === loaded.lastUnitId)) ||
      course.units[0];
    const s =
      (loaded.lastSkillId && u?.skills.find((sk) => sk.id === loaded.lastSkillId)) || u?.skills[0];
    if (u) {
      setSelectedUnitId(u.id);
      setExpandedUnitIds({ [u.id]: true });
      setPlayerMode({ kind: 'learn', unitId: u.id, skillId: s?.id || '' });
    }
    resetRunner();
    setPathwayFilter('all');
    setRightOpenMobile(false);
  }, [course]);

  useEffect(() => {
    try {
      window.localStorage.setItem(course.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [course.storageKey, state]);

  useEffect(() => {
    if (!timerEnabled || !timerRunning || timeLeft <= 0 || runnerResult) return;
    if (
      playerMode.kind !== 'practice' &&
      playerMode.kind !== 'checkpoint' &&
      playerMode.kind !== 'unit_test'
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, timerRunning, timeLeft, runnerResult, playerMode.kind]);

  const resetRunner = (durationMinutes?: number) => {
    setCurrentIdx(0);
    setAnswers({});
    setCheckedMap({});
    setHintStep({});
    setRunnerResult(null);
    setSessionStartMs(Date.now());
    setTimeLeft(durationMinutes && durationMinutes > 0 ? durationMinutes * 60 : 600);
    setTimerRunning(false);
  };

  const skillStateOf = (skillId: string): Khan13SkillState =>
    state.skills[skillId] || emptySkillState();

  const allSkills = useMemo(() => course.units.flatMap((u) => u.skills), [course.units]);
  const skillLookup = useMemo(() => {
    const map: Record<string, { skill: Khan13Course['units'][number]['skills'][number]; unit: Khan13Unit }> = {};
    for (const u of course.units) {
      for (const s of u.skills) map[s.id] = { skill: s, unit: u };
    }
    return map;
  }, [course.units]);

  const { totalPoints, completionPct, masteryCounts, openMistakesCount } = useMemo(() => {
    let pts = 0;
    const counts: Record<Khan13MasteryLevel, number> = {
      not_started: 0,
      attempted: 0,
      familiar: 0,
      proficient: 0,
      mastered: 0,
    };
    for (const s of allSkills) {
      const lvl = (state.skills[s.id] || emptySkillState()).level;
      pts += MASTERY_POINTS_MAP[lvl];
      counts[lvl] += 1;
    }
    const target = course.totalPointsTarget || allSkills.length * 100;
    return {
      totalPoints: pts,
      completionPct: Math.round((pts / Math.max(1, target)) * 100),
      masteryCounts: counts,
      openMistakesCount: state.mistakes.filter((m) => !m.resolved).length,
    };
  }, [allSkills, state.skills, state.mistakes, course.totalPointsTarget]);

  const activeUnit =
    course.units.find((u) => u.id === selectedUnitId) || course.units[0];

  const unitStats = (u: Khan13Unit) => {
    let pts = 0;
    let mastered = 0;
    let attemptedOrHigher = 0;
    for (const s of u.skills) {
      const lvl = skillStateOf(s.id).level;
      pts += MASTERY_POINTS_MAP[lvl];
      if (lvl === 'mastered') mastered += 1;
      if (lvl !== 'not_started') attemptedOrHigher += 1;
    }
    const maxPts = u.skills.length * 100;
    const pct = Math.round((pts / Math.max(1, maxPts)) * 100);
    const status: 'completed' | 'in_progress' | 'available' =
      mastered === u.skills.length && u.skills.length > 0
        ? 'completed'
        : attemptedOrHigher > 0
          ? 'in_progress'
          : 'available';
    return { pts, maxPts, pct, mastered, attemptedOrHigher, status };
  };

  const activeUnitStats = unitStats(activeUnit);
  const unattemptedSkillsInUnit = activeUnit.skills.filter(
    (s) => skillStateOf(s.id).level === 'not_started'
  );
  const unitTestUnlocked = unattemptedSkillsInUnit.length === 0;

  const playerUnit =
    'unitId' in playerMode
      ? course.units.find((u) => u.id === playerMode.unitId) || activeUnit
      : activeUnit;
  const activeSkill =
    playerMode.kind === 'learn' || playerMode.kind === 'practice'
      ? playerUnit.skills.find((s) => s.id === playerMode.skillId) || playerUnit.skills[0]
      : undefined;
  const activeCheckpoint =
    playerMode.kind === 'checkpoint'
      ? playerUnit.checkpoints.find((c) => c.id === playerMode.checkpointId) || playerUnit.checkpoints[0]
      : undefined;

  useEffect(() => {
    setActiveMentorContext({
      lessonTitle: `${course.shortTitle} · ${activeUnit.title}${activeSkill ? ` · ${activeSkill.title}` : ''}`,
    });
  }, [course.shortTitle, activeUnit.title, activeSkill?.title, setActiveMentorContext]);

  const openRight = () => {
    setRightOpenMobile(true);
  };

  const selectUnit = (unit: Khan13Unit) => {
    setSelectedUnitId(unit.id);
    setExpandedUnitIds((prev) => ({ ...prev, [unit.id]: true }));
    setMobileSidebarOpen(false);
    setState((prev) => ({ ...prev, lastUnitId: unit.id }));
  };

  const openLearn = (unitId: string, skillId: string) => {
    setSelectedUnitId(unitId);
    setExpandedUnitIds((prev) => ({ ...prev, [unitId]: true }));
    setPlayerMode({ kind: 'learn', unitId, skillId });
    resetRunner();
    openRight();
    setState((prev) => {
      const curr = prev.skills[skillId] || emptySkillState();
      return {
        ...prev,
        lastUnitId: unitId,
        lastSkillId: skillId,
        skills: {
          ...prev.skills,
          [skillId]: { ...curr, learnOpened: true },
        },
      };
    });
  };

  const openPractice = (unitId: string, skillId: string) => {
    setSelectedUnitId(unitId);
    setPlayerMode({ kind: 'practice', unitId, skillId });
    resetRunner(10);
    setTimerEnabled(false);
    openRight();
    setState((prev) => ({ ...prev, lastUnitId: unitId, lastSkillId: skillId }));
  };

  const openCheckpoint = (unitId: string, checkpointId: string) => {
    const u = course.units.find((unit) => unit.id === unitId) || activeUnit;
    const cp = u.checkpoints.find((c) => c.id === checkpointId) || u.checkpoints[0];
    setSelectedUnitId(unitId);
    setPlayerMode({ kind: 'checkpoint', unitId, checkpointId });
    resetRunner(cp?.estimatedMinutes || 10);
    setTimerEnabled(false);
    openRight();
  };

  const openUnitTest = (unit: Khan13Unit) => {
    setSelectedUnitId(unit.id);
    setPlayerMode({ kind: 'unit_test', unitId: unit.id });
    resetRunner(unit.unitTest.estimatedMinutes || 20);
    setTimerEnabled(course.id === 'act_science_13');
    setTimerRunning(course.id === 'act_science_13');
    openRight();
  };

  const openUtilityPanel = (kind: 'black_notebook' | 'analytics' | 'grapher') => {
    setPlayerMode({ kind });
    openRight();
  };

  const handleRevealHint = (qId: string, maxHints: number) => {
    setHintStep((prev) => {
      const curr = prev[qId] || 0;
      if (curr >= maxHints) return prev;
      setState((st) => ({ ...st, totalHintsUsed: (st.totalHintsUsed || 0) + 1 }));
      return { ...prev, [qId]: curr + 1 };
    });
  };

  const handleCheckQuestion = (q: Khan13Question, skillId: string, sourceLabel: string) => {
    const val = answers[q.id];
    const grade = gradeQuestion(q, val);
    setCheckedMap((prev) => ({ ...prev, [q.id]: true }));

    if (!grade.isCorrect) {
      const lookup = skillLookup[skillId];
      const skillObj = lookup?.skill;
      const unitObj = lookup?.unit || activeUnit;
      setState((prev) => {
        const existingIdx = prev.mistakes.findIndex(
          (m) => m.skillId === skillId && m.prompt === q.prompt
        );
        if (existingIdx >= 0) {
          const updated = [...prev.mistakes];
          updated[existingIdx] = {
            ...updated[existingIdx],
            userAnswer: grade.userDisplay,
            repeatCount: updated[existingIdx].repeatCount + 1,
            resolved: false,
            recordedAt: new Date().toISOString(),
          };
          return { ...prev, mistakes: updated };
        }
        const entry: Khan13MistakeEntry = {
          id: `nb-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          skillId,
          unitNumber: unitObj.unitNumber,
          skillTitle: skillObj?.title || q.conceptTag,
          conceptTag: q.conceptTag,
          sourceLabel,
          prompt: q.prompt,
          userAnswer: grade.userDisplay,
          correctAnswer: grade.correctDisplay,
          explanation: q.explanation,
          prerequisiteLabel: skillObj?.prerequisiteLabel || 'Core concept foundations',
          courseTitle: course.shortTitle,
          commonTrap: q.commonTrap,
          ruleToRemember: skillObj?.learn.formulaCard?.formula
            ? `${skillObj.learn.formulaCard.label}: ${skillObj.learn.formulaCard.note}`
            : skillObj?.learn.commonTrap || q.commonTrap,
          solutionSteps: q.solutionSteps,
          recommendedReview: `Re-read "${skillObj?.title || q.conceptTag}" Learn article and retry the 4 Practice questions.`,
          repeatCount: 1,
          resolved: false,
          recordedAt: new Date().toISOString(),
        };
        return { ...prev, mistakes: [entry, ...prev.mistakes].slice(0, 120) };
      });
    }
  };

  const handleFinishRunner = () => {
    setTimerRunning(false);
    const elapsedSec = Math.max(1, Math.round((Date.now() - sessionStartMs) / 1000));

    if (playerMode.kind === 'practice' && activeSkill) {
      const qs = activeSkill.practiceQuestions;
      let correct = 0;
      for (const q of qs) if (gradeQuestion(q, answers[q.id]).isCorrect) correct += 1;
      const total = qs.length;
      const pct = Math.round((correct / Math.max(1, total)) * 100);
      const passed = pct >= 75;
      const curr = skillStateOf(activeSkill.id);
      const newLevel = passed
        ? promoteLevel(curr.level, 'familiar')
        : promoteLevel(curr.level, 'attempted');

      setState((prev) => {
        const s = prev.skills[activeSkill.id] || emptySkillState();
        return {
          ...prev,
          totalTimeSpentSeconds: prev.totalTimeSpentSeconds + elapsedSec,
          skills: {
            ...prev.skills,
            [activeSkill.id]: {
              ...s,
              level: newLevel,
              practiceAttempts: s.practiceAttempts + 1,
              practiceBestScore: Math.max(s.practiceBestScore, correct),
              practiceTotalCorrect: s.practiceTotalCorrect + correct,
              practiceTotalAnswered: s.practiceTotalAnswered + total,
              timeSpentSeconds: s.timeSpentSeconds + elapsedSec,
              lastPracticedAt: new Date().toISOString(),
              needsReview: passed ? false : s.needsReview,
            },
          },
          attemptHistory: [
            {
              id: `att-${Date.now()}`,
              kind: 'practice' as const,
              targetId: activeSkill.id,
              title: `${playerUnit.title.split(':')[0]} · ${activeSkill.title}`,
              score: correct,
              total,
              pct,
              passed,
              durationSeconds: elapsedSec,
              timestamp: new Date().toISOString(),
            },
            ...prev.attemptHistory,
          ].slice(0, 60),
        };
      });

      setRunnerResult({
        kind: 'practice',
        title: activeSkill.title,
        score: correct,
        total,
        pct,
        passed,
        message: passed
          ? `You reached Familiar (50 pts) or kept your higher level! Complete the Checkpoint Quiz next to earn Proficient (80 pts).`
          : `Skill moved to Attempted (0 pts). Review the worked examples and Black Notebook, then score at least 3/4 (75%) to reach Familiar.`,
        skillBreakdown: [
          {
            skillId: activeSkill.id,
            skillTitle: activeSkill.title,
            correct,
            total,
            previousLevel: curr.level,
            newLevel,
            downgraded: false,
          },
        ],
      });
      return;
    }

    if (playerMode.kind === 'checkpoint' && activeCheckpoint) {
      const qs = activeCheckpoint.questions;
      const bySkill: Record<string, { correct: number; total: number }> = {};
      let correct = 0;
      for (const q of qs) {
        const ok = gradeQuestion(q, answers[q.id]).isCorrect;
        if (ok) correct += 1;
        const entry = bySkill[q.skillId] || { correct: 0, total: 0 };
        entry.total += 1;
        if (ok) entry.correct += 1;
        bySkill[q.skillId] = entry;
      }
      const total = qs.length;
      const pct = Math.round((correct / Math.max(1, total)) * 100);
      const passed = pct >= (activeCheckpoint.passingPct || 80);

      const breakdown: SkillReportRow[] = [];
      setState((prev) => {
        const nextSkills = { ...prev.skills };
        for (const sid of activeCheckpoint.skillIds) {
          const sCurr = nextSkills[sid] || emptySkillState();
          const stat = bySkill[sid] || { correct: 0, total: 0 };
          let nextLevel = sCurr.level;
          if (passed && stat.total > 0 && stat.correct === stat.total) {
            nextLevel = promoteLevel(sCurr.level, 'proficient');
          } else if (passed && stat.total === 0) {
            nextLevel = promoteLevel(sCurr.level, 'proficient');
          } else if (stat.total > 0 && stat.correct > 0) {
            nextLevel = promoteLevel(sCurr.level, 'attempted');
          }
          nextSkills[sid] = { ...sCurr, level: nextLevel, needsReview: passed ? false : sCurr.needsReview };
          breakdown.push({
            skillId: sid,
            skillTitle: skillLookup[sid]?.skill.title || sid,
            correct: stat.correct,
            total: stat.total,
            previousLevel: sCurr.level,
            newLevel: nextLevel,
            downgraded: false,
          });
        }
        const prevQuiz = prev.checkpoints[activeCheckpoint.id] || { attempts: 0, bestPct: 0, passed: false };
        return {
          ...prev,
          totalTimeSpentSeconds: prev.totalTimeSpentSeconds + elapsedSec,
          skills: nextSkills,
          checkpoints: {
            ...prev.checkpoints,
            [activeCheckpoint.id]: {
              attempts: prevQuiz.attempts + 1,
              bestPct: Math.max(prevQuiz.bestPct, pct),
              passed: prevQuiz.passed || passed,
              lastAttemptAt: new Date().toISOString(),
            },
          },
          attemptHistory: [
            {
              id: `att-${Date.now()}`,
              kind: 'checkpoint' as const,
              targetId: activeCheckpoint.id,
              title: `${playerUnit.title.split(':')[0]} · ${activeCheckpoint.title}`,
              score: correct,
              total,
              pct,
              passed,
              durationSeconds: elapsedSec,
              timestamp: new Date().toISOString(),
            },
            ...prev.attemptHistory,
          ].slice(0, 60),
        };
      });

      setRunnerResult({
        kind: 'checkpoint',
        title: `${playerUnit.title.split(':')[0]} · ${activeCheckpoint.title}`,
        score: correct,
        total,
        pct,
        passed,
        message: passed
          ? `Checkpoint passed! Eligible skills with verified correct answers progressed to Proficient (80 pts). Points are never double-counted.`
          : `Score at least 80% (${Math.ceil(total * 0.8)}/${total}) to unlock Proficient status. Check missed questions in Black Notebook.`,
        skillBreakdown: breakdown,
      });
      return;
    }

    if (playerMode.kind === 'unit_test') {
      const qs = playerUnit.unitTest.questions;
      const bySkill: Record<string, { correct: number; total: number }> = {};
      let correct = 0;
      for (const q of qs) {
        const ok = gradeQuestion(q, answers[q.id]).isCorrect;
        if (ok) correct += 1;
        const entry = bySkill[q.skillId] || { correct: 0, total: 0 };
        entry.total += 1;
        if (ok) entry.correct += 1;
        bySkill[q.skillId] = entry;
      }
      const total = qs.length;
      const pct = Math.round((correct / Math.max(1, total)) * 100);
      const passed = pct >= (playerUnit.unitTest.passingPct || 80);

      const breakdown: SkillReportRow[] = [];
      let downgradedCount = 0;
      let newlyMasteredCount = 0;

      setState((prev) => {
        const nextSkills = { ...prev.skills };
        for (const s of playerUnit.skills) {
          const sCurr = nextSkills[s.id] || emptySkillState();
          const stat = bySkill[s.id];
          let nextLevel = sCurr.level;
          let downgraded = false;
          let needsReview = sCurr.needsReview;

          if (stat && stat.total > 0) {
            if (stat.correct === stat.total && passed) {
              if (sCurr.level !== 'mastered') newlyMasteredCount += 1;
              nextLevel = 'mastered';
              needsReview = false;
            } else if (stat.correct < stat.total && sCurr.level === 'mastered') {
              nextLevel = 'proficient';
              downgraded = true;
              needsReview = true;
              downgradedCount += 1;
            } else if (stat.correct === stat.total && !passed) {
              nextLevel = promoteLevel(sCurr.level, 'proficient');
            } else if (stat.correct < stat.total && sCurr.level === 'not_started') {
              nextLevel = 'attempted';
            }
          }

          nextSkills[s.id] = { ...sCurr, level: nextLevel, needsReview };
          if (stat) {
            breakdown.push({
              skillId: s.id,
              skillTitle: s.title,
              correct: stat.correct,
              total: stat.total,
              previousLevel: sCurr.level,
              newLevel: nextLevel,
              downgraded,
            });
          }
        }
        const prevTest = prev.unitTests[playerUnit.unitTest.id] || { attempts: 0, bestPct: 0, passed: false };
        return {
          ...prev,
          totalTimeSpentSeconds: prev.totalTimeSpentSeconds + elapsedSec,
          skills: nextSkills,
          unitTests: {
            ...prev.unitTests,
            [playerUnit.unitTest.id]: {
              attempts: prevTest.attempts + 1,
              bestPct: Math.max(prevTest.bestPct, pct),
              passed: prevTest.passed || passed,
              lastAttemptAt: new Date().toISOString(),
            },
          },
          attemptHistory: [
            {
              id: `att-${Date.now()}`,
              kind: 'unit_test' as const,
              targetId: playerUnit.unitTest.id,
              title: playerUnit.unitTest.title,
              score: correct,
              total,
              pct,
              passed,
              durationSeconds: elapsedSec,
              timestamp: new Date().toISOString(),
            },
            ...prev.attemptHistory,
          ].slice(0, 60),
        };
      });

      const msg = passed
        ? `Unit Test passed! ${newlyMasteredCount} skill(s) earned Mastered Crown status (100 pts) from skill-specific evidence.${
            downgradedCount > 0 ? ` ${downgradedCount} missed Mastered skill(s) dropped to Proficient for review.` : ''
          }`
        : `Overall score below 80%. Individual mastered skills you missed were downgraded to Proficient for review; unrelated skills remain intact.`;

      setRunnerResult({
        kind: 'unit_test',
        title: playerUnit.unitTest.title,
        score: correct,
        total,
        pct,
        passed,
        message: msg,
        skillBreakdown: breakdown,
      });
    }
  };

  const handleToggleMistakeResolved = (id: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, resolved: !m.resolved } : m)),
    }));
  };

  const CourseIcon =
    course.id === 'math_mastery_13'
      ? Sigma
      : course.id === 'sat_adaptive_13'
        ? BookOpen
        : FlaskConical;

  const unitItems = useMemo(() => {
    const items: Array<
      | { type: 'skill'; skill: Khan13Unit['skills'][number]; index: number }
      | { type: 'checkpoint'; checkpoint: Khan13Unit['checkpoints'][number] }
    > = [];
    const cpByLastSkill = new Map<string, Khan13Unit['checkpoints'][number]>();
    for (const cp of activeUnit.checkpoints) {
      const lastId = cp.skillIds[cp.skillIds.length - 1];
      if (lastId) cpByLastSkill.set(lastId, cp);
    }
    activeUnit.skills.forEach((skill, idx) => {
      items.push({ type: 'skill', skill, index: idx + 1 });
      const cp = cpByLastSkill.get(skill.id);
      if (cp) items.push({ type: 'checkpoint', checkpoint: cp });
    });
    return items;
  }, [activeUnit]);

  const renderSidebar = () => (
    <div className="flex flex-col h-full bg-[var(--world-sidebar)] text-[var(--world-text)]">
      <div className="p-3.5 border-b border-[var(--world-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-text)] flex items-center justify-center shrink-0">
              <CourseIcon className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--world-text-soft)] truncate">
              {course.badgeLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1 rounded text-[var(--world-text-muted)] hover:bg-[var(--world-surface-soft)] cursor-pointer"
            aria-label="Close course sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Course Switcher Dropdown */}
        <div className="space-y-1">
          <label htmlFor="khan13-course-select" className="sr-only">
            Switch course
          </label>
          <select
            id="khan13-course-select"
            value={course.id}
            onChange={(e) => {
              const target = COURSE_SWITCHERS.find((cs) => cs.id === e.target.value);
              if (!target) return;
              if (onSelectCourseId) {
                onSelectCourseId(target.id);
              } else {
                navigateTo(target.section);
              }
            }}
            className="w-full px-2.5 py-2 rounded-lg border border-[var(--world-border-strong)] bg-[var(--world-surface)] text-xs font-bold text-[var(--world-text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
          >
            {COURSE_SWITCHERS.map((cs) => (
              <option key={cs.id} value={cs.id}>
                {cs.label}
              </option>
            ))}
          </select>
        </div>

        {/* Live Course Mastery Points & Animated Bar */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--world-text)] tabular-nums">
              {totalPoints.toLocaleString()} / {course.totalPointsTarget.toLocaleString()}
            </span>
            <span className="text-[11px] font-semibold text-[var(--accent-primary)] tabular-nums">
              {completionPct}%
            </span>
          </div>
          <div className="text-[10px] text-[var(--world-text-soft)] -mt-1">
            Mastery Points Earned
          </div>
          <div className="h-2 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, completionPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Optional Pathway Filter (SAT Math vs R&W / ACT Science Passages) */}
      {(course.id === 'sat_adaptive_13' || course.id === 'act_science_13') && (
        <div className="px-3 pt-2.5 pb-1 flex flex-wrap gap-1 border-b border-[var(--world-border)] bg-[var(--world-sidebar)]">
          {(course.id === 'sat_adaptive_13' ? SAT_PATHWAY_FILTERS : ACT_PATHWAY_FILTERS).map((pf) => {
            const active = pathwayFilter === pf.id;
            return (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPathwayFilter(pf.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer mb-1.5 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                    : 'bg-[var(--world-surface)] text-[var(--world-text-muted)] border-[var(--world-border)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
                }`}
              >
                {pf.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Scrollable 13-Unit Navigation Grouped by 4 Tiers */}
      <nav aria-label="Course units" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {TIER_ORDER.map((tier) => {
          const tierUnits = course.units.filter(
            (u) => u.tier === tier.id && matchesPathwayFilter(course.id, u, pathwayFilter)
          );
          if (tierUnits.length === 0) return null;
          return (
            <div key={tier.id} className="space-y-1">
              <div className="px-1.5 pb-1 flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border ${tier.badgeCls}`}>
                  {tier.label}
                </span>
                <span className="text-[10px] text-[var(--world-text-soft)]">{tier.range}</span>
              </div>

              {tierUnits.map((unit) => {
                const stats = unitStats(unit);
                const isSelected = unit.id === activeUnit.id;
                const isExpanded = !!expandedUnitIds[unit.id];
                const cleanTitle = unit.title.replace(/^Unit \d+:\s*/, '');

                return (
                  <div key={unit.id} className="space-y-0.5">
                    <div
                      className={`rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-[var(--world-surface)] border-[var(--accent-primary)] shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-[var(--world-surface-soft)]'
                      }`}
                    >
                      <div className="flex items-start gap-1 p-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedUnitIds((prev) => ({
                              ...prev,
                              [unit.id]: !prev[unit.id],
                            }))
                          }
                          className="p-0.5 text-[var(--world-text-soft)] hover:text-[var(--world-text)] cursor-pointer mt-0.5 shrink-0"
                          aria-label={isExpanded ? `Collapse Unit ${unit.unitNumber}` : `Expand Unit ${unit.unitNumber}`}
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => selectUnit(unit)}
                          className="flex-1 min-w-0 text-left cursor-pointer space-y-1"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span
                              className={`text-[12px] leading-tight ${
                                isSelected
                                  ? 'font-bold text-[var(--accent-primary)]'
                                  : 'font-semibold text-[var(--world-text)]'
                              }`}
                            >
                              Unit {unit.unitNumber}: {cleanTitle}
                            </span>
                            {stats.status === 'completed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                            ) : stats.status === 'in_progress' ? (
                              <span className="w-2 h-2 rounded-full bg-[var(--accent-secondary)] shrink-0 mt-1" title="In progress" />
                            ) : (
                              <span className="w-2 h-2 rounded-full border border-[var(--world-border-strong)] shrink-0 mt-1" title="Not started" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
                                style={{ width: `${stats.pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-semibold text-[var(--world-text-soft)] tabular-nums shrink-0">
                              {stats.mastered}/{unit.skills.length} · {stats.pct}%
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pl-6 pr-1 pb-1 space-y-0.5">
                        {unit.skills.map((s, si) => {
                          const sLevel = skillStateOf(s.id).level;
                          const isCurrentSkill =
                            (playerMode.kind === 'learn' || playerMode.kind === 'practice') &&
                            playerMode.skillId === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => openLearn(unit.id, s.id)}
                              className={`w-full text-left px-2 py-1 rounded text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                                isCurrentSkill
                                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                                  : 'text-[var(--world-text-muted)] hover:bg-[var(--world-surface-soft)] hover:text-[var(--world-text)]'
                              }`}
                            >
                              <span className="truncate">
                                {si + 1}. {s.title}
                              </span>
                              {sLevel === 'mastered' ? (
                                <Crown className="w-3 h-3 text-[var(--accent-secondary)] shrink-0" />
                              ) : sLevel !== 'not_started' ? (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-secondary)] shrink-0" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] shadow-sm overflow-hidden">
      {/* Compact Mobile / Tablet Bar */}
      <div className="lg:hidden px-3 py-2.5 bg-[var(--world-sidebar)] border-b border-[var(--world-border)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-semibold text-[var(--world-text)] flex items-center gap-1.5 cursor-pointer"
        >
          <Menu className="w-4 h-4 text-[var(--accent-primary)]" />
          Units (13)
        </button>
        <div className="text-xs font-bold text-[var(--accent-primary)] tabular-nums truncate">
          {totalPoints.toLocaleString()} / {course.totalPointsTarget.toLocaleString()} pts ({completionPct}%)
        </div>
        <button
          type="button"
          onClick={() => setRightOpenMobile(true)}
          className="world-btn-primary px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
        >
          <PanelRightOpen className="w-3.5 h-3.5" />
          Player
        </button>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 border-r border-[var(--world-border-strong)]">
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* ==================== THREE-COLUMN DESKTOP SHELL ==================== */}
      <div
        className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_430px] lg:h-[calc(100vh-110px)] lg:min-h-[680px]"
      >
        {/* COLUMN 1 — LEFT NAVIGATION SIDEBAR (~260px) */}
        <div className="hidden lg:flex flex-col min-h-0 border-r border-[var(--world-border)] overflow-hidden">
          {renderSidebar()}
        </div>

        {/* COLUMN 2 — CENTER CURRICULUM WORKSPACE (flexible) */}
        <main
          aria-label="Unit skills and assessments"
          className="flex flex-col min-h-0 bg-[var(--world-canvas)] overflow-y-auto"
        >
          {/* Unit Header & Live Mastery Summary */}
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--world-border)] space-y-3 bg-[var(--world-surface)] sticky top-0 z-10">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-[var(--world-surface-soft)] border border-[var(--world-border)] text-[var(--world-text-muted)]">
                    {activeUnit.tierLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--accent-primary)] tabular-nums">
                    Unit {course.units.findIndex((u) => u.id === activeUnit.id) + 1} of {course.units.length}
                  </span>
                  <span className="text-xs text-[var(--world-text-soft)]">{activeUnit.domainFocus}</span>
                </div>
                <h1 className="font-serif-display text-lg sm:text-xl font-bold text-[var(--world-text)] leading-snug">
                  {activeUnit.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openUtilityPanel('black_notebook')}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    playerMode.kind === 'black_notebook' && rightOpenDesktop
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Black Notebook
                  {openMistakesCount > 0 && (
                    <span className="px-1.5 rounded-full bg-[var(--accent-rose)] text-[var(--accent-primary-text)] text-[10px] font-bold">
                      {openMistakesCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openUtilityPanel('analytics')}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                    playerMode.kind === 'analytics' && rightOpenDesktop
                      ? 'bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] border-[var(--accent-secondary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Analytics
                </button>
                <button
                  type="button"
                  onClick={() => openUtilityPanel('grapher')}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                    playerMode.kind === 'grapher' && rightOpenDesktop
                      ? 'bg-[var(--accent-sky)] text-[var(--accent-primary-text)] border-[var(--accent-sky)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <LineChart className="w-3.5 h-3.5" />
                  Grapher
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--world-text)] tabular-nums">
                  {activeUnitStats.pts.toLocaleString()} / {activeUnitStats.maxPts.toLocaleString()} Unit Points ·{' '}
                  <span className="text-[var(--world-text-muted)] font-medium">
                    {activeUnitStats.mastered} of {activeUnit.skills.length} Skills Mastered
                  </span>
                </span>
                <span className="font-bold text-[var(--accent-secondary)] tabular-nums">
                  {activeUnitStats.pct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-700 ease-out"
                  style={{ width: `${activeUnitStats.pct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Vertically Stacked Skill Cards + Checkpoint Quizzes + Unit Test */}
          <div className="px-4 sm:px-6 py-5 space-y-3.5">
            {unitItems.map((item) => {
              if (item.type === 'skill') {
                const { skill, index } = item;
                const sState = skillStateOf(skill.id);
                const isLearningThis =
                  playerMode.kind === 'learn' && playerMode.skillId === skill.id && rightOpenDesktop;
                const isPracticingThis =
                  playerMode.kind === 'practice' && playerMode.skillId === skill.id && rightOpenDesktop;

                return (
                  <article
                    key={skill.id}
                    className={`rounded-xl border p-4 bg-[var(--world-surface)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isLearningThis || isPracticingThis
                        ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/30 shadow-sm'
                        : 'border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                    }`}
                  >
                    <div className="min-w-0 space-y-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-[var(--world-text-soft)] uppercase tracking-wide">
                            Skill {index}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] border border-[var(--world-border)]">
                            {skill.domainLabel}
                          </span>
                        </div>
                        <h3 className="text-[15px] font-bold text-[var(--world-text)] mt-0.5 leading-snug">
                          {skill.title}
                        </h3>
                        <p className="text-xs text-[var(--world-text-muted)] mt-0.5">
                          {skill.singleConcept}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openLearn(activeUnit.id, skill.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            isLearningThis
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                              : 'bg-[var(--world-surface-soft)] text-[var(--world-text)] border-[var(--world-border)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                          }`}
                        >
                          Learn (Article &amp; Worked Examples)
                        </button>
                        <button
                          type="button"
                          onClick={() => openPractice(activeUnit.id, skill.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            isPracticingThis
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                              : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35 hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)]'
                          }`}
                        >
                          Practice (4 Questions)
                        </button>
                      </div>
                    </div>

                    <Khan13MasteryMeter
                      level={sState.level}
                      needsReview={sState.needsReview}
                    />
                  </article>
                );
              }

              // Interleaved Checkpoint Quiz Card
              const cp = item.checkpoint;
              const cpState = state.checkpoints[cp.id];
              const maxCpPts = cp.skillIds.length * 80;
              const skillNums = cp.skillIds
                .map((sid) => activeUnit.skills.findIndex((s) => s.id === sid) + 1)
                .filter((n) => n > 0);
              const rangeLabel =
                skillNums.length > 0
                  ? `Tests Skills ${skillNums[0]}–${skillNums[skillNums.length - 1]}`
                  : `Tests ${cp.skillIds.length} skills`;
              const isActiveCp =
                playerMode.kind === 'checkpoint' && playerMode.checkpointId === cp.id && rightOpenDesktop;

              return (
                <div
                  key={cp.id}
                  className={`rounded-xl border-2 border-dashed p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActiveCp
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : cpState?.passed
                        ? 'border-[var(--accent-sage)]/55 bg-[var(--accent-sage-soft)]'
                        : 'border-[var(--accent-primary)]/40 bg-[var(--world-surface)]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Target className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span className="text-sm font-bold text-[var(--world-text)]">
                        Quiz {cp.orderInUnit} — Checkpoint (Up to {maxCpPts} Mastery Points)
                      </span>
                      {cpState?.passed && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--accent-sage)] text-[var(--accent-primary-text)] text-[10px] font-bold">
                          Passed · {cpState.bestPct}%
                        </span>
                      )}
                      {cpState && !cpState.passed && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border border-[var(--accent-brass)]/30 text-[10px] font-bold">
                          Best {cpState.bestPct}%
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--world-text-muted)]">
                      {rangeLabel} · {cp.questions.length} Questions · Pass ≥80% for Proficient
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckpoint(activeUnit.id, cp.id)}
                    className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {cpState ? 'Retake Quiz' : 'Start Quiz'} ({cp.questions.length} Qs)
                  </button>
                </div>
              );
            })}

            {/* Comprehensive Unit Test Card */}
            {(() => {
              const ut = activeUnit.unitTest;
              const utState = state.unitTests[ut.id];
              const maxUtPts = activeUnit.skills.length * 100;
              const isActiveUt =
                playerMode.kind === 'unit_test' && playerMode.unitId === activeUnit.id && rightOpenDesktop;

              return (
                <div
                  className={`rounded-xl border-2 p-5 mt-4 space-y-3 ${
                    isActiveUt
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)]'
                      : 'border-[var(--accent-secondary)]/45 bg-[var(--world-surface)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <FileText className="w-5 h-5 text-[var(--accent-secondary)]" />
                        <h3 className="text-base font-bold text-[var(--world-text)]">
                          Unit {activeUnit.unitNumber} Test — Comprehensive (Up to {maxUtPts} Mastery Points)
                        </h3>
                        {utState?.passed && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-[10px] font-bold">
                            Best {utState.bestPct}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--world-text-muted)]">
                        {ut.questions.length} Questions · {ut.estimatedMinutes} mins · Covers all {activeUnit.skills.length} skills
                      </p>
                      <p className="text-[11px] text-[var(--accent-secondary)] font-medium">
                        Score ≥80% to earn Mastered Crown status on each verified skill (missed Mastered skills drop to Proficient).
                      </p>
                    </div>

                    {unitTestUnlocked ? (
                      <button
                        type="button"
                        onClick={() => openUnitTest(activeUnit)}
                        className="px-5 py-2.5 rounded-lg bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-xs font-bold whitespace-nowrap cursor-pointer hover:opacity-90 transition-opacity shadow-sm shrink-0"
                      >
                        {utState ? 'Retake Unit Test' : 'Start Unit Test'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openPractice(activeUnit.id, unattemptedSkillsInUnit[0].id)}
                        className="px-4 py-2.5 rounded-lg bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-xs font-bold whitespace-nowrap cursor-pointer flex items-center gap-1.5 hover:opacity-90 shrink-0"
                        title="Attempt every skill in this unit first to unlock the comprehensive test"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock Test ({unattemptedSkillsInUnit.length} left)
                      </button>
                    )}
                  </div>

                  {!unitTestUnlocked && (
                    <div className="pt-2 border-t border-[var(--world-border)] text-[11px] text-[var(--world-text-muted)] space-y-1.5">
                      <div className="font-semibold text-[var(--accent-secondary)]">
                        Attempt these skills once to unlock the Unit Test:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {unattemptedSkillsInUnit.slice(0, 6).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => openPractice(activeUnit.id, s.id)}
                            className="px-2 py-0.5 rounded bg-[var(--world-surface-soft)] border border-[var(--accent-secondary)]/30 text-[var(--world-text)] hover:border-[var(--accent-secondary)] font-medium cursor-pointer"
                          >
                            {s.title}
                          </button>
                        ))}
                        {unattemptedSkillsInUnit.length > 6 && (
                          <span className="px-1.5 py-0.5 text-[var(--world-text-soft)]">
                            +{unattemptedSkillsInUnit.length - 6} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </main>

        {/* COLUMN 3 — RIGHT INTERACTIVE LEARNING PLAYER (~420px) */}
        {rightOpenDesktop && (
          <div className="hidden lg:flex flex-col min-h-0 overflow-hidden">
            <Khan13PlayerPanel
              course={course}
              state={state}
              mode={playerMode}
              activeUnit={playerUnit}
              activeSkill={activeSkill}
              activeCheckpoint={activeCheckpoint}
              skillStateOf={skillStateOf}
              gradeQuestion={gradeQuestion}
              currentIdx={currentIdx}
              setCurrentIdx={setCurrentIdx}
              answers={answers}
              setAnswer={(qId, val) => setAnswers((prev) => ({ ...prev, [qId]: val }))}
              checkedMap={checkedMap}
              hintStep={hintStep}
              onRevealHint={handleRevealHint}
              onCheckQuestion={handleCheckQuestion}
              onFinishRunner={handleFinishRunner}
              runnerResult={runnerResult}
              timerEnabled={timerEnabled}
              setTimerEnabled={setTimerEnabled}
              timerRunning={timerRunning}
              setTimerRunning={setTimerRunning}
              timeLeft={timeLeft}
              onCloseMobile={() => { /* Desktop player stays docked. */ }}
              onOpenLearn={openLearn}
              onOpenPractice={openPractice}
              onRetryRunner={() => resetRunner(playerUnit.unitTest.estimatedMinutes)}
              onOpenBlackNotebook={() => openUtilityPanel('black_notebook')}
              onToggleMistakeResolved={handleToggleMistakeResolved}
              totalPoints={totalPoints}
              masteryCounts={masteryCounts}
            />
          </div>
        )}
      </div>

      {/* Mobile / Tablet Slide-Over Player */}
      {rightOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col bg-[var(--world-surface)]">
          <Khan13PlayerPanel
            course={course}
            state={state}
            mode={playerMode}
            activeUnit={playerUnit}
            activeSkill={activeSkill}
            activeCheckpoint={activeCheckpoint}
            skillStateOf={skillStateOf}
            gradeQuestion={gradeQuestion}
            currentIdx={currentIdx}
            setCurrentIdx={setCurrentIdx}
            answers={answers}
            setAnswer={(qId, val) => setAnswers((prev) => ({ ...prev, [qId]: val }))}
            checkedMap={checkedMap}
            hintStep={hintStep}
            onRevealHint={handleRevealHint}
            onCheckQuestion={handleCheckQuestion}
            onFinishRunner={handleFinishRunner}
            runnerResult={runnerResult}
            timerEnabled={timerEnabled}
            setTimerEnabled={setTimerEnabled}
            timerRunning={timerRunning}
            setTimerRunning={setTimerRunning}
            timeLeft={timeLeft}
            onCloseMobile={() => setRightOpenMobile(false)}
            onOpenLearn={openLearn}
            onOpenPractice={openPractice}
            onRetryRunner={() => resetRunner(playerUnit.unitTest.estimatedMinutes)}
            onOpenBlackNotebook={() => openUtilityPanel('black_notebook')}
            onToggleMistakeResolved={handleToggleMistakeResolved}
            totalPoints={totalPoints}
            masteryCounts={masteryCounts}
          />
        </div>
      )}
    </div>
  );
};
