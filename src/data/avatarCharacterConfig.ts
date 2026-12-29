import astraIdleImg from '../assets/images/astra_anime_idle_1798368249790.jpg';
import astraWavingImg from '../assets/images/astra_anime_waving_1798368252869.jpg';
import astraSpeakingImg from '../assets/images/astra_anime_speaking_1798368254960.jpg';
import astraThinkingImg from '../assets/images/astra_anime_thinking_1798368254779.jpg';
import astraListeningImg from '../assets/images/astra_anime_listening_1798368254190.jpg';
import astraHappyImg from '../assets/images/astra_anime_happy_1798368254535.jpg';
import {
  ActiveMentorContext,
  ActiveUniversityContext,
  NavSectionKey,
  NavigationIntent,
} from '../context/FoundationContext';
import {
  ActivityRecord,
  EssayEntry,
  ExtracurricularRecord,
  JournalEntry,
  MatrixCategoryItem,
  OpportunityRecord,
  StudentAcademicProfile,
  UniversityProfile,
  UniversityResearchNote,
} from '../types/foundation';
import {
  computeMatrixBreakdown,
  detectExtracurricularIssues,
  evaluateUniversityPersonalAssessment,
  EvidenceProgressSummary,
  LearningIntelligenceReport,
} from '../engine/evidenceEngine';

type ExtracurricularWarning = ReturnType<typeof detectExtracurricularIssues>[number];

export type AvatarExpression =
  | 'idle'
  | 'waving'
  | 'thinking'
  | 'listening'
  | 'speaking'
  | 'happy'
  | 'encouraging'
  | 'celebrating';

export const AVATAR_EXPRESSION_LABELS: Record<AvatarExpression, string> = {
  idle: 'Ready to guide',
  waving: 'Greeting you',
  thinking: 'Analyzing records',
  listening: 'Listening carefully',
  speaking: 'Presenting guidance',
  happy: 'Glad to help',
  encouraging: 'Supporting your study',
  celebrating: 'Celebrating real progress',
};

/**
 * REPLACEABLE CHARACTER ASSET MANIFEST (STAGE 3 — PART 6)
 * Preserves the established anime-inspired 3D scholar presenter concept.
 * To swap in original user-supplied character images or animation sheets later,
 * replace the imports above — every component reads from this single manifest.
 */
export const AVATAR_CHARACTER_IDENTITY = {
  name: 'Astra',
  fullTitle: 'Cosmos Legacy & Global Scholar Presenter',
  shortRole: 'Interactive AI Mentor & Guide',
  isTemporaryReplaceableAsset: false,
  assetManifestLocation: 'src/data/avatarCharacterConfig.ts',
  assetNotice:
    'Cohesive high-resolution anime-style character portrait set for Astra across idle, waving, thinking, listening, speaking, and joyful expressions.',
  assets: {
    idle: astraIdleImg,
    waving: astraWavingImg,
    speaking: astraSpeakingImg,
    thinking: astraThinkingImg,
    listening: astraListeningImg,
    happy: astraHappyImg,
    encouraging: astraHappyImg,
    celebrating: astraHappyImg,
  } as Record<AvatarExpression, string>,
};

export interface AvatarGuideAction {
  label: string;
  section: NavSectionKey;
  intent?: NavigationIntent;
}

export interface AvatarContextualTip {
  id: string;
  label: string;
  expression: AvatarExpression;
  responseText: string;
  bullets: string[];
  action?: AvatarGuideAction;
}

export interface AvatarPageGuidance {
  section: NavSectionKey;
  pageRole: string;
  defaultExpression: AvatarExpression;
  greeting: string;
  summaryLine: string;
  tips: AvatarContextualTip[];
}

export interface AvatarGuidanceContextInput {
  activities: ActivityRecord[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universities: UniversityProfile[];
  universityNotes: UniversityResearchNote[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  studentProfile: StudentAcademicProfile;
  matrixCategories: MatrixCategoryItem[];
  progress: EvidenceProgressSummary;
  learningIntelligence: LearningIntelligenceReport;
  extracurricularWarnings: ExtracurricularWarning[];
  activeUniversityContext?: ActiveUniversityContext | null;
  activeMentorContext?: ActiveMentorContext | null;
}

function buildAlternativeTeachingBullets(mentorCtx: ActiveMentorContext): string[] {
  const concept = mentorCtx.missedConceptTag || mentorCtx.businessPathwayTitle || mentorCtx.learningDomain || 'this concept';
  return [
    `1. Intuitive Mental Model: Step back from memorized formulas for "${concept}" and sketch what the question is physically, financially, or logically asking before touching the choices.`,
    `2. Step-by-Step Decomposition: Break "${mentorCtx.missedQuestionPrompt?.slice(0, 88) ?? concept}..." into two smaller sub-questions — verify what is GIVEN vs. what is ASKED.`,
    `3. Common Trap Audit: Most mistakes here come from rushing a sign, scope word, or unit shift. Re-read the standard rule slowly: ${mentorCtx.missedStandardExplanation ?? 'check the core definition first.'}`,
    `4. Check-Yourself Rule: Before selecting an answer on your retake, explain in one plain sentence why the other three choices fail.`,
  ];
}

interface DomainCoachProfile {
  roleLabel: string;
  focusArea: string;
  whyItMatters: string;
  nextStep: string;
  defaultGroupHint: string;
}

function getDomainCoachProfile(domain: string): DomainCoachProfile {
  switch (domain) {
    case 'SAT':
      return {
        roleLabel: 'SAT Preparation Coach',
        focusArea: 'Digital SAT Reading & Writing and Math adaptive modules',
        whyItMatters:
          'US test-required and test-optional selective universities evaluate SAT Math and EBRW subscores alongside course rigor — consistent timed accuracy beats cramming.',
        nextStep:
          'Run the SAT step-by-step practice drill, review every missed question with an alternative method, and compare attempts using the same group key (e.g., SAT-Math-Full).',
        defaultGroupHint: 'SAT-Math-Full or SAT-RW-Module',
      };
    case 'ACT':
      return {
        roleLabel: 'ACT Preparation Coach',
        focusArea: 'ACT English, Math, Reading, and Science pacing',
        whyItMatters:
          'ACT rewards fast, accurate data interpretation and grammar precision under tighter per-question timing than the SAT.',
        nextStep:
          'Practice timed section sets and log exact skipped vs. incorrect counts to spot pacing bottlenecks.',
        defaultGroupHint: 'ACT-Math-Timed or ACT-English-Timed',
      };
    case 'IELTS':
      return {
        roleLabel: 'IELTS Preparation Coach',
        focusArea: 'IELTS Academic Reading, Listening, Writing Task 1/2, and Speaking band criteria',
        whyItMatters:
          'International universities in Canada, UK, Europe, and Asia publish strict overall and per-band IELTS minimums for non-native English applicants.',
        nextStep:
          'Drill academic reading evidence matching and writing cohesion, and track band-level accuracy separately per skill.',
        defaultGroupHint: 'IELTS-Academic-Reading or IELTS-Writing-Task2',
      };
    case 'TOEFL':
      return {
        roleLabel: 'TOEFL iBT Coach',
        focusArea: 'TOEFL iBT Reading, Listening, Integrated Writing, and Speaking',
        whyItMatters:
          'Many US and international STEM programs publish both total TOEFL iBT thresholds and minimum section subscores.',
        nextStep:
          'Complete a timed academic comprehension drill and audit inference or main-idea mistakes before retaking.',
        defaultGroupHint: 'TOEFL-Reading-Full',
      };
    case 'DET':
      return {
        roleLabel: 'Duolingo English Test Coach',
        focusArea: 'DET adaptive Literacy, Comprehension, Conversation, and Production subscores',
        whyItMatters:
          'Many US and Canadian institutions accept DET as an accessible English proficiency option, often requiring both an overall score and minimum Production subscore.',
        nextStep:
          'Practice concise timed writing and read-and-complete precision, then log each comparable practice test cleanly.',
        defaultGroupHint: 'DET-Adaptive-Practice',
      };
    case 'German':
      return {
        roleLabel: 'German Language & TestDaF Coach',
        focusArea: 'German C1 academic comprehension (TestDaF / DSH / Goethe C1)',
        whyItMatters:
          'German public universities teaching in German require verified C1 proficiency (such as TestDaF TDN 4×4 or DSH-2) for direct admission.',
        nextStep:
          'Practice German academic reading/grammar structures and track weak grammar concepts cleanly.',
        defaultGroupHint: 'German-TestDaF-Reading',
      };
    case 'HSK':
      return {
        roleLabel: 'HSK Mandarin Coach',
        focusArea: 'HSK vocabulary, grammar patterns, and reading comprehension',
        whyItMatters:
          'Chinese-taught degree tracks and CSC scholarships commonly require verified HSK Level 4 or Level 5 proficiency.',
        nextStep:
          'Practice character recognition and sentence-structure drills and log weak patterns for spaced review.',
        defaultGroupHint: 'HSK-Level4-Reading',
      };
    case 'Mathematics':
      return {
        roleLabel: 'Mathematics Mastery Coach',
        focusArea: 'Calculus, linear algebra, proof logic, and quantitative problem solving',
        whyItMatters:
          'Strong mathematics mastery is the #1 academic prerequisite for Computer Science, Engineering, Quantitative Finance, and selective STEM admissions worldwide.',
        nextStep:
          'Work through the Mathematics Mastery guided lesson, verify algebraic derivations step-by-step, and log missed theorems for targeted revision.',
        defaultGroupHint: 'CS-Math-Prerequisites',
      };
    case 'English':
    case 'Grammar':
    case 'Reading Comprehension':
    case 'Vocabulary':
    case 'Writing':
      return {
        roleLabel: `${domain} Mastery Coach`,
        focusArea: 'Analytical reading, precise grammar, rhetorical structure, and clear academic prose',
        whyItMatters:
          'Strong English comprehension and writing elevate both standardized reading scores and the clarity of your university essays and research papers.',
        nextStep:
          'Complete a targeted reading or syntax drill and connect revised writing patterns directly to Essay Studio.',
        defaultGroupHint: `${domain.replace(/\s+/g, '-')}-Practice`,
      };
    case 'Computer Science':
    case 'Science':
      return {
        roleLabel: `${domain} Mastery Coach`,
        focusArea: 'Core algorithms, quantitative modeling, and experimental reasoning',
        whyItMatters:
          'Demonstrated mastery in your intended STEM major strengthens both coursework grades and authentic technical portfolio projects.',
        nextStep:
          'Practice structured concept checks and link hands-on experiments to your Laboratory Research Journal.',
        defaultGroupHint: `${domain.replace(/\s+/g, '-')}-Core`,
      };
    default:
      return {
        roleLabel: `${domain} Practice Coach`,
        focusArea: `${domain} structured drills, accuracy diagnostics, and concept revision`,
        whyItMatters:
          'Measuring real accuracy and isolating weak concepts turns passive reading into measurable mastery.',
        nextStep:
          'Complete a scored practice check and revisit flagged concepts before moving to the next unit.',
        defaultGroupHint: `${domain.replace(/\s+/g, '-')}-Practice`,
      };
  }
}

interface BusinessPathwayCoachSpec {
  whyItMatters: string;
  nextAction: string;
  tab: 'lessons' | 'flashcards' | 'quizzes' | 'final_test' | 'notes_upload';
}

const BUSINESS_PATHWAY_COACH: Record<string, BusinessPathwayCoachSpec> = {
  foundations: {
    whyItMatters:
      'Understanding value creation, revenue vs. profit, unit economics, and supply & demand prevents confusing vanity sales with a healthy business.',
    nextAction:
      'Finish the Business Foundations interactive exercises, then complete Quiz 1 and Quiz 2 to verify pricing and profit-margin reasoning.',
    tab: 'quizzes',
  },
  entrepreneurship: {
    whyItMatters:
      'Most early startups fail because they build products nobody urgently needs. Problem discovery, customer interviews, and lean MVPs de-risk ideas before spending months building.',
    nextAction:
      'Practice the MVP and customer-interview exercises in Entrepreneurship & Innovation, then test your decision-making in the Unit Assessment.',
    tab: 'quizzes',
  },
  tech_digital: {
    whyItMatters:
      'Software, AI products, SaaS subscriptions, and two-sided marketplaces have distinct margin structures (inference/API costs, churn, LTV:CAC, and network effects).',
    nextAction:
      'Review SaaS & AI unit-economics flashcards and check your retention and marketplace liquidity mastery in the pathway quizzes.',
    tab: 'flashcards',
  },
  finance_strategy: {
    whyItMatters:
      'Even profitable businesses can fail if they run out of cash. Budgeting, cash runway, marketing funnels, and risk assessment keep small ventures resilient.',
    nextAction:
      'Run the budgeting and risk-assessment exercises, then complete the Business Finance & Strategy unit test to diagnose any weak formulas.',
    tab: 'quizzes',
  },
  opportunities_internships: {
    whyItMatters:
      'Distinguishing genuine internships, competitions, grants, and freelance work from pay-to-play scams protects both your finances and your resume credibility.',
    nextAction:
      'Review the 7-type opportunity & scam red-flag classifier, save verified programs to your Opportunity Radar, and test your scam-detection judgment in the quizzes.',
    tab: 'lessons',
  },
  reading_library: {
    whyItMatters:
      'Structured business reading across finance, strategy, and entrepreneurship compounds long-term judgment — especially when paired with active recall and real notes.',
    nextAction:
      'Pick one beginner or intermediate resource from the Business Reading Library, save it to your E-Book Library, or upload a business PDF/article to generate custom quizzes.',
    tab: 'notes_upload',
  },
};

export function buildContextualGuideForPage(
  section: NavSectionKey,
  ctx: AvatarGuidanceContextInput
): AvatarPageGuidance {
  const name = ctx.studentProfile.displayName?.trim();
  const salutation = name ? `${name}, ` : '';
  const activeEssays = ctx.essays.filter((e) => !e.isTrashed);
  const totalRevisions = activeEssays.reduce((s, e) => s + e.revisions.length, 0);
  const explorationCount = ctx.journals.filter((j) => j.section === 'exploration').length;
  const labCount = ctx.journals.filter((j) => j.section === 'laboratory').length;
  const ebookCount = ctx.journals.filter((j) => j.section === 'ebook_library').length;
  const accuracyMetric = ctx.learningIntelligence.overallMetrics.find((m) => m.key === 'correct_pct');
  const matrixSummary = computeMatrixBreakdown(ctx.activities, ctx.matrixCategories, 'all');

  switch (section) {
    case 'essay_studio':
      return {
        section,
        pageRole: 'Writing Coach & Essay Studio Guide',
        defaultExpression: activeEssays.length > 0 ? 'encouraging' : 'waving',
        greeting:
          activeEssays.length > 0
            ? `Welcome back to Essay Studio, ${salutation}you have ${activeEssays.length} active draft(s) and ${totalRevisions} saved revision snapshot(s). Pick any writing technique below — I stay beside your shelf so your writing desk stays clear.`
            : `${salutation}welcome to Essay Studio! Start a new draft or pick a random timed prompt whenever you are ready. Your manuscript auto-saves to IndexedDB, and I can help with structure, brainstorming, or self-review.`,
        summaryLine: `${activeEssays.length} active draft(s) · ${totalRevisions} revision snapshot(s)`,
        tips: [
          {
            id: 'essay-structure',
            label: 'Explain essay structure',
            expression: 'speaking',
            responseText:
              'A strong personal statement or academic essay balances an authentic anchor moment with clear intellectual reflection:',
            bullets: [
              'Opening hook: Drop the reader into one concrete moment, question, or observation rather than a broad life summary.',
              'Development & evidence: Show specific actions you took, obstacles you navigated, and what changed in your thinking.',
              'Reflection & forward arc: Connect your genuine insight to how you want to learn, build, or contribute next.',
              'Save named Revision Snapshots after structural edits so you can compare versions cleanly.',
            ],
          },
          {
            id: 'essay-brainstorm',
            label: 'Brainstorming techniques',
            expression: 'thinking',
            responseText:
              'Pull material from your own verified work instead of writing abstract claims:',
            bullets: [
              'Check your Exploration & Laboratory Journals for a specific scientific question that genuinely surprised you.',
              'Review your Extracurricular milestones for a problem you noticed and tried to solve firsthand.',
              'Use the "Resources Used" and "Key Learning" fields below the editor to capture raw ideas before polishing prose.',
            ],
            action: {
              label: 'Start a Random Timed Prompt',
              section: 'essay_studio',
              intent: { essayAction: 'prompt' },
            },
          },
          {
            id: 'essay-feedback',
            label: 'Self-feedback & revision checklist',
            expression: 'encouraging',
            responseText:
              'Before marking an essay Completed or Verified, run this four-point honest revision audit:',
            bullets: [
              'Specificity check: Does every paragraph include concrete detail that only you could write?',
              'Voice check: Read aloud — cut inflated phrasing and keep natural, precise sentences.',
              'Prompt alignment: Verify that your Topic / Prompt field is directly answered, not sidestepped.',
              'Next Actions: Write 1–2 concrete editing steps in "Next Actions" before ending your timed session.',
            ],
          },
          {
            id: 'essay-new',
            label: 'Open a fresh blank page',
            expression: 'happy',
            responseText:
              'Ready to draft? Click below to open a brand-new essay page right inside Essay Studio.',
            bullets: [
              'New essays default honestly to "Started" status until you complete and verify them.',
              'Timed sessions record real minutes and word-count delta automatically to your Activity Calendar.',
            ],
            action: {
              label: 'Create New Essay',
              section: 'essay_studio',
              intent: { essayAction: 'new' },
            },
          },
        ],
      };

    case 'university_explorer': {
      const sampleUni =
        (ctx.activeUniversityContext?.universityId
          ? ctx.universities.find((u) => u.id === ctx.activeUniversityContext!.universityId)
          : undefined) ?? ctx.universities[0];
      const eval3 = sampleUni
        ? evaluateUniversityPersonalAssessment({
            university: sampleUni,
            profile: ctx.studentProfile,
            activities: ctx.activities,
            essays: ctx.essays,
            extracurriculars: ctx.extracurriculars,
            notes: ctx.universityNotes,
            opportunities: ctx.opportunities,
          })
        : null;

      // Resolve focused requirement (explicit click or top priority missing/in-progress item)
      const focusedKey = ctx.activeUniversityContext?.focusedRequirementKey;
      const focusedLabel = ctx.activeUniversityContext?.focusedRequirement;
      const targetReq =
        eval3?.requirementItems.find((item) => focusedKey && item.key === focusedKey) ??
        eval3?.requirementItems.find(
          (item) =>
            focusedLabel &&
            item.label.toLowerCase().includes(focusedLabel.toLowerCase().split(' ')[0])
        ) ??
        eval3?.requirementItems.find(
          (item) =>
            item.status === 'Missing' ||
            item.status === 'In progress' ||
            item.status === 'Needs further review'
        ) ??
        eval3?.requirementItems[0];

      const whyItMatters = (() => {
        if (!sampleUni || !targetReq) {
          return 'Published university checklists determine baseline eligibility before holistic or competitive selection.';
        }
        if (sampleUni.cdsC7) {
          if (targetReq.key === 'academic_gpa' || targetReq.key === 'math_prerequisites') {
            return `In ${sampleUni.name}'s official CDS Section C7, Academic Rigor is "${sampleUni.cdsC7.academicRigor}" and Academic GPA is "${sampleUni.cdsC7.academicGpa}".`;
          }
          if (targetReq.key === 'standardized_testing') {
            return `In ${sampleUni.name}'s official CDS Section C7, Standardized Tests are rated "${sampleUni.cdsC7.standardizedTests}".`;
          }
          if (targetReq.key === 'essays') {
            return `In ${sampleUni.name}'s official CDS Section C7, Application Essays are rated "${sampleUni.cdsC7.applicationEssay}".`;
          }
          if (targetReq.key === 'extracurriculars') {
            return `In ${sampleUni.name}'s official CDS Section C7, Extracurricular Activities are rated "${sampleUni.cdsC7.extracurricularActivities}" and Talent/Ability is "${sampleUni.cdsC7.talentAbility}".`;
          }
        }
        const matchedNonUs = sampleUni.nonUsAdmissionsCriteria?.[0];
        if (matchedNonUs) {
          return `${sampleUni.name} publishes official non-US criteria emphasizing ${matchedNonUs.factor} (${matchedNonUs.importance}) alongside subject/language thresholds.`;
        }
        return `${sampleUni.name} requires documented evidence for ${targetReq.label} as part of its international CS application review.`;
      })();

      const alreadyCompletedText = (() => {
        if (!targetReq || !eval3) return 'No assessment records evaluated yet.';
        if (targetReq.status === 'Satisfied with verified evidence') {
          return targetReq.evidenceNote ?? 'Satisfied with verified evidence on your profile.';
        }
        if (targetReq.evidenceNote) {
          return targetReq.evidenceNote;
        }
        return eval3.requirementsSatisfied.length > 0
          ? `${eval3.requirementsSatisfied.length} other requirement(s) recorded (${eval3.readinessCompletedCount}/${eval3.readinessApplicableCount} overall).`
          : 'No verified evidence recorded for this item yet.';
      })();

      const missingText =
        targetReq && targetReq.status !== 'Satisfied with verified evidence' && targetReq.status !== 'Not required'
          ? `Status is "${targetReq.status}". ${
              eval3?.evidenceStillNeeded[0] ?? 'Official documentation or verified progress is still required.'
            }`
          : 'This requirement is currently covered — verify official portal submission timelines.';

      const nextStepText =
        eval3?.recommendedNextActions[0] ??
        `Verify ${targetReq?.label ?? 'official requirements'} directly on ${sampleUni?.name ?? 'the university'} admissions portal.`;

      const courseAction: AvatarGuideAction | undefined = (() => {
        if (!sampleUni || !targetReq) return undefined;
        if (targetReq.actionSection === 'learning_intelligence') {
          return {
            label: `Open ${targetReq.actionDomain ?? 'SAT'} Step-by-Step Course`,
            section: 'learning_intelligence',
            intent: {
              prepDomain: targetReq.actionDomain ?? 'SAT',
              prepGroupKey: targetReq.actionGroupKey,
              prepTitle: `${sampleUni.name.split(' ')[0]} · ${targetReq.label}`,
              prepCheatSheetKey: targetReq.actionCheatSheetKey,
              openCourse: true,
              fromUniversityId: sampleUni.id,
              fromUniversityName: sampleUni.name,
            },
          };
        }
        if (targetReq.actionSection === 'essay_studio') {
          return {
            label: 'Open Essay Improvement Studio',
            section: 'essay_studio',
            intent: {
              essayUniversityContext: `${sampleUni.name} — ${targetReq.label}`,
              fromUniversityId: sampleUni.id,
              fromUniversityName: sampleUni.name,
            },
          };
        }
        if (targetReq.actionSection === 'extracurricular_radar') {
          return {
            label: targetReq.actionLabel ?? 'Open Radar & Activities',
            section: 'extracurricular_radar',
            intent: { radarTab: targetReq.actionRadarTab ?? 'extracurriculars' },
          };
        }
        if (targetReq.actionSection === 'university_explorer') {
          return {
            label: 'Open Document Checklist (Level 2 #10)',
            section: 'university_explorer',
            intent: {
              universityTab: 'level2',
              universityId: sampleUni.id,
              level2Section: 'supporting_docs',
            },
          };
        }
        return {
          label: 'Open Mathematics Mastery Course',
          section: 'learning_intelligence',
          intent: {
            prepDomain: 'Mathematics',
            prepGroupKey: 'CS-Math-Prerequisites',
            prepTitle: `${sampleUni.name.split(' ')[0]} · Mathematics Mastery`,
            prepCheatSheetKey: 'math_prereqs',
            openCourse: true,
            fromUniversityId: sampleUni.id,
            fromUniversityName: sampleUni.name,
          },
        };
      })();

      const focusedReqNote = focusedLabel
        ? ` Focused requirement: ${focusedLabel}.`
        : targetReq
        ? ` Top priority to check: ${targetReq.label} (${targetReq.status}).`
        : '';

      return {
        section,
        pageRole: sampleUni
          ? `Admissions Guide · ${sampleUni.name.split(' ')[0]}`
          : 'Admissions & Scholarship Guide',
        defaultExpression: 'thinking',
        greeting: sampleUni
          ? `${salutation}you are reviewing ${sampleUni.name} (${sampleUni.specificCountry ?? sampleUni.country}).${focusedReqNote} Click the 6-part requirement guide below to see what is official, what you have completed, and open the matching shared step-by-step course.`
          : `${salutation}here in University Explorer you can inspect official country systems (Level 1), detailed university profiles (Level 2), and honest personal readiness assessments (Level 3).`,
        summaryLine: `${ctx.universities.length} directory profiles · ${ctx.universityNotes.length} personal research note(s)`,
        tips: [
          {
            id: 'uni-req-6part',
            label: targetReq
              ? `Guide: ${targetReq.label}`
              : sampleUni
              ? `Guide: ${sampleUni.name.split(' ')[0]} Requirements`
              : '6-Part Requirement Guide',
            expression: 'speaking',
            responseText: sampleUni && targetReq
              ? `6-Part Personalized Guide for ${sampleUni.name} — ${targetReq.label}:`
              : 'Select any university to inspect requirement-specific guidance:',
            bullets: [
              `1. Why it matters: ${whyItMatters}`,
              `2. What ${sampleUni?.name.split(' ')[0] ?? 'the university'} officially says: ${targetReq?.detail ?? 'Verify published official policy in Level 2.'}`,
              `3. Already completed: ${alreadyCompletedText}`,
              `4. What is missing: ${missingText}`,
              `5. What to do next: ${nextStepText}`,
              `6. Shared lesson / activity that helps: ${courseAction?.label ?? 'Shared Learning Academy Step-by-Step Course'} (results save automatically to your record without duplicating courses).`,
            ],
            action: courseAction,
          },
          {
            id: 'uni-cds',
            label: sampleUni?.cdsC7 ? 'Explain CDS Section C7' : 'Explain Published Criteria',
            expression: 'speaking',
            responseText: sampleUni?.cdsC7
              ? `Common Data Set (CDS) Section C7 for ${sampleUni.name} shows published institutional weights across Very Important, Important, Considered, and Not Considered:`
              : `${sampleUni?.name ?? 'Non-US institutions'} does not use the US Common Data Set (Section C7). Instead, admissions follow published official criteria:`,
            bullets: sampleUni?.cdsC7
              ? [
                  `Academic Rigor: ${sampleUni.cdsC7.academicRigor} · GPA: ${sampleUni.cdsC7.academicGpa} · Testing: ${sampleUni.cdsC7.standardizedTests}.`,
                  'Always distinguish official CDS/institutional facts from independent analysis when saving notes.',
                  'Click any official source link in Level 2 to verify current cycle updates.',
                ]
              : [
                  sampleUni?.nonUsCdsExplanation ??
                    'Non-US universities publish credential equivalence, prerequisite subjects, language thresholds, and entrance exam rules.',
                  ...(sampleUni?.nonUsAdmissionsCriteria
                    ?.slice(0, 2)
                    .map((c) => `${c.factor}: ${c.importance} — ${c.note}`) ?? []),
                ],
          },
          {
            id: 'uni-level3',
            label: sampleUni ? `Check ${sampleUni.name.split(' ')[0]} Readiness` : 'How Level 3 eligibility works',
            expression: 'thinking',
            responseText:
              'Level 3 compares your recorded academic profile and evidence against published checklists without ever fabricating admission odds:',
            bullets: [
              sampleUni && eval3
                ? `${sampleUni.name}: ${eval3.eligibilityStatus} · ${eval3.readinessSummary}.`
                : 'Select any university in Level 3 to compare your saved profile.',
              eval3 && eval3.requirementsMissing.length > 0
                ? `Next missing items: ${eval3.requirementsMissing
                    .slice(0, 3)
                    .map((m) => m.label)
                    .join(', ')}.`
                : 'No published checklist items are missing (verify official transcripts & test reports).',
              'Click any missing requirement in Level 3 to open the matching shared step-by-step course or Essay Studio workspace.',
            ],
            action: {
              label: 'Open Level 3 Readiness',
              section: 'university_explorer',
              intent: { universityTab: 'level3', universityId: sampleUni?.id },
            },
          },
          {
            id: 'uni-scholarships',
            label: 'Researching scholarships honestly',
            expression: 'encouraging',
            responseText:
              'Country overviews and Level 3 list verified scholarship channels, while Opportunity Radar tracks deadlines and eligibility:',
            bullets: [
              `You currently track ${ctx.opportunities.length} opportunity/scholarship record(s) in Opportunity Radar.`,
              'Every new opportunity defaults to "Not Checked" until you verify age, nationality, and funding criteria on the official page.',
            ],
            action: {
              label: 'Open Scholarship Radar',
              section: 'extracurricular_radar',
              intent: { radarTab: 'radar' },
            },
          },
        ],
      };
    }

    case 'business_academy': {
      const mCtx = ctx.activeMentorContext;
      const activePathwayId = mCtx?.businessPathwayId ?? 'foundations';
      const activePathwayTitle = mCtx?.businessPathwayTitle ?? 'Business Foundations';
      const activeLessonTitle = mCtx?.businessLessonTitle;
      const pathwaySpec =
        BUSINESS_PATHWAY_COACH[activePathwayId] ?? BUSINESS_PATHWAY_COACH.foundations;

      const businessActivities = ctx.activities.filter(
        (a) =>
          a.categoryId === 'm08' ||
          a.assessment?.domain === 'Business' ||
          a.subject === 'Business'
      );
      const scoredBusiness = businessActivities.filter(
        (a) => a.recordType === 'assessment' && a.assessment
      );
      const totalBizQ = scoredBusiness.reduce((s, a) => s + (a.assessment?.totalQuestions ?? 0), 0);
      const totalBizCorrect = scoredBusiness.reduce(
        (s, a) => s + (a.assessment?.correctCount ?? 0),
        0
      );
      const bizAccuracy =
        totalBizQ > 0 ? `${Math.round((totalBizCorrect / totalBizQ) * 100)}%` : 'Not assessed yet';

      const bizWeakConcepts =
        mCtx?.businessWeakConcepts && mCtx.businessWeakConcepts.length > 0
          ? mCtx.businessWeakConcepts
          : Array.from(
              new Set(
                scoredBusiness.flatMap((a) => a.assessment?.conceptsNeedingRevision ?? [])
              )
            ).slice(0, 4);

      const hasMissedQuestion = Boolean(mCtx?.missedQuestionPrompt);

      return {
        section: 'business_academy',
        pageRole: `Business Coach · ${activePathwayTitle}`,
        defaultExpression: hasMissedQuestion ? 'thinking' : 'encouraging',
        greeting: hasMissedQuestion
          ? `${salutation}let’s unpack that missed Business Academy question on "${mCtx?.missedConceptTag ?? activePathwayTitle}" using a clear real-world business breakdown — click "Explain Concept Differently" below.`
          : `${salutation}you are studying ${activePathwayTitle}${activeLessonTitle ? ` (${activeLessonTitle})` : ''} inside Business Academy. Every lesson, flashcard, quiz, unit test, and AI-uploaded reading here builds real business mastery — never mixed with entrance-exam prep.`,
        summaryLine: `${scoredBusiness.length} scored business check(s) · Accuracy: ${bizAccuracy} · ${bizWeakConcepts.length} weak concept(s)`,
        tips: [
          ...(hasMissedQuestion && mCtx
            ? [
                {
                  id: 'biz-alt-method',
                  label: `Explain "${mCtx.missedConceptTag ?? 'Business Concept'}" Differently`,
                  expression: 'speaking' as AvatarExpression,
                  responseText: `Alternative Business Breakdown (${activePathwayTitle} · ${mCtx.missedConceptTag ?? 'Missed Question'}):`,
                  bullets: buildAlternativeTeachingBullets(mCtx),
                  action: {
                    label: 'Return to Pathway Quizzes',
                    section: 'business_academy' as NavSectionKey,
                    intent: { businessPathwayId: activePathwayId, businessTab: 'quizzes' as const },
                  },
                },
              ]
            : []),
          {
            id: 'biz-pathway-next',
            label: `Next Step in ${activePathwayTitle}`,
            expression: 'speaking' as AvatarExpression,
            responseText: `Recommended next action for ${activePathwayTitle}:`,
            bullets: [
              `Why it matters: ${pathwaySpec.whyItMatters}`,
              `Recommended next action: ${pathwaySpec.nextAction}`,
              `Current Business Mastery record: ${scoredBusiness.length} scored assessment(s) (${bizAccuracy} overall accuracy).`,
            ],
            action: {
              label:
                pathwaySpec.tab === 'quizzes'
                  ? `Take ${activePathwayTitle.split(' ')[0]} Quizzes`
                  : pathwaySpec.tab === 'flashcards'
                  ? 'Drill Business Flashcards'
                  : pathwaySpec.tab === 'notes_upload'
                  ? 'Open AI PDF & Notes Studio'
                  : 'Open Pathway Lessons',
              section: 'business_academy' as NavSectionKey,
              intent: { businessPathwayId: activePathwayId, businessTab: pathwaySpec.tab },
            },
          },
          {
            id: 'biz-weakness',
            label: 'Diagnose Business weaknesses & Final Test',
            expression: 'thinking' as AvatarExpression,
            responseText:
              bizWeakConcepts.length > 0
                ? 'Your scored Business quizzes flagged these specific concepts to strengthen next:'
                : 'No Business weaknesses are flagged yet — complete Quiz 1, Quiz 2, or the Cumulative Final Test to generate real diagnostics.',
            bullets:
              bizWeakConcepts.length > 0
                ? [
                    ...bizWeakConcepts.map(
                      (c) => `Weak concept to review: ${c} — re-read the practical example and retake the pathway quiz.`
                    ),
                    'Why it matters: Closing specific conceptual gaps before the Cumulative Final Test builds durable commercial intuition.',
                  ]
                : [
                    'Why it matters: Honest quiz diagnostics reveal exactly which business fundamentals (margins, MVP validation, SaaS unit economics, cash runway, or scam detection) need reinforcement.',
                    'All Business quiz scores save directly to your verified Mastery Ledger (m08) and Learning Analytics.',
                  ],
            action: {
              label: 'Open Final Test & Mastery Ledger',
              section: 'business_academy' as NavSectionKey,
              intent: { businessPathwayId: activePathwayId, businessTab: 'final_test' as const },
            },
          },
          {
            id: 'biz-opportunities',
            label: 'Verify internships & spot scams',
            expression: 'encouraging' as AvatarExpression,
            responseText:
              'Business Opportunities & Internships explicitly separates real employment, internships, competitions, grants, prizes, freelance gigs, and training certificates:',
            bullets: [
              'Why it matters: Early students frequently encounter misleading "pay-to-intern" or "guaranteed certificate" offers that waste money and carry little employer credibility.',
              'Always verify payment status, eligibility, fees, and red flags before applying, then save legitimate programs to your Opportunity Radar.',
            ],
            action: {
              label: 'Open Verified Business Opportunities',
              section: 'business_academy' as NavSectionKey,
              intent: {
                businessPathwayId: 'opportunities_internships',
                businessTab: 'lessons' as const,
              },
            },
          },
          {
            id: 'biz-upload-ai',
            label: 'Generate lessons from PDF or notes',
            expression: 'happy' as AvatarExpression,
            responseText:
              'Turn any real business article, textbook chapter PDF, or lecture notes into interactive lessons, flashcards, and quizzes:',
            bullets: [
              'Why it matters: Converting your own business readings into active recall flashcards and scored quizzes dramatically outperforms passive highlighting.',
              'Save structured takeaways in Business Academy Notes so your insights persist locally in IndexedDB.',
            ],
            action: {
              label: 'Open AI PDF Upload & Notes',
              section: 'business_academy' as NavSectionKey,
              intent: { businessPathwayId: activePathwayId, businessTab: 'notes_upload' as const },
            },
          },
        ],
      };
    }

    case 'learning_intelligence': {
      const mCtx = ctx.activeMentorContext;
      const activeDomain = mCtx?.learningDomain || 'SAT';

      // Strict subject protection: if domain is Business, route straight to Business Academy
      if (activeDomain === 'Business') {
        return {
          section,
          pageRole: 'Business Routing Notice',
          defaultExpression: 'speaking',
          greeting: `${salutation}Business & Entrepreneurship has its own dedicated Business Academy with 6 beginner-to-advanced pathways, quizzes, verified internships, and PDF-to-lesson AI tools — separate from entrance exams.`,
          summaryLine: 'Dedicated Business Academy available',
          tips: [
            {
              id: 'li-to-biz',
              label: 'Go to Business Academy',
              expression: 'happy',
              responseText:
                'Open Business Academy so you study real Business Foundations, Entrepreneurship, Tech/AI Business, Finance, and Verified Internships instead of entrance-exam drills.',
              bullets: [
                'Why it matters: Keeps your business curriculum, flashcards, and weakness diagnostics cleanly separated from SAT/IELTS/Mathematics test prep.',
              ],
              action: {
                label: 'Open Business Academy',
                section: 'business_academy',
                intent: { businessPathwayId: 'foundations', businessTab: 'lessons' },
              },
            },
          ],
        };
      }

      const coach = getDomainCoachProfile(activeDomain);
      const hasMissedQuestion = Boolean(mCtx?.missedQuestionPrompt);
      const domainScored = ctx.activities.filter(
        (a) => a.recordType === 'assessment' && a.assessment?.domain === activeDomain
      );
      const domainTotalQ = domainScored.reduce((s, a) => s + (a.assessment?.totalQuestions ?? 0), 0);
      const domainCorrectQ = domainScored.reduce((s, a) => s + (a.assessment?.correctCount ?? 0), 0);
      const domainAccuracy =
        domainTotalQ > 0
          ? `${Math.round((domainCorrectQ / domainTotalQ) * 100)}%`
          : 'Not assessed yet';
      const domainWeakConcepts = Array.from(
        new Set(domainScored.flatMap((a) => a.assessment?.conceptsNeedingRevision ?? []))
      ).slice(0, 4);

      return {
        section,
        pageRole: `${coach.roleLabel} · ${activeDomain}`,
        defaultExpression: hasMissedQuestion ? 'thinking' : 'encouraging',
        greeting: hasMissedQuestion
          ? `${salutation}let’s unpack that missed ${activeDomain} question on "${mCtx?.missedConceptTag ?? 'this concept'}" using a different teaching angle — click "Explain Mistake Differently" below.`
          : `${salutation}you are focused on ${activeDomain} (${coach.focusArea}). I’m keeping all guidance, next steps, and diagnostics locked strictly to ${activeDomain} so nothing unrelated distracts you.`,
        summaryLine: `${activeDomain}: ${domainAccuracy} (${domainScored.length} scored) · Overall: ${accuracyMetric?.displayValue ?? 'Not assessed'}`,
        tips: [
          ...(hasMissedQuestion && mCtx
            ? [
                {
                  id: 'acad-alt-method',
                  label: `Explain "${mCtx.missedConceptTag ?? `${activeDomain} Mistake`}" Differently`,
                  expression: 'speaking' as AvatarExpression,
                  responseText: `Alternative Teaching Method for ${activeDomain} (${mCtx.missedConceptTag ?? 'Missed Question'}):`,
                  bullets: buildAlternativeTeachingBullets(mCtx),
                },
              ]
            : []),
          {
            id: 'acad-domain-next',
            label: `Recommended ${activeDomain} next step`,
            expression: 'speaking',
            responseText: `Focused ${activeDomain} Strategy:`,
            bullets: [
              `Why it matters: ${coach.whyItMatters}`,
              `Next action: ${coach.nextStep}`,
              `Use comparable group keys like "${coach.defaultGroupHint}" so historical improvement charts stay mathematically honest.`,
            ],
            action: {
              label: `Open ${activeDomain} Step-by-Step Course`,
              section: 'learning_intelligence',
              intent: {
                prepDomain: activeDomain as NavigationIntent['prepDomain'],
                openCourse: true,
              },
            },
          },
          {
            id: 'acad-revision',
            label: `Review ${activeDomain} weak concepts`,
            expression: 'thinking',
            responseText:
              domainWeakConcepts.length > 0
                ? `Your scored ${activeDomain} assessments flagged these concepts to revise next:`
                : `No ${activeDomain} weaknesses are flagged yet because no scored ${activeDomain} assessments with missed topics have been logged.`,
            bullets:
              domainWeakConcepts.length > 0
                ? [
                    ...domainWeakConcepts.map((c) => `${activeDomain} revision topic: ${c}`),
                    'Why it matters: Re-drilling your exact missed concepts raises accuracy faster than repeating topics you already know.',
                  ]
                : [
                    `Complete the ${activeDomain} guided lesson or log a scored ${activeDomain} practice set on this page.`,
                    `Record missed topics in "Concepts Needing Revision" to build your ${activeDomain} study queue automatically.`,
                  ],
          },
          {
            id: 'acad-formulas',
            label: 'How honest metrics are calculated',
            expression: 'speaking',
            responseText:
              `Every ${activeDomain} metric here shows its exact formula, record count, and date range — with zero placeholder scores:`,
            bullets: [
              'Accuracy requires actual correct/total counts from scored assessments.',
              `Historical improvement ONLY compares attempts sharing the exact same comparable group key (e.g., ${coach.defaultGroupHint}).`,
              'Practice drills stay clearly separated from official verified exam score reports.',
            ],
          },
          {
            id: 'acad-practice',
            label: `Start a timed ${activeDomain} block`,
            expression: 'happy',
            responseText:
              `Pair your ${activeDomain} drill review with a timed Focus World session to convert practice into verified study hours.`,
            bullets: [
              `Why it matters: Timed study blocks train exam-day stamina for ${activeDomain} and sync directly to your 12 Learning Hours analytics.`,
            ],
            action: {
              label: 'Open Focus Timer',
              section: 'focus_matrix',
              intent: { focusAnchor: 'timer' },
            },
          },
        ],
      };
    }

    case 'recommendation_notes':
      return {
        section: 'recommendation_notes',
        pageRole: 'Central Record & Study Strategy Mentor',
        defaultExpression: 'thinking',
        greeting: `${salutation}this central Recommendation & Comparison Notes record synthesizes your live university comparisons, scored weak concepts, essay next actions, and scholarship gaps — without duplicating stored files.`,
        summaryLine: `${ctx.universityNotes.length} uni note(s) · ${ctx.learningIntelligence.conceptsNeedingRevision.length} weak concept(s) · ${activeEssays.length} essay(s)`,
        tips: [
          {
            id: 'rec-next',
            label: 'Summarize my highest-priority gap',
            expression: 'speaking',
            responseText:
              'Here is the most direct next step grounded strictly in your saved vault:',
            bullets: [
              ctx.learningIntelligence.conceptsNeedingRevision.length > 0
                ? `Top scored weak concept: ${ctx.learningIntelligence.conceptsNeedingRevision[0].concept} (${ctx.learningIntelligence.conceptsNeedingRevision[0].count}x flagged).`
                : 'No scored assessment weaknesses recorded yet — take a short Mathematics or SAT guided check to generate real diagnostics.',
              ctx.universityNotes.length > 0
                ? `${ctx.universityNotes.length} university research note(s) connected to Level 2 & Level 3.`
                : 'Save your first verified university comparison note on the right.',
              'Switch to the "Upload & Learn" tab to organize local study excerpts across your 5 Connected Learning Workspaces.',
            ],
            action: {
              label: 'Open Upload & Learn Tab',
              section: 'recommendation_notes',
              intent: { recommendationTab: 'upload_learn' },
            },
          },
          {
            id: 'rec-math',
            label: 'Launch Mathematics Mastery',
            expression: 'encouraging',
            responseText:
              'All Mathematics practice results flow directly back into this central record and University Level 3 Readiness.',
            bullets: ['No duplicate course records are created — everything shares one ledger.'],
            action: {
              label: 'Open Mathematics Mastery',
              section: 'learning_intelligence',
              intent: { prepDomain: 'Mathematics', openCourse: true },
            },
          },
        ],
      };

    case 'exploration_hub':
      return {
        section,
        pageRole: 'Observatory & Scientific Discovery Presenter',
        defaultExpression: 'waving',
        greeting: `${salutation}welcome to Cosmos Legacy / UNIVERSE! Switch between Earth Hub Observatory and Deep Space Finder, inspect catalog telemetry, and record genuine observations into your field journals.`,
        summaryLine: `${explorationCount} exploration log(s) · ${labCount} laboratory research record(s)`,
        tips: [
          {
            id: 'exp-earth',
            label: 'Guide Earth Hub Observatory',
            expression: 'speaking',
            responseText:
              'Earth Hub Observatory examines low-Earth orbital telemetry, atmospheric layers, and planetary science targets:',
            bullets: [
              'Select any of the planetary targets beneath the optical viewport to inspect coordinates and scientific context.',
              'Use the Suggested Inquiry prompt as a starting question for your own notes or calculations.',
            ],
            action: {
              label: 'Switch to Earth Hub',
              section: 'exploration_hub',
              intent: { observatoryMode: 'Earth Hub Observatory' },
            },
          },
          {
            id: 'exp-space',
            label: 'Explore Deep Space Finder',
            expression: 'happy',
            responseText:
              'Deep Space Finder focuses on extragalactic starfields, nebulae, and cataloged deep-sky objects:',
            bullets: [
              'Compare catalog IDs, Right Ascension / Declination coordinates, and astrophysical summaries.',
              'Viewing a target never inflates XP — logging a genuine observation connects to your Exploration Journal and Calendar.',
            ],
            action: {
              label: 'Switch to Deep Space Finder',
              section: 'exploration_hub',
              intent: { observatoryMode: 'Deep Space Finder' },
            },
          },
          {
            id: 'exp-lab',
            label: 'Connect to Laboratory Research',
            expression: 'thinking',
            responseText:
              'Turn an astronomical observation into a structured scientific inquiry in your separate Laboratory Research Journal:',
            bullets: [
              'Exploration Journal stores celestial targets, coordinates, and observatory notes.',
              'Laboratory Research Journal preserves formal research questions, hypotheses, procedures, findings, and conclusions.',
            ],
            action: {
              label: 'Open Laboratory Journal',
              section: 'journals_library',
              intent: { journalSection: 'laboratory' },
            },
          },
        ],
      };

    case 'journals_library':
      return {
        section,
        pageRole: 'Conservatory Archivist & Reading Guide',
        defaultExpression: 'happy',
        greeting: `${salutation}this archive keeps all six of your journals and five independent country E-Book shelves clearly separated so research, reflections, and verified records never mix.`,
        summaryLine: `${ctx.journals.length} total entry(ies) · ${ebookCount} book(s) across 5 shelves`,
        tips: [
          {
            id: 'jrn-six',
            label: 'Explain the 6 distinct journals',
            expression: 'speaking',
            responseText:
              'Each numbered tab preserves its own structured schema and purpose:',
            bullets: [
              '1. Exploration Journal (observatory targets) & 2. Laboratory Research (hypotheses & empirical findings).',
              '3. Student Personal Journal (honest daily reflections, missed tasks & goals) & 4. Completion Records (evidence-backed archive).',
              '5. Personal E-Book Library (5 independent shelves) & 6. My Custom Workspace (your custom collections).',
            ],
          },
          {
            id: 'jrn-shelves',
            label: 'Using the 5 Country E-Book Shelves',
            expression: 'encouraging',
            responseText:
              'Track open textbooks, admissions guides, and reading pages cleanly by region:',
            bullets: [
              'China, Germany, Canada, USA, and Global each maintain an independent shelf count and reading log.',
              'Record actual pages read alongside total pages and official textbook URLs.',
            ],
            action: {
              label: 'Open E-Book Library',
              section: 'journals_library',
              intent: { journalSection: 'ebook_library' },
            },
          },
          {
            id: 'jrn-tiles',
            label: 'Reading the 28-Day Activity Tiles',
            expression: 'thinking',
            responseText:
              'Click any cubic tile in the 28-day mosaic to inspect both journal entries and connected activities from that exact date:',
            bullets: [
              'Selecting a tile also sets the composer date below so you can backfill genuine dated notes effortlessly.',
            ],
          },
        ],
      };

    case 'focus_matrix':
      return {
        section,
        pageRole: 'Focus Coach & 19-Item Matrix Guide',
        defaultExpression: 'encouraging',
        greeting: `${salutation}use Focus World to run genuine timed blocks, manage Today’s Tasks, and balance all 19 core pillars of your Cosmos & Global Scholar journey.`,
        summaryLine: `${ctx.progress.totalVerifiedActivities} verified record(s) · ${ctx.progress.totalRecordedMinutes} min · ${ctx.progress.totalXp} XP`,
        tips: [
          {
            id: 'foc-next',
            label: 'What should I focus on next?',
            expression: 'thinking',
            responseText:
              matrixSummary.recommendedNextFocus.length > 0
                ? 'Based on your real unfinished tasks in the 19-Item Core Matrix, start here:'
                : 'You have no unfinished planned tasks waiting — choose any subject below and start a clean 25-minute Focus block!',
            bullets:
              matrixSummary.recommendedNextFocus.length > 0
                ? matrixSummary.recommendedNextFocus.map((r) => `${r.label}: ${r.reason}.`)
                : [
                    'Add a real planned task in Today’s Tasks or click any category in the 19-Item Matrix to load it into the timer.',
                  ],
          },
          {
            id: 'foc-rules',
            label: 'How verified time & XP work',
            expression: 'speaking',
            responseText:
              'Your progress numbers stay 100% trustworthy through strict evidence rules:',
            bullets: [
              'Planned, Started, and Attempted records always stay at 0 XP and 0 completed minutes.',
              'Stopping a timer early logs transparently as Attempted unless you explicitly Finish & Verify meaningful completed work.',
              'Every completed session automatically syncs into your Activity Calendar, Subject Donut, W1–W5 Bars, and Heatmap.',
            ],
          },
          {
            id: 'foc-cal',
            label: 'Inspect full Activity Calendar',
            expression: 'happy',
            responseText:
              'Want to see your daily, weekly, and monthly schedule across all categories?',
            bullets: ['Jump to the full Activity Calendar to review planned vs. verified cubic tiles.'],
            action: { label: 'Open Activity Calendar', section: 'calendar' },
          },
        ],
      };

    case 'calendar':
      return {
        section,
        pageRole: 'Schedule & Activity Timeline Guide',
        defaultExpression: 'idle',
        greeting: `${salutation}your Activity Calendar connects Focus Timer completions, essay sessions, observations, and planned study blocks onto one unified timeline.`,
        summaryLine: `${ctx.progress.activeDates.length} verified active day(s) · ${ctx.progress.currentStreakDays}d streak`,
        tips: [
          {
            id: 'cal-planned',
            label: 'Planned vs. completed tiles',
            expression: 'speaking',
            responseText:
              'Planned tasks help organize your week visually while keeping your verified completion rate honest:',
            bullets: [
              'Completed and Verified items fill with your category color and count toward streaks.',
              'Planned items remain dashed/muted until you actually complete them.',
            ],
          },
          {
            id: 'cal-focus',
            label: 'Launch a Focus Timer block',
            expression: 'encouraging',
            responseText:
              'Ready to turn a planned item into verified study time?',
            bullets: ['Open Focus World to run a timed block and log evidence automatically onto today’s date.'],
            action: {
              label: 'Go to Focus Timer',
              section: 'focus_matrix',
              intent: { focusAnchor: 'timer' },
            },
          },
        ],
      };

    case 'extracurricular_radar': {
      const mCtx = ctx.activeMentorContext;
      const activeSchTitle = mCtx?.scholarshipName;
      const activeSchCountry = mCtx?.scholarshipCountry;
      const activeSchCaution = mCtx?.scholarshipCaution;
      return {
        section,
        pageRole: activeSchCountry
          ? `Funding & Leadership Guide · ${activeSchCountry}`
          : 'Activities & Scholarship Funding Guide',
        defaultExpression:
          ctx.extracurricularWarnings.length > 0 || activeSchCaution ? 'thinking' : 'encouraging',
        greeting: activeSchTitle
          ? `${salutation}you are inspecting "${activeSchTitle}" (${activeSchCountry ?? 'Global'}). Always check real exclusions, nomination rules, and transfer restrictions before relying on funding.`
          : activeSchCountry
          ? `${salutation}you are reviewing ${activeSchCountry} Scholarship & Financial Aid options. Remember: admission does not guarantee full funding — verify tuition vs. living costs, nomination deadlines, and transfer rules.`
          : ctx.extracurricularWarnings.length > 0
          ? `${salutation}I noticed ${ctx.extracurricularWarnings.length} schedule or evidence alert(s) on your activities. Let’s review them so your portfolio stays airtight and authentic.`
          : `${salutation}track your real extracurricular commitments, inspect your evidence-backed Leadership Radar, and verify honest scholarship funding conditions here.`,
        summaryLine: `${ctx.extracurriculars.length} activity record(s) · ${ctx.opportunities.length} tracked radar item(s)`,
        tips: [
          {
            id: 'ec-funding-warnings',
            label: activeSchTitle
              ? `Funding Warnings: ${activeSchTitle.slice(0, 26)}`
              : 'Real scholarship funding warnings',
            expression: 'speaking',
            responseText: activeSchCaution
              ? `Key Funding Reality for ${activeSchTitle ?? activeSchCountry}:`
              : 'Five critical scholarship funding rules to verify on every official portal:',
            bullets: activeSchCaution
              ? [
                  activeSchCaution,
                  'Admission ≠ full funding: always check whether living costs, flights, and health insurance are excluded.',
                  'Verify school/embassy nomination deadlines and transfer eligibility before investing application fees.',
                  'Never trust paid agencies claiming "100% guaranteed full scholarships".',
                ]
              : [
                  'Admission ≠ fully funded scholarship — confirm tuition-only vs. full living/stipend coverage.',
                  'Watch for high-school or embassy nomination requirements (e.g., Lester B. Pearson, CSC Type A, MEXT).',
                  'Post-enrollment awards (e.g., Deutschlandstipendium €300/mo) cannot replace initial visa financial proof.',
                  'Transfer students are excluded from many flagship international scholarships — verify route rules first.',
                ],
          },
          {
            id: 'ec-impact',
            label: 'Authentic impact vs. claims',
            expression: 'speaking',
            responseText:
              'Strong applications document concrete actions and verifiable artifacts rather than inflated titles:',
            bullets: [
              'Attach repository URLs, project links, or measurable outcome notes when logging milestones.',
              'The Extracurricular & Leadership Radar only lights up dimensions backed by real recorded evidence.',
            ],
          },
          {
            id: 'ec-audit',
            label: 'Check schedule & hour alerts',
            expression: 'thinking',
            responseText:
              ctx.extracurricularWarnings.length > 0
                ? 'Here are the exact automated integrity alerts detected in your stored commitments:'
                : 'No schedule overlaps or unrealistic weekly hour totals are currently detected.',
            bullets:
              ctx.extracurricularWarnings.length > 0
                ? ctx.extracurricularWarnings.map((w) => `[${w.code}] ${w.message}`)
                : ['Ongoing commitments are automatically checked for overlapping day/slot conflicts and excessive weekly loads.'],
          },
        ],
      };
    }

    case 'profile':
      return {
        section,
        pageRole: 'Scholar Identity & Profile Guide',
        defaultExpression: 'happy',
        greeting: `${salutation}keep your scholar avatar, display name, academic record, and verified score checkboxes updated here — everything syncs instantly with University Level 3 Readiness.`,
        summaryLine: `${ctx.studentProfile.intendedMajor || 'Major not set'} · Entry ${ctx.studentProfile.targetEntryYear || 'TBD'}`,
        tips: [
          {
            id: 'prof-sync',
            label: 'How profile data syncs',
            expression: 'speaking',
            responseText:
              'Your Student Academic Profile is stored once in IndexedDB and shared across modules:',
            bullets: [
              'Updating your GPA, SAT, IELTS, DET, or recommender count immediately recalculates University Level 3 Readiness.',
              'Choosing your emblem updates your top-bar profile badge across every page.',
            ],
            action: {
              label: 'Check Level 3 Readiness',
              section: 'university_explorer',
              intent: { universityTab: 'level3' },
            },
          },
          {
            id: 'prof-backup',
            label: 'Protect your profile & records',
            expression: 'encouraging',
            responseText:
              'Because all records stay private inside your browser’s IndexedDB, exporting periodic backups keeps everything safe across devices.',
            bullets: ['Download a full JSON snapshot anytime from the Data Vault.'],
            action: { label: 'Open Data Vault', section: 'data_vault' },
          },
        ],
      };

    case 'data_vault':
      return {
        section,
        pageRole: 'Records Vault & Verification Guide',
        defaultExpression: 'thinking',
        greeting: `${salutation}manage your local IndexedDB persistence, download portable JSON backups, and run non-destructive sandbox verification tests safely here.`,
        summaryLine: `${ctx.activities.length} activities · ${ctx.essays.length} essays · ${ctx.journals.length} journals stored locally`,
        tips: [
          {
            id: 'vault-local',
            label: 'How local storage & backups work',
            expression: 'speaking',
            responseText:
              'Your records survive refreshes and restarts inside this browser, but do not auto-sync to other devices:',
            bullets: [
              'Export a JSON snapshot after major essay revisions or research sessions.',
              'Use "Merge" restore to safely combine records without losing existing local data.',
              'The Verification Suite runs in an isolated temporary database and never touches your real vault.',
            ],
          },
        ],
      };

    case 'learning_hours':
      return {
        section: 'learning_hours',
        pageRole: 'Study-Time Analytics & Honesty Guide',
        defaultExpression: ctx.progress.totalRecordedMinutes > 0 ? 'encouraging' : 'waving',
        greeting:
          ctx.progress.totalRecordedMinutes > 0
            ? `${salutation}you have ${(ctx.progress.totalRecordedMinutes / 60).toFixed(1)} verified learning hour(s) logged across ${ctx.progress.totalVerifiedActivities} completed record(s). Click any chart bar, donut slice, month column, or radar axis to inspect the exact sessions behind it.`
            : `${salutation}welcome to My 12 Learning Hours! Everything starts honestly at "No data yet" until you complete a Focus World timer or record a genuine study session.`,
        summaryLine: `${(ctx.progress.totalRecordedMinutes / 60).toFixed(1)} verified hrs · ${ctx.progress.plannedCount} planned (excluded)`,
        tips: [
          {
            id: 'lh-log',
            label: 'How completed vs. planned sessions work',
            expression: 'speaking',
            responseText:
              'My 12 Learning Hours strictly separates intentions from real completed study time:',
            bullets: [
              'Planned, Started, and Attempted sessions show in your calendar and history but add 0 minutes and 0 XP to completed totals.',
              'Use "Edit / Correct" on any session to adjust actual duration or learning outcomes with an automatic audit trail.',
              'Customize any subject color inline to immediately update your Donut chart, 7-day Heatmap, Matrix, and Calendar.',
            ],
          },
          {
            id: 'lh-focus',
            label: 'Launch a custom Focus Timer',
            expression: 'happy',
            responseText:
              'Jump straight to Focus World to run a preset or custom-minute focus block (like 27, 60, or 90 minutes) linked to your essays, projects, or university research.',
            bullets: [
              'Completed Focus World sessions automatically populate your 7-day heatmap, weekly bars, and monthly history.',
            ],
            action: {
              label: 'Open Focus World',
              section: 'focus_matrix',
              intent: { focusAnchor: 'timer' },
            },
          },
        ],
      };

    case 'personal_streaks_xp':
      return {
        section: 'personal_streaks_xp',
        pageRole: 'Personal Reflection, Streaks & XP Audit Companion',
        defaultExpression: 'encouraging',
        greeting: `Welcome to your Personal Section${name ? `, ${name}` : ''}. Write honest reflections, track daily/7-day/weekly consistency and weeks completed, and audit or edit any XP entry transparently.`,
        summaryLine: `${ctx.progress.totalXp} verified XP · ${ctx.progress.totalVerifiedActivities} verified activity record(s)`,
        tips: [
          {
            id: 'psx-weeks',
            label: 'How are completed weeks counted?',
            expression: 'speaking',
            responseText:
              'A calendar week (Mon–Sun) counts as Completed only when at least 3 distinct days contain verified study sessions or completed reflections.',
            bullets: [
              'Planned tasks always stay at 0 XP and never count toward daily or weekly consistency.',
              'Reflections saved here write directly to your shared Personal Journal.',
            ],
          },
          {
            id: 'psx-xp',
            label: 'Can I fix an inaccurate XP entry?',
            expression: 'encouraging',
            responseText:
              'Yes — click Edit XP on any activity in your XP history to adjust or revoke its XP with an audit reason, or restore the rule-based value anytime.',
            bullets: [
              'Opening pages or creating planned tasks never awards XP.',
            ],
            action: { label: 'Open Full XP Rules', section: 'xp_audit' },
          },
        ],
      };

    case 'completed_quests':
      return {
        section: 'completed_quests',
        pageRole: 'Completed Quests & Verified Challenges Auditor',
        defaultExpression: 'happy',
        greeting: `Here is your Completed Quests & Verified Challenges hub${name ? `, ${name}` : ''}. Verified work, unverified completions, attempted work, and planned tasks are strictly separated so your demonstrated skills stay 100% honest.`,
        summaryLine: `${ctx.progress.totalVerifiedActivities} verified record(s) · Evidence-backed progress`,
        tips: [
          {
            id: 'cq-verify',
            label: 'How do I verify an unverified challenge?',
            expression: 'speaking',
            responseText:
              'Click Edit on any unverified challenge, attach a supporting evidence note or link, and switch its status to Verified.',
            bullets: [
              'Unverified completions are never counted as verified challenges.',
              'Planned activities remain in their own 0% section until you actually complete them.',
            ],
          },
          {
            id: 'cq-academy',
            label: 'Open Learning Academy to earn scored evidence',
            expression: 'encouraging',
            responseText:
              'Scored SAT, IELTS, DET, Math, English, and CS practice assessments in Learning Academy automatically sync here with full mastery diagnostics.',
            bullets: [
              'Scored assessments populate both your Demonstrated-Skills Radar and Scored Assessments section.',
            ],
            action: { label: 'Open Learning Academy', section: 'learning_intelligence' },
          },
        ],
      };

    case 'overview':
    default:
      return {
        section: 'overview',
        pageRole: 'Cosmos Legacy & Global Scholar Presenter',
        defaultExpression: 'waving',
        greeting: `Hello ${name ? `${name}! ` : ''}I’m ${AVATAR_CHARACTER_IDENTITY.name}, your interactive guide across both Cosmos Legacy / UNIVERSE and My Global Scholar Journey. I stay with you on every page to explain features, support your writing, and celebrate real progress.`,
        summaryLine: `${ctx.progress.totalVerifiedActivities} verified record(s) · ${ctx.progress.totalXp} XP · ${activeEssays.length} active essay(s)`,
        tips: [
          {
            id: 'home-tour',
            label: 'Introduce the two pillars',
            expression: 'waving',
            responseText:
              'This platform unites two equally important worlds inside one connected data foundation:',
            bullets: [
              'Cosmos Legacy / UNIVERSE: Earth Hub Observatory, Deep Space Finder, Exploration Journal & Laboratory Research.',
              'My Global Scholar Journey: Essay Studio, University Explorer (Levels 1–3), Scholarships & Radar, and Learning Academy.',
              'Focus World & Analytics connect both worlds through your 19-Item Core Activity Matrix and honest charts.',
            ],
          },
          {
            id: 'home-next',
            label: 'Where should I start today?',
            expression: 'encouraging',
            responseText:
              matrixSummary.recommendedNextFocus.length > 0
                ? 'Your 19-Item Matrix highlights these real unfinished items to tackle next:'
                : 'Your vault is ready for a fresh genuine milestone — pick a starting desk below:',
            bullets:
              matrixSummary.recommendedNextFocus.length > 0
                ? matrixSummary.recommendedNextFocus.map((r) => `${r.label}: ${r.reason}.`)
                : [
                    'Run a 25-minute Focus Timer session to populate your Subject Focus Donut and Weekly Bars.',
                    'Draft an entry in Essay Studio or log an observation in Earth Hub Observatory.',
                  ],
            action: {
              label: 'Open Focus Timer',
              section: 'focus_matrix',
              intent: { focusAnchor: 'timer' },
            },
          },
          {
            id: 'home-essay',
            label: 'Visit Essay Studio together',
            expression: 'happy',
            responseText:
              'I have a dedicated writing companion space inside Essay Studio so I can help with structure and prompts without blocking your manuscript.',
            bullets: [
              `Current active drafts: ${activeEssays.length} (${totalRevisions} saved revision snapshot(s)).`,
            ],
            action: { label: 'Go to Essay Studio', section: 'essay_studio' },
          },
          {
            id: 'home-observatory',
            label: 'Explore the Observatory',
            expression: 'happy',
            responseText:
              'Ready for scientific discovery? Let’s inspect planetary telemetry or deep-space targets and log real field notes.',
            bullets: [`Exploration observations logged so far: ${explorationCount}.`],
            action: {
              label: 'Enter Observatory',
              section: 'exploration_hub',
              intent: { observatoryMode: 'Earth Hub Observatory' },
            },
          },
        ],
      };
  }
}

export function answerContextualQuestion(
  section: NavSectionKey,
  rawQuery: string,
  ctx: AvatarGuidanceContextInput
): {
  text: string;
  bullets: string[];
  expression: AvatarExpression;
  action?: AvatarGuideAction;
} {
  const q = rawQuery.trim().toLowerCase();
  const pageGuide = buildContextualGuideForPage(section, ctx);

  const isExplicitBusinessQuery =
    q.includes('business') ||
    q.includes('startup') ||
    q.includes('mvp') ||
    q.includes('revenue') ||
    q.includes('profit') ||
    q.includes('margin') ||
    q.includes('pricing') ||
    q.includes('saas') ||
    q.includes('runway') ||
    q.includes('scam') ||
    q.includes('internship') ||
    q.includes('entrepreneur') ||
    q.includes('freelance') ||
    q.includes('accelerator') ||
    q.includes('incubator') ||
    q.includes('market') ||
    q.includes('unit economics') ||
    q.includes('cash flow');

  const isExplicitOtherDomain =
    q.includes('essay') ||
    q.includes('uni') ||
    q.includes('college') ||
    q.includes('mit') ||
    q.includes('cds') ||
    q.includes('space') ||
    q.includes('earth') ||
    q.includes('observatory') ||
    q.includes('cosmos') ||
    q.includes('sat') ||
    q.includes('ielts') ||
    q.includes('toefl') ||
    q.includes('det') ||
    q.includes('german') ||
    q.includes('hsk') ||
    q.includes('math');

  // 1. STRICT BUSINESS ACADEMY SUBJECT ROUTING
  // Keeps Astra 100% locked to Business when on Business Academy (unless the user explicitly asks to switch to another domain)
  if (isExplicitBusinessQuery || (section === 'business_academy' && !isExplicitOtherDomain)) {
    const activePathwayId = ctx.activeMentorContext?.businessPathwayId ?? 'foundations';
    const activePathwayTitle = ctx.activeMentorContext?.businessPathwayTitle ?? 'Business Foundations';
    const pathwaySpec =
      BUSINESS_PATHWAY_COACH[activePathwayId] ?? BUSINESS_PATHWAY_COACH.foundations;

    if (
      (q.includes('mistake') || q.includes('wrong') || q.includes('differently') || q.includes('explain')) &&
      ctx.activeMentorContext?.missedQuestionPrompt
    ) {
      return {
        expression: 'speaking',
        text: `Let’s break down "${ctx.activeMentorContext.missedConceptTag ?? activePathwayTitle}" from a real-world business angle:`,
        bullets: buildAlternativeTeachingBullets(ctx.activeMentorContext),
        action: {
          label: 'Return to Pathway Quizzes',
          section: 'business_academy',
          intent: { businessPathwayId: activePathwayId, businessTab: 'quizzes' },
        },
      };
    }

    if (q.includes('scam') || q.includes('internship') || q.includes('opportunit') || q.includes('freelance') || q.includes('accelerator')) {
      return {
        expression: 'encouraging',
        text: 'How Business Academy helps you verify legitimate business opportunities and avoid scams:',
        bullets: [
          'Why it matters: Many student-targeted "business programs" blur paid certificates with real internships or charge hidden fees for unverified placements.',
          'Use Pathway 5 (Business Opportunities & Internships) to compare 7 distinct tracks: Employment, Internships, Competitions, Grants, Prizes, Freelance, and Training Certificates.',
          'Verify payment, eligibility, costs, and red flags first — then save verified programs straight to your Opportunity Radar.',
        ],
        action: {
          label: 'Open Business Opportunities & Scam Guide',
          section: 'business_academy',
          intent: { businessPathwayId: 'opportunities_internships', businessTab: 'lessons' },
        },
      };
    }

    if (q.includes('pdf') || q.includes('upload') || q.includes('note') || q.includes('book') || q.includes('read') || q.includes('library')) {
      return {
        expression: 'happy',
        text: 'Grow your Business Academy mastery with curated books and AI-generated PDF/text lessons:',
        bullets: [
          'Why it matters: Active recall from your own business readings and case studies cements financial and strategic models far better than passive reading.',
          'Pathway 6 (Business Reading Library) curates beginner-to-advanced books, open courses, and free websites you can save directly into your E-Book Library.',
          'In the "AI Upload & Notes" tab, upload a business PDF or paste text to generate interactive lessons, flashcards, and quizzes.',
        ],
        action: {
          label: q.includes('book') || q.includes('library') ? 'Open Business Reading Library' : 'Open AI PDF Upload & Notes',
          section: 'business_academy',
          intent:
            q.includes('book') || q.includes('library')
              ? { businessPathwayId: 'reading_library', businessTab: 'lessons' }
              : { businessPathwayId: activePathwayId, businessTab: 'notes_upload' },
        },
      };
    }

    const bizWeak = ctx.activeMentorContext?.businessWeakConcepts ?? [];
    return {
      expression: 'speaking',
      text: `Business Academy Guidance · ${activePathwayTitle}:`,
      bullets: [
        `Why it matters: ${pathwaySpec.whyItMatters}`,
        `Recommended next step: ${pathwaySpec.nextAction}`,
        bizWeak.length > 0
          ? `Flagged Business concepts to revisit: ${bizWeak.slice(0, 3).join(', ')}.`
          : 'Complete both pathway quizzes and the Unit Assessment to unlock weakness diagnostics and prepare for the Cumulative Final Test.',
      ],
      action: {
        label: `Continue ${activePathwayTitle}`,
        section: 'business_academy',
        intent: { businessPathwayId: activePathwayId, businessTab: pathwaySpec.tab },
      },
    };
  }

  // 2. ESSAY STUDIO SPECIALIZED INTENTS
  if (
    section === 'essay_studio' &&
    (q.includes('structure') || q.includes('intro') || q.includes('outline') || q.includes('write'))
  ) {
    const tip = pageGuide.tips[0];
    return { text: tip.responseText, bullets: tip.bullets, expression: 'speaking', action: tip.action };
  }
  if (
    section === 'essay_studio' &&
    (q.includes('brainstorm') || q.includes('idea') || q.includes('topic') || q.includes('prompt'))
  ) {
    const tip = pageGuide.tips[1];
    return { text: tip.responseText, bullets: tip.bullets, expression: 'thinking', action: tip.action };
  }
  if (
    section === 'essay_studio' &&
    (q.includes('feedback') || q.includes('revise') || q.includes('edit') || q.includes('review'))
  ) {
    const tip = pageGuide.tips[2];
    return { text: tip.responseText, bullets: tip.bullets, expression: 'encouraging', action: tip.action };
  }

  // 3. STRICT ACTIVE LEARNING ACADEMY SUBJECT LOCK (e.g. SAT stays SAT, IELTS stays IELTS, Math stays Math)
  if (
    section === 'learning_intelligence' &&
    !isExplicitBusinessQuery &&
    !q.includes('uni') &&
    !q.includes('college') &&
    !q.includes('space') &&
    !q.includes('observatory') &&
    !q.includes('essay') &&
    !q.includes('scholarship') &&
    (q.includes('next') ||
      q.includes('study') ||
      q.includes('why') ||
      q.includes('plan') ||
      q.includes('weak') ||
      q.includes('focus') ||
      q.includes('practice') ||
      q.includes('mistake') ||
      q.includes('wrong') ||
      q.includes('differently'))
  ) {
    const activeDomain = ctx.activeMentorContext?.learningDomain || 'SAT';
    if (ctx.activeMentorContext?.missedQuestionPrompt && (q.includes('mistake') || q.includes('wrong') || q.includes('differently'))) {
      return {
        expression: 'speaking',
        text: `Alternative ${activeDomain} Explanation for "${ctx.activeMentorContext.missedConceptTag ?? 'Missed Question'}":`,
        bullets: buildAlternativeTeachingBullets(ctx.activeMentorContext),
      };
    }
    const coach = getDomainCoachProfile(activeDomain);
    const domainWeak = Array.from(
      new Set(
        ctx.activities
          .filter((a) => a.recordType === 'assessment' && a.assessment?.domain === activeDomain)
          .flatMap((a) => a.assessment?.conceptsNeedingRevision ?? [])
      )
    ).slice(0, 3);
    return {
      expression: 'speaking',
      text: `${activeDomain} Preparation Guidance (${coach.roleLabel}):`,
      bullets: [
        `Why it matters: ${coach.whyItMatters}`,
        `Recommended next action: ${coach.nextStep}`,
        domainWeak.length > 0
          ? `Your flagged ${activeDomain} weak concepts: ${domainWeak.join(', ')}.`
          : `Use comparable group keys like "${coach.defaultGroupHint}" to track genuine ${activeDomain} score gains.`,
      ],
      action: {
        label: `Open ${activeDomain} Step-by-Step Course`,
        section: 'learning_intelligence',
        intent: {
          prepDomain: activeDomain as NavigationIntent['prepDomain'],
          openCourse: true,
        },
      },
    };
  }

  // 4. UNIVERSITY EXPLORER ANCHORED INTENTS (also handles generic "what should I do next?" while reviewing a university)
  if (
    q.includes('uni') ||
    q.includes('college') ||
    q.includes('mit') ||
    q.includes('cds') ||
    q.includes('eligib') ||
    q.includes('require') ||
    q.includes('missing') ||
    (section === 'university_explorer' && (q.includes('next') || q.includes('why') || q.includes('focus') || q.includes('what')))
  ) {
    const matched =
      ctx.universities.find(
        (u) => q.includes(u.name.toLowerCase()) || q.includes(u.id.replace('uni-', ''))
      ) ??
      (ctx.activeUniversityContext?.universityId
        ? ctx.universities.find((u) => u.id === ctx.activeUniversityContext!.universityId)
        : undefined) ??
      ctx.universities[0];
    const eval3 = matched
      ? evaluateUniversityPersonalAssessment({
          university: matched,
          profile: ctx.studentProfile,
          activities: ctx.activities,
          essays: ctx.essays,
          extracurriculars: ctx.extracurriculars,
          notes: ctx.universityNotes,
          opportunities: ctx.opportunities,
        })
      : null;

    return {
      expression: 'thinking',
      text: matched
        ? `Here is your honest evidence-based admissions guidance for ${matched.name} (never inventing admission probabilities):`
        : 'Open University Explorer to compare official profiles against your academic record.',
      bullets:
        matched && eval3
          ? [
              `Eligibility status: ${eval3.eligibilityStatus} · Readiness: ${eval3.readinessSummary}.`,
              eval3.requirementsMissing.length > 0
                ? `Missing criteria: ${eval3.requirementsMissing.slice(0, 3).map((m) => m.label).join(', ')}.`
                : 'No published checklist items are missing.',
              `Why it matters & next action: ${eval3.recommendedNextActions[0] ?? 'Verify official portal deadlines and submit verified documentation.'}`,
            ]
          : ['Record GPA, test scores, and research notes to unlock Level 3 comparisons.'],
      action: pageGuide.tips[0]?.action ?? {
        label: 'Open Level 3 Readiness',
        section: 'university_explorer',
        intent: { universityTab: 'level3', universityId: matched?.id },
      },
    };
  }

  // 5. EXPLICIT TEST-PREP / MISTAKE QUERIES (strictly matches the mentioned test/subject)
  if (
    q.includes('mistake') ||
    q.includes('wrong') ||
    q.includes('differently') ||
    q.includes('another way') ||
    q.includes('sat') ||
    q.includes('ielts') ||
    q.includes('toefl') ||
    q.includes('det') ||
    q.includes('german') ||
    q.includes('hsk') ||
    q.includes('math')
  ) {
    const requestedDomain: NavigationIntent['prepDomain'] = q.includes('math')
      ? 'Mathematics'
      : q.includes('ielts')
      ? 'IELTS'
      : q.includes('toefl')
      ? 'TOEFL'
      : q.includes('det')
      ? 'DET'
      : q.includes('german')
      ? 'German'
      : q.includes('hsk')
      ? 'HSK'
      : (ctx.activeMentorContext?.learningDomain as NavigationIntent['prepDomain']) || 'SAT';

    if (ctx.activeMentorContext?.missedQuestionPrompt) {
      return {
        expression: 'speaking',
        text: `Let’s approach "${ctx.activeMentorContext.missedConceptTag ?? 'that problem'}" using an alternative teaching method:`,
        bullets: buildAlternativeTeachingBullets(ctx.activeMentorContext),
      };
    }

    const coach = getDomainCoachProfile(requestedDomain || 'SAT');
    const domainWeak = Array.from(
      new Set(
        ctx.activities
          .filter((a) => a.recordType === 'assessment' && a.assessment?.domain === requestedDomain)
          .flatMap((a) => a.assessment?.conceptsNeedingRevision ?? [])
      )
    )[0];

    return {
      expression: 'thinking',
      text: domainWeak
        ? `Your scored ${requestedDomain} practice flagged "${domainWeak}". Here is why it matters and how to master it:`
        : `${requestedDomain} Preparation (${coach.roleLabel}):`,
      bullets: [
        `Why it matters: ${coach.whyItMatters}`,
        `Next action: ${coach.nextStep}`,
        'When you miss any question inside the step-by-step course, click "Ask Astra to Explain Differently" for a tailored alternative breakdown.',
      ],
      action: {
        label: `Open ${requestedDomain} Practice Course`,
        section: 'learning_intelligence',
        intent: { prepDomain: requestedDomain, openCourse: true },
      },
    };
  }

  if (q.includes('scholarship') || q.includes('aid') || q.includes('radar') || q.includes('opportunit') || q.includes('fund')) {
    return {
      expression: 'encouraging',
      text: ctx.activeMentorContext?.scholarshipName
        ? `Real funding check for "${ctx.activeMentorContext.scholarshipName}" (${ctx.activeMentorContext.scholarshipCountry ?? 'Global'}):`
        : `You currently track ${ctx.opportunities.length} opportunity/scholarship record(s) alongside 15 researched programs across Canada, Germany, China, USA, and Global:`,
      bullets: [
        ctx.activeMentorContext?.scholarshipCaution ??
          'Always verify tuition-only vs. living cost coverage, nomination deadlines, post-enrollment limits, and transfer exclusions.',
        'Never treat admission as automatic funding, and watch out for paid agencies or vague "fully funded" claims.',
        'Every missing scholarship requirement links straight to your Profile, Essay Studio, or Learning Academy.',
      ],
      action: {
        label: 'Open Scholarship & Aid Research',
        section: 'extracurricular_radar',
        intent: { radarTab: 'radar', scholarshipCountry: ctx.activeMentorContext?.scholarshipCountry ?? 'Canada' },
      },
    };
  }

  if (q.includes('space') || q.includes('earth') || q.includes('observatory') || q.includes('cosmos') || q.includes('lab')) {
    const expLogs = ctx.journals.filter((j) => j.section === 'exploration').length;
    const labLogs = ctx.journals.filter((j) => j.section === 'laboratory').length;
    return {
      expression: 'happy',
      text: 'Cosmos Legacy / UNIVERSE connects your Observatory exploration directly to your Exploration and Laboratory Journals:',
      bullets: [
        `Logged Exploration observations: ${expLogs} · Laboratory Research entries: ${labLogs}.`,
        'Switch between Earth Hub Observatory and Deep Space Finder to inspect catalog targets and record genuine observations.',
      ],
      action: {
        label: 'Enter Observatory',
        section: 'exploration_hub',
        intent: { observatoryMode: 'Earth Hub Observatory' },
      },
    };
  }

  if (q.includes('journal') || q.includes('book') || q.includes('shelf') || q.includes('library')) {
    const books = ctx.journals.filter((j) => j.section === 'ebook_library').length;
    return {
      expression: 'speaking',
      text: `Your archive preserves ${ctx.journals.length} entry(ies) across 6 separate journal identities (${books} E-Book records):`,
      bullets: [
        '1. Exploration · 2. Laboratory · 3. Student Personal · 4. Completion Records · 5. E-Book Library (5 country shelves) · 6. Custom Workspace.',
      ],
      action: {
        label: 'Open Six Journals',
        section: 'journals_library',
        intent: { journalSection: 'student_personal' },
      },
    };
  }

  if (q.includes('focus') || q.includes('timer') || q.includes('next') || q.includes('matrix') || q.includes('study')) {
    const matrixSummary = computeMatrixBreakdown(ctx.activities, ctx.matrixCategories, 'all');
    return {
      expression: 'encouraging',
      text: 'Here is your real focus & 19-Item Core Matrix status:',
      bullets: [
        `Verified completed work: ${ctx.progress.totalVerifiedActivities} record(s), ${ctx.progress.totalRecordedMinutes} min, ${ctx.progress.totalXp} XP.`,
        matrixSummary.recommendedNextFocus.length > 0
          ? `Suggested next focus: ${matrixSummary.recommendedNextFocus[0].label} (${matrixSummary.recommendedNextFocus[0].reason}).`
          : 'No unfinished planned tasks pending — start a clean Focus Timer session whenever ready.',
      ],
      action: {
        label: 'Open Focus World',
        section: 'focus_matrix',
        intent: { focusAnchor: 'timer' },
      },
    };
  }

  // Fallback: reinforce current page guidance clearly
  return {
    expression: 'speaking',
    text: pageGuide.greeting,
    bullets: [
      `Current page role: ${pageGuide.pageRole}.`,
      `Live vault snapshot: ${ctx.progress.totalVerifiedActivities} verified activity record(s), ${ctx.essays.filter((e) => !e.isTrashed).length} active essay(s), ${ctx.journals.length} journal entry(ies).`,
      'Try one of the contextual quick buttons below or ask about this page’s lessons, quizzes, essays, universities, scholarships, or next focus.',
    ],
    action: pageGuide.tips[0]?.action,
  };
}
