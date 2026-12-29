import React from 'react';
import {
  Activity,
  Award,
  BookMarked,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  Feather,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Grid2x2,
  Home,
  Languages,
  Library,
  NotebookPen,
  Radar,
  ShieldCheck,
  Sigma,
  Telescope,
  Timer,
  UserCircle2,
} from 'lucide-react';
import { NavSectionKey, NavigationIntent } from '../context/FoundationContext';
import { ScholarAvatarId } from '../types/foundation';
import { WorldEnvironment } from '../components/DesignSystem';

export type NavPillarId = 'home' | 'explore' | 'scholar' | 'journals' | 'focus' | 'profile';

export interface DropdownDestinationItem {
  id: string;
  label: string;
  description: string;
  section: NavSectionKey;
  intent?: NavigationIntent;
  icon: React.ComponentType<{ className?: string }>;
}

export interface DropdownGroup {
  heading: string;
  items: DropdownDestinationItem[];
}

export interface MainNavPillar {
  id: Exclude<NavPillarId, 'profile'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Direct destination if this pillar has no dropdown */
  directSection?: NavSectionKey;
  /** Structured dropdown menu groups */
  groups?: DropdownGroup[];
  /** Sections highlighted under this pillar */
  activeSections: NavSectionKey[];
}

/**
 * SINGLE SOURCE OF TRUTH FOR STAGE 2 NAVIGATION
 * Preserves Cosmos Legacy / UNIVERSE and My Global Scholar Journey equally,
 * keeps all 6 Journal identities distinct, and guarantees zero dead links.
 */
export const MAIN_NAV_PILLARS: MainNavPillar[] = [
  {
    id: 'home',
    label: 'Home Hub',
    icon: Home,
    directSection: 'overview',
    activeSections: ['overview'],
  },
  {
    id: 'explore',
    label: 'Explore Universe',
    icon: Compass,
    activeSections: ['exploration_hub'],
    groups: [
      {
        heading: 'Observatory & Space Discovery',
        items: [
          {
            id: 'explore-earth',
            label: 'Earth Hub Observatory',
            description: 'Low-Earth orbital atmospheric & planetary telemetry',
            section: 'exploration_hub',
            intent: { observatoryMode: 'Earth Hub Observatory' },
            icon: Compass,
          },
          {
            id: 'explore-space',
            label: 'Deep Space Finder',
            description: 'Extragalactic starfields, nebulae & deep-sky targets',
            section: 'exploration_hub',
            intent: { observatoryMode: 'Deep Space Finder' },
            icon: Telescope,
          },
        ],
      },
      {
        heading: 'Scientific Field Archives',
        items: [
          {
            id: 'explore-journal',
            label: 'Exploration Journal',
            description: 'Recorded celestial targets, coordinates & field notes',
            section: 'journals_library',
            intent: { journalSection: 'exploration' },
            icon: BookOpen,
          },
          {
            id: 'explore-lab',
            label: 'Laboratory Research Journal',
            description: 'Research questions, hypotheses, procedures & findings',
            section: 'journals_library',
            intent: { journalSection: 'laboratory' },
            icon: FlaskConical,
          },
        ],
      },
    ],
  },
  {
    id: 'scholar',
    label: 'Scholar / College',
    icon: GraduationCap,
    activeSections: [
      'essay_studio',
      'university_explorer',
      'recommendation_notes',
      'extracurricular_radar',
      'learning_intelligence',
      'cs_entrance_exam',
      'det_prep',
      'hsk_prep',
      'german_prep',
      'math_mastery_13',
      'sat_mastery_13',
      'act_science_13',
      'business_academy',
    ],
    groups: [
      {
        heading: 'Admissions & Writing Studio',
        items: [
          {
            id: 'scholar-essays',
            label: 'Essay Studio',
            description: 'Auto-saved drafts, revision snapshots & timed prompts',
            section: 'essay_studio',
            icon: Feather,
          },
          {
            id: 'scholar-universities',
            label: 'University Explorer',
            description: 'Country systems, official CDS C7 profiles & research notes',
            section: 'university_explorer',
            intent: { universityTab: 'level1' },
            icon: GraduationCap,
          },
          {
            id: 'scholar-readiness',
            label: 'Personal Readiness (Level 3)',
            description: 'Evidence-based requirement gaps & university matching',
            section: 'university_explorer',
            intent: { universityTab: 'level3' },
            icon: ShieldCheck,
          },
          {
            id: 'scholar-recommendations',
            label: 'Recommendation & Comparison Notes',
            description: 'Central record, weak points, next actions & Upload & Learn',
            section: 'recommendation_notes',
            icon: NotebookPen,
          },
        ],
      },
      {
        heading: 'Scholarships, Academy & Activities',
        items: [
          {
            id: 'scholar-scholarships',
            label: 'Scholarships & Opportunity Radar',
            description: 'Track scholarships, eligibility rules & deadlines',
            section: 'extracurricular_radar',
            intent: { radarTab: 'radar' },
            icon: Radar,
          },
          {
            id: 'scholar-activities',
            label: 'Extracurriculars & Projects',
            description: 'Commitments, milestones & schedule plausibility checks',
            section: 'extracurricular_radar',
            intent: { radarTab: 'extracurriculars' },
            icon: Award,
          },
          {
            id: 'scholar-academy',
            label: 'Learning Academy & Test Prep',
            description: 'SAT, IELTS, DET, Math & English scored intelligence',
            section: 'learning_intelligence',
            icon: Activity,
          },
          {
            id: 'scholar-cs-entrance',
            label: 'CS Entrance Exam & Proof Drills',
            description: 'TMUA, Oxford MAT archive, Japan EJU Course 2 & China CSCA with Black Book & Wildcards',
            section: 'cs_entrance_exam',
            intent: { entranceExamTab: 'matcher' },
            icon: Sigma,
          },
          {
            id: 'scholar-business',
            label: 'Business Academy & Internships',
            description: '6 business pathways, interactive quizzes, scam-safe internships & AI lessons',
            section: 'business_academy',
            intent: { businessPathwayId: 'foundations', businessTab: 'lessons' },
            icon: Briefcase,
          },
        ],
      },
      {
        heading: 'Language & University Exams',
        items: [
          {
            id: 'scholar-det-prep',
            label: 'IELTS Academic & DET Mastery',
            description: 'A2–C2 two-column dashboard, visual writing lab, audio & timed simulation',
            section: 'det_prep',
            icon: Languages,
          },
          {
            id: 'scholar-hsk-prep',
            label: 'Chinese Language & HSK Exams',
            description: 'Pinyin–HSK 5 dashboard, Hanzi counters, visual writing & HSK simulation',
            section: 'hsk_prep',
            icon: Languages,
          },
          {
            id: 'scholar-german-prep',
            label: 'German TestDaF / DSH (B2–C1)',
            description: 'A1–C1 dashboard, Grafikbeschreibung charts, cases & C-Test simulation',
            section: 'german_prep',
            icon: Languages,
          },
        ],
      },
      {
        heading: '13-Unit Mastery Engine (Khan-Style)',
        items: [
          {
            id: 'scholar-math-mastery-13',
            label: 'Mathematics Mastery (13 Units)',
            description: '117 skills, 34 quizzes, 13 timed tests, Desmos-style grapher & 11,700 pts',
            section: 'math_mastery_13',
            icon: Sigma,
          },
          {
            id: 'scholar-sat-mastery-13',
            label: 'Digital SAT Adaptive Mastery (13 Units)',
            description: 'R&W + Math traps across 4 domains, 117 skills, timed unit tests & AI tutor',
            section: 'sat_mastery_13',
            icon: BookOpen,
          },
          {
            id: 'scholar-act-science-13',
            label: 'ACT Science Data & Reasoning (13 Units)',
            description: 'Tables, charts, controls, conflicting viewpoints, 117 skills & paced tests',
            section: 'act_science_13',
            icon: FlaskConical,
          },
        ],
      },
    ],
  },
  {
    id: 'journals',
    label: 'Journals & E-Book',
    icon: BookOpen,
    activeSections: ['journals_library'],
    groups: [
      {
        heading: 'Distinct Research & Personal Journals',
        items: [
          {
            id: 'jrn-exploration',
            label: '1. Exploration Journal',
            description: 'Earth Hub Observatory & Deep Space observations',
            section: 'journals_library',
            intent: { journalSection: 'exploration' },
            icon: Compass,
          },
          {
            id: 'jrn-lab',
            label: '2. Laboratory Research',
            description: 'Hypotheses, experiment methods & empirical findings',
            section: 'journals_library',
            intent: { journalSection: 'laboratory' },
            icon: FlaskConical,
          },
          {
            id: 'jrn-personal',
            label: '3. Student Personal Journal',
            description: 'Daily activities, honest reflections, goals & takeaways',
            section: 'journals_library',
            intent: { journalSection: 'student_personal' },
            icon: NotebookPen,
          },
          {
            id: 'jrn-completions',
            label: '4. Completion Records',
            description: 'Verified & assessed work with supporting evidence',
            section: 'journals_library',
            intent: { journalSection: 'completion_records' },
            icon: CheckCircle2,
          },
        ],
      },
      {
        heading: 'Library Shelves & Custom Workspace',
        items: [
          {
            id: 'jrn-ebooks',
            label: '5. Personal E-Book Library',
            description: '5 independent shelves: China · Germany · Canada · USA · Global',
            section: 'journals_library',
            intent: { journalSection: 'ebook_library' },
            icon: Library,
          },
          {
            id: 'jrn-custom',
            label: '6. My Custom Workspace',
            description: 'Personal research collections & custom study notebooks',
            section: 'journals_library',
            intent: { journalSection: 'custom_workspace' },
            icon: FolderKanban,
          },
        ],
      },
    ],
  },
  {
    id: 'focus',
    label: 'Focus & Analytics',
    icon: Timer,
    activeSections: [
      'learning_hours',
      'focus_matrix',
      'calendar',
      'personal_streaks_xp',
      'completed_quests',
      'xp_audit',
      'data_vault',
    ],
    groups: [
      {
        heading: 'Focus Workspace & Planner',
        items: [
          {
            id: 'focus-learning-hours',
            label: 'My 12 Learning Hours',
            description: 'Real study-time analytics, 7-day heatmap, trends & session editor',
            section: 'learning_hours',
            icon: Clock,
          },
          {
            id: 'focus-timer',
            label: 'Focus World & Timer',
            description: 'Preset & custom-duration session timer, tasks & mini calendar',
            section: 'focus_matrix',
            intent: { focusAnchor: 'timer' },
            icon: Timer,
          },
          {
            id: 'focus-matrix',
            label: '19-Item Core Activity Matrix',
            description: 'Planned vs. completed breakdown across all 19 pillars',
            section: 'focus_matrix',
            intent: { focusAnchor: 'matrix' },
            icon: Grid2x2,
          },
          {
            id: 'focus-calendar',
            label: 'Planner & Application Timeline',
            description: 'Timeline, daily, weekly & monthly schedule with reminders & task editor',
            section: 'calendar',
            icon: Calendar,
          },
        ],
      },
      {
        heading: 'Dedicated Progress, Streaks & Records',
        items: [
          {
            id: 'focus-personal-streaks-xp',
            label: 'Personal Section — Streaks & XP Edit',
            description: 'Personal reflections, daily/weekly consistency, weeks completed & XP edit',
            section: 'personal_streaks_xp',
            icon: NotebookPen,
          },
          {
            id: 'focus-completed-quests',
            label: 'Completed Quests & Verified Challenges',
            description: 'Demonstrated skills radar, scored assessments, verified vs. unverified & evidence',
            section: 'completed_quests',
            icon: CheckCircle2,
          },
          {
            id: 'focus-xp-audit',
            label: 'XP & Levels Audit',
            description: 'Level rules, subject XP breakdown, streaks, history & reversals',
            section: 'xp_audit',
            icon: Award,
          },
          {
            id: 'focus-vault',
            label: 'Data Vault & Verification',
            description: 'IndexedDB store counts, JSON backup & sandbox tests',
            section: 'data_vault',
            icon: Database,
          },
        ],
      },
    ],
  },
];

export const SECTION_META: Record<
  NavSectionKey,
  {
    pillar: string;
    pillarId: NavPillarId;
    title: string;
    shortLabel: string;
    environment: WorldEnvironment;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  overview: {
    pillar: 'Home Hub',
    pillarId: 'home',
    title: 'Home Hub & Connected Analytics',
    shortLabel: 'Home Hub',
    environment: 'home',
    icon: Home,
  },
  learning_hours: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'My 12 Learning Hours — Study-Time Analytics',
    shortLabel: '12 Learning Hours',
    environment: 'laboratory',
    icon: Clock,
  },
  exploration_hub: {
    pillar: 'Explore Universe',
    pillarId: 'explore',
    title: 'Earth Hub Observatory & Deep Space Finder',
    shortLabel: 'Observatory',
    environment: 'exploration',
    icon: Compass,
  },
  focus_matrix: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'Focus World & 19-Item Core Activity Matrix',
    shortLabel: 'Focus World',
    environment: 'laboratory',
    icon: Timer,
  },
  calendar: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'Planner & Application Timeline',
    shortLabel: 'Planner',
    environment: 'laboratory',
    icon: Calendar,
  },
  essay_studio: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Essay Studio & Writing History',
    shortLabel: 'Essay Studio',
    environment: 'essay',
    icon: Feather,
  },
  learning_intelligence: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Learning Academy, Test Prep & Analytics',
    shortLabel: 'Learning Academy',
    environment: 'scholar',
    icon: Activity,
  },
  cs_entrance_exam: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'CS Entrance Exam & Proof Drills (TMUA / MAT / EJU / CSCA)',
    shortLabel: 'CS Entrance Exams',
    environment: 'scholar',
    icon: Sigma,
  },
  det_prep: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'IELTS Academic & DET Mastery',
    shortLabel: 'IELTS & DET',
    environment: 'scholar',
    icon: Languages,
  },
  hsk_prep: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Chinese Language & HSK Entrance Exams',
    shortLabel: 'HSK Chinese',
    environment: 'scholar',
    icon: Languages,
  },
  german_prep: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'German Language & TestDaF / DSH',
    shortLabel: 'TestDaF / DSH',
    environment: 'scholar',
    icon: Languages,
  },
  math_mastery_13: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Mathematics Mastery — Functions, Rates & Proof Foundations',
    shortLabel: 'Math Mastery (13u)',
    environment: 'scholar',
    icon: Sigma,
  },
  sat_mastery_13: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Digital SAT Adaptive Mastery — Reading, Writing & Math Traps',
    shortLabel: 'SAT Mastery (13u)',
    environment: 'scholar',
    icon: BookOpen,
  },
  act_science_13: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'ACT Science Data Interpretation & Rapid Reasoning',
    shortLabel: 'ACT Science (13u)',
    environment: 'scholar',
    icon: FlaskConical,
  },
  business_academy: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Business Academy, Entrepreneurship & Verified Internships',
    shortLabel: 'Business Academy',
    environment: 'scholar',
    icon: Briefcase,
  },
  university_explorer: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'University Admissions Explorer (Levels 1–3)',
    shortLabel: 'Universities',
    environment: 'scholar',
    icon: GraduationCap,
  },
  recommendation_notes: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Recommendation & Comparison Notes — Central Record',
    shortLabel: 'Comparisons & Notes',
    environment: 'scholar',
    icon: NotebookPen,
  },
  extracurricular_radar: {
    pillar: 'Scholar / College',
    pillarId: 'scholar',
    title: 'Extracurriculars, Projects & Opportunity Radar',
    shortLabel: 'Activities & Radar',
    environment: 'scholar',
    icon: Radar,
  },
  journals_library: {
    pillar: 'Journals & E-Book',
    pillarId: 'journals',
    title: 'Six Journals & 5-Shelf E-Book Library',
    shortLabel: 'Journals & E-Book',
    environment: 'journals',
    icon: BookMarked,
  },
  personal_streaks_xp: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'Personal Section — Streaks and XP Edit',
    shortLabel: 'Streaks & XP Edit',
    environment: 'journals',
    icon: NotebookPen,
  },
  completed_quests: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'Completed Quests and Verified Challenges',
    shortLabel: 'Completed Quests',
    environment: 'scholar',
    icon: CheckCircle2,
  },
  profile: {
    pillar: 'Profile / Avatar',
    pillarId: 'profile',
    title: 'Student Profile, Avatar & Academic Record',
    shortLabel: 'Profile & Avatar',
    environment: 'home',
    icon: UserCircle2,
  },
  xp_audit: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'XP & Levels Audit — Transparent Evidence Ledger',
    shortLabel: 'XP & Levels Audit',
    environment: 'laboratory',
    icon: Award,
  },
  data_vault: {
    pillar: 'Focus & Analytics',
    pillarId: 'focus',
    title: 'Data Vault, JSON Backup & Verification Suite',
    shortLabel: 'Data Vault',
    environment: 'laboratory',
    icon: Database,
  },
};

export interface ScholarAvatarOption {
  id: ScholarAvatarId;
  name: string;
  role: string;
  accentVar: string;
}

export const SCHOLAR_AVATARS: ScholarAvatarOption[] = [
  {
    id: 'astronomer',
    name: 'Celestial Astronomer',
    role: 'Observatory & Orbital Discovery',
    accentVar: 'var(--accent-sky)',
  },
  {
    id: 'botanist',
    name: 'Conservatory Botanist',
    role: 'Field Journals & Natural Science',
    accentVar: 'var(--accent-sage)',
  },
  {
    id: 'scribe',
    name: 'Atelier Scribe',
    role: 'Essays, Rhetoric & Storytelling',
    accentVar: 'var(--accent-primary)',
  },
  {
    id: 'architect',
    name: 'Systems Architect',
    role: 'Computer Science & Mathematics',
    accentVar: 'var(--accent-secondary)',
  },
  {
    id: 'navigator',
    name: 'Global Navigator',
    role: 'International Scholar & Admissions',
    accentVar: 'var(--accent-earth)',
  },
  {
    id: 'alchemist',
    name: 'Laboratory Researcher',
    role: 'Experiments & Empirical Inquiry',
    accentVar: 'var(--accent-lavender)',
  },
];
