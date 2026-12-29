import { NavSectionKey, NavigationIntent } from '../context/FoundationContext';
import { MatrixCategoryItem } from '../types/foundation';

export interface MatrixCategoryRoute {
  categoryId: string;
  targetSection: NavSectionKey;
  intent?: NavigationIntent;
  workspaceLabel: string;
  workspaceSummary: string;
}

/**
 * STAGE 5.4 — CANONICAL WORKSPACE ROUTING FOR ALL 19 ESTABLISHED CORE MATRIX ITEMS
 * Preserves all 19 established identities (m01..m19) and links directly to each
 * item's existing workspace without duplicating modules.
 */
export const CORE_19_MATRIX_ROUTES: Record<string, MatrixCategoryRoute> = {
  m01: {
    categoryId: 'm01',
    targetSection: 'learning_hours',
    workspaceLabel: 'My 12 Learning Hours Analytics',
    workspaceSummary:
      'Detailed study-time analytics, 7-day heatmap, subject breakdown, monthly trends, and session history.',
  },
  m02: {
    categoryId: 'm02',
    targetSection: 'learning_intelligence',
    intent: {
      prepDomain: 'Mathematics',
      prepGroupKey: 'Math-Core-Mastery',
      prepTitle: 'Mathematics Mastery Practice',
      openCourse: true,
    },
    workspaceLabel: 'Mathematics Mastery Workspace',
    workspaceSummary:
      'Open Mathematics prep modules, scored drills, concept mastery logs, and error review.',
  },
  m03: {
    categoryId: 'm03',
    targetSection: 'learning_intelligence',
    intent: {
      prepDomain: 'English',
      prepGroupKey: 'English-Reading-Literature',
      prepTitle: 'English Language & Literature Study',
    },
    workspaceLabel: 'English & Literature Workspace',
    workspaceSummary:
      'Open English reading comprehension, grammar, vocabulary, and analytical writing intelligence.',
  },
  m04: {
    categoryId: 'm04',
    targetSection: 'learning_intelligence',
    intent: {
      prepDomain: 'SAT',
      prepGroupKey: 'SAT-Full-Practice',
      prepTitle: 'SAT Practice & Timed Drill',
      openCourse: true,
    },
    workspaceLabel: 'SAT Practice & Drills',
    workspaceSummary:
      'Open SAT score trends, timed drill assessments, and official admissions testing alignment.',
  },
  m05: {
    categoryId: 'm05',
    targetSection: 'learning_intelligence',
    intent: {
      prepDomain: 'IELTS',
      prepGroupKey: 'IELTS-DET-Proficiency',
      prepTitle: 'IELTS & Duolingo English Test Prep',
      openCourse: true,
    },
    workspaceLabel: 'IELTS & DET Test Prep',
    workspaceSummary:
      'Open IELTS and Duolingo English Test prep modules, band score logs, and weakness diagnostics.',
  },
  m06: {
    categoryId: 'm06',
    targetSection: 'essay_studio',
    workspaceLabel: 'Essay Studio',
    workspaceSummary:
      'Open Essay Studio drafts, timestamped revision snapshots, and timed writing sessions.',
  },
  m07: {
    categoryId: 'm07',
    targetSection: 'extracurricular_radar',
    intent: { radarTab: 'extracurriculars' },
    workspaceLabel: 'Projects & Milestones',
    workspaceSummary:
      'Track technical builds, prototypes, competition deliverables, and verifiable milestones.',
  },
  m08: {
    categoryId: 'm08',
    targetSection: 'business_academy',
    intent: {
      businessPathwayId: 'foundations',
      businessTab: 'lessons',
    },
    workspaceLabel: 'Business Academy & Internships',
    workspaceSummary:
      'Open the dedicated Business Academy: Foundations, Entrepreneurship, Tech & Digital Business, Finance & Strategy, Verified Opportunities, and Reading Library.',
  },
  m09: {
    categoryId: 'm09',
    targetSection: 'university_explorer',
    intent: { universityTab: 'level1' },
    workspaceLabel: 'University Admissions Explorer',
    workspaceSummary:
      'Explore country admission systems, verified university directories, and CDS C7 profiles.',
  },
  m10: {
    categoryId: 'm10',
    targetSection: 'extracurricular_radar',
    intent: { radarTab: 'radar' },
    workspaceLabel: 'Scholarship & Opportunity Radar',
    workspaceSummary:
      'Manage scholarship requirements, financial aid eligibility rules, and application deadlines.',
  },
  m11: {
    categoryId: 'm11',
    targetSection: 'recommendation_notes',
    intent: { recommendationTab: 'overview' },
    workspaceLabel: 'Recommendation & Comparison Notes',
    workspaceSummary:
      'Central record aggregating university comparisons, weak points, evidence, next actions, and Upload & Learn.',
  },
  m12: {
    categoryId: 'm12',
    targetSection: 'journals_library',
    intent: { journalSection: 'ebook_library' },
    workspaceLabel: 'Personal E-Book Library',
    workspaceSummary:
      'Open your 5-shelf E-Book Library (China, Germany, Canada, USA, Global) and curriculum notes.',
  },
  m13: {
    categoryId: 'm13',
    targetSection: 'focus_matrix',
    intent: { focusAnchor: 'timer', focusCategoryId: 'm13' },
    workspaceLabel: 'Focus World Timer',
    workspaceSummary:
      'Launch a preset or custom-duration deep focus timer linked directly to your study analytics.',
  },
  m14: {
    categoryId: 'm14',
    targetSection: 'extracurricular_radar',
    intent: { radarTab: 'extracurriculars' },
    workspaceLabel: 'Extracurriculars & Leadership',
    workspaceSummary:
      'Track weekly leadership commitments, schedule plausibility checks, and documented impact.',
  },
  m15: {
    categoryId: 'm15',
    targetSection: 'exploration_hub',
    intent: { observatoryMode: 'Earth Hub Observatory' },
    workspaceLabel: 'Earth Hub Observatory',
    workspaceSummary:
      'Enter Earth Hub Observatory for planetary systems, orbital atmospheric telemetry, and field logs.',
  },
  m16: {
    categoryId: 'm16',
    targetSection: 'exploration_hub',
    intent: { observatoryMode: 'Deep Space Finder' },
    workspaceLabel: 'Deep Space Finder',
    workspaceSummary:
      'Enter Deep Space Finder to study nebulae, star clusters, exoplanets, and astrophysics records.',
  },
  m17: {
    categoryId: 'm17',
    targetSection: 'journals_library',
    intent: { journalSection: 'laboratory' },
    workspaceLabel: 'Laboratory Research Journal',
    workspaceSummary:
      'Document research questions, testable hypotheses, experimental procedures, and findings.',
  },
  m18: {
    categoryId: 'm18',
    targetSection: 'completed_quests',
    workspaceLabel: 'Completed Quests & Verified Challenges',
    workspaceSummary:
      'Inspect demonstrated skills radar, scored assessments, verified vs. unverified challenges, supporting evidence, and open Learning Academy.',
  },
  m19: {
    categoryId: 'm19',
    targetSection: 'personal_streaks_xp',
    workspaceLabel: 'Personal Section — Streaks & XP Edit',
    workspaceSummary:
      'Write and save personal reflections, track daily/7-day/weekly consistency and weeks completed, and edit or audit XP history.',
  },
};

export function getMatrixCategoryRoute(category: Pick<MatrixCategoryItem, 'id' | 'label'>): MatrixCategoryRoute {
  const mapped = CORE_19_MATRIX_ROUTES[category.id];
  if (mapped) return mapped;

  return {
    categoryId: category.id,
    targetSection: 'focus_matrix',
    intent: { focusAnchor: 'timer', focusCategoryId: category.id },
    workspaceLabel: `Focus Workspace (${category.label})`,
    workspaceSummary: `Start a tracked focus session or log completed study records for "${category.label}".`,
  };
}
