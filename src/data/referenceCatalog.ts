import {
  MatrixCategoryItem,
  StudentAcademicProfile,
  UniversityCountry,
  UniversityProfile,
} from '../types/foundation';

/**
 * THE 19-ITEM CORE ACTIVITY MATRIX
 * Preserves all specified core study, admissions, project, exploration, and reflection categories.
 * Every label, color, and weekly target is user-editable in Settings without breaking linked records.
 */
export const DEFAULT_CORE_19_MATRIX: MatrixCategoryItem[] = [
  {
    id: 'm01',
    order: 1,
    label: 'My 12 Learning Hours',
    shortLabel: '12 Learning Hrs',
    description: 'Core daily deep academic study blocks toward personal 12-hour learning targets.',
    domain: 'Global Scholar',
    color: '#B56576',
    isCore19: true,
    weeklyTargetMinutes: 720,
  },
  {
    id: 'm02',
    order: 2,
    label: 'Mathematics Mastery',
    shortLabel: 'Mathematics',
    description: 'Calculus, linear algebra, discrete mathematics, proofs, and problem sets.',
    domain: 'Global Scholar',
    color: '#567B99',
    isCore19: true,
    weeklyTargetMinutes: 300,
  },
  {
    id: 'm03',
    order: 3,
    label: 'English Language & Literature',
    shortLabel: 'English',
    description: 'Academic reading comprehension, grammar mastery, rhetoric, and vocabulary building.',
    domain: 'Global Scholar',
    color: '#8168A8',
    isCore19: true,
    weeklyTargetMinutes: 240,
  },
  {
    id: 'm04',
    order: 4,
    label: 'SAT Practice & Drills',
    shortLabel: 'SAT Practice',
    description: 'Official SAT Math and Reading & Writing timed sections, error logs, and concept review.',
    domain: 'Global Scholar',
    color: '#6E75A8',
    isCore19: true,
    weeklyTargetMinutes: 240,
  },
  {
    id: 'm05',
    order: 5,
    label: 'IELTS & Duolingo English Test Prep',
    shortLabel: 'IELTS / DET',
    description: 'Academic English proficiency preparation for international admissions.',
    domain: 'Global Scholar',
    color: '#9B72AA',
    isCore19: true,
    weeklyTargetMinutes: 180,
  },
  {
    id: 'm06',
    order: 6,
    label: 'Essay Improvement & Preparation',
    shortLabel: 'Essay Studio',
    description: 'Drafting, revising, timed writing sessions, and structural critique in Essay Studio.',
    domain: 'Global Scholar',
    color: '#C47A8A',
    isCore19: true,
    weeklyTargetMinutes: 180,
  },
  {
    id: 'm07',
    order: 7,
    label: 'Project Milestones & Builds',
    shortLabel: 'Projects',
    description: 'Engineering, software, and research project deliverables with verifiable milestones.',
    domain: 'Cross-Domain',
    color: '#4E8082',
    isCore19: true,
    weeklyTargetMinutes: 240,
  },
  {
    id: 'm08',
    order: 8,
    label: 'Business & Entrepreneurship Lessons',
    shortLabel: 'Business',
    description: 'Economics, venture analysis, product strategy, and entrepreneurship learning.',
    domain: 'Global Scholar',
    color: '#B4795B',
    isCore19: true,
    weeklyTargetMinutes: 120,
  },
  {
    id: 'm09',
    order: 9,
    label: 'University Admissions Research',
    shortLabel: 'Uni Research',
    description: 'Documented research into university profiles, CDS Section C7, CS curricula, and deadlines.',
    domain: 'Global Scholar',
    color: '#5C826E',
    isCore19: true,
    weeklyTargetMinutes: 120,
  },
  {
    id: 'm10',
    order: 10,
    label: 'Scholarship & Financial Aid Research',
    shortLabel: 'Scholarships',
    description: 'Verified scholarship eligibility checks, nationality criteria, and funding timelines.',
    domain: 'Global Scholar',
    color: '#6F8F72',
    isCore19: true,
    weeklyTargetMinutes: 90,
  },
  {
    id: 'm11',
    order: 11,
    label: 'Recommendation Comparisons & Notes',
    shortLabel: 'Rec Notes',
    description: 'Teacher/mentor recommender preparation, brag sheets, and institutional letter policies.',
    domain: 'Global Scholar',
    color: '#8B9474',
    isCore19: true,
    weeklyTargetMinutes: 60,
  },
  {
    id: 'm12',
    order: 12,
    label: 'Textbook & Curriculum Progress',
    shortLabel: 'Textbooks',
    description: 'Structured chapters completed across textbooks and Personal E-Book Library shelves.',
    domain: 'Cross-Domain',
    color: '#A1856A',
    isCore19: true,
    weeklyTargetMinutes: 180,
  },
  {
    id: 'm13',
    order: 13,
    label: 'Deep Focus Sessions',
    shortLabel: 'Focus World',
    description: 'Verified timed deep-work blocks logged directly through Focus World.',
    domain: 'Cross-Domain',
    color: '#9E6B84',
    isCore19: true,
    weeklyTargetMinutes: 300,
  },
  {
    id: 'm14',
    order: 14,
    label: 'Extracurricular & Leadership Commitments',
    shortLabel: 'Extracurriculars',
    description: 'Documented weekly leadership, community, research, and team responsibilities.',
    domain: 'Global Scholar',
    color: '#BC8566',
    isCore19: true,
    weeklyTargetMinutes: 180,
  },
  {
    id: 'm15',
    order: 15,
    label: 'Earth Hub Observatory Studies',
    shortLabel: 'Earth Hub',
    description: 'Earth systems, orbital telemetry, climate, and geophysical observatory logs.',
    domain: 'Cosmos Legacy',
    color: '#4F7F96',
    isCore19: true,
    weeklyTargetMinutes: 90,
  },
  {
    id: 'm16',
    order: 16,
    label: 'Deep Space Finder & Astrophysics',
    shortLabel: 'Deep Space',
    description: 'Astronomical catalog targets, spectroscopy, cosmology, and deep-field exploration.',
    domain: 'Cosmos Legacy',
    color: '#61679E',
    isCore19: true,
    weeklyTargetMinutes: 90,
  },
  {
    id: 'm17',
    order: 17,
    label: 'Laboratory Research & Experiments',
    shortLabel: 'Lab Research',
    description: 'Structured scientific inquiries, hypotheses, experimental methods, and findings.',
    domain: 'Cosmos Legacy',
    color: '#527A6E',
    isCore19: true,
    weeklyTargetMinutes: 120,
  },
  {
    id: 'm18',
    order: 18,
    label: 'Completed Quests & Verified Challenges',
    shortLabel: 'Quests',
    description: 'Substantiated challenge completions backed by explicit recorded evidence.',
    domain: 'Cross-Domain',
    color: '#B58A4E',
    isCore19: true,
    weeklyTargetMinutes: 60,
  },
  {
    id: 'm19',
    order: 19,
    label: 'Personal Reflection, Streaks & XP Audit',
    shortLabel: 'Reflection & Audit',
    description: 'Daily journal reflections, missed-task audits, study streak reviews, and evidence verification.',
    domain: 'Cross-Domain',
    color: '#7E7185',
    isCore19: true,
    weeklyTargetMinutes: 60,
  },
];

export const DEFAULT_STUDENT_PROFILE: StudentAcademicProfile = {
  id: 'primary',
  displayName: '',
  nationality: '',
  countryOfStudy: '',
  educationalSystem: '',
  currentAcademicStatus: undefined,
  currentInstitution: '',
  currentProgramOrTrack: '',
  currentAcademicYear: '',
  secondarySchoolName: '',
  secondarySchoolLocation: '',
  secondaryGraduationYear: '',
  secondaryQualification: '',
  secondaryExamScore: '',
  secondaryEvidenceType: 'self_entered',
  secondaryDocumentRef: '',
  intendedMajor: 'Computer Science',
  targetEntryYear: '',
  curriculumType: '',
  reportedGpa: '',
  gpaScale: '4.0',
  gpaScaleSystem: 'ethiopian_university_4',
  gpaEvidenceType: 'self_entered',
  gpaVerified: false,
  satScore: null,
  satVerified: false,
  ieltsScore: null,
  ieltsVerified: false,
  detScore: null,
  detVerified: false,
  courses: [],
  gpaHistory: [],
  academicAwards: [],
  academicDocuments: [],
  testHistory: [],
  recommendersIdentified: 0,
  financialAidNeeded: true,
  updatedAt: new Date().toISOString(),
};

export {
  PRIMARY_COUNTRY_OVERVIEWS,
  EXPANDED_COUNTRY_OVERVIEWS,
  ALL_COUNTRY_OVERVIEWS,
  PRIMARY_COUNTRY_OVERVIEWS as COUNTRY_OVERVIEW_REFERENCES,
} from './countryCatalog';
export type { CountryOverviewReference } from './countryCatalog';

export { REFERENCE_UNIVERSITIES, normalizeUniversityCountry } from './universityCatalog';

/**
 * RANDOM WRITING PROMPTS FOR ESSAY STUDIO
 */
export interface WritingPromptTemplate {
  id: string;
  category: string;
  promptText: string;
  suggestedMinutes: number;
}

export const WRITING_PROMPTS: WritingPromptTemplate[] = [
  {
    id: 'wp-1',
    category: 'Personal Statement',
    promptText: 'Describe a specific technical, scientific, or personal question that unsettled an assumption you previously held. What concrete steps did you take to investigate it, and what changed in your thinking?',
    suggestedMinutes: 30,
  },
  {
    id: 'wp-2',
    category: 'Supplemental',
    promptText: 'Write about something you built, repaired, or systematically studied outside of classroom requirements. Focus on one concrete obstacle you faced and the evidence that guided your iteration.',
    suggestedMinutes: 20,
  },
  {
    id: 'wp-3',
    category: 'SAT / IELTS / DET Writing',
    promptText: 'Evaluate the trade-off between rapid technological deployment and empirical safety verification in public infrastructure. Support your position with clear reasoning and concrete examples.',
    suggestedMinutes: 25,
  },
  {
    id: 'wp-4',
    category: 'Academic Essay',
    promptText: 'Explain how a concept from mathematics or computer science helps model a natural phenomenon in Earth observation or astrophysics. Keep the argument precise and accessible.',
    suggestedMinutes: 35,
  },
  {
    id: 'wp-5',
    category: 'Reflection',
    promptText: 'Review a goal you planned this month that you did not complete as expected. Diagnose the root cause honestly without self-flattery, and define one verifiable adjustment for next week.',
    suggestedMinutes: 15,
  },
  {
    id: 'wp-6',
    category: 'Supplemental',
    promptText: 'How has your local environment or community shaped the problems you want to solve through Computer Science and scientific inquiry?',
    suggestedMinutes: 20,
  },
];

/**
 * COSMOS LEGACY / UNIVERSE — OBSERVATORY REFERENCE TARGETS
 * Visiting a target is NOT completed research; logging a genuine observation connects to Exploration Journal & Activity Records.
 */
export interface ObservatoryTarget {
  id: string;
  mode: 'Earth Hub Observatory' | 'Deep Space Finder';
  name: string;
  catalogId: string;
  coordinates: string;
  domainTopic: string;
  scientificSummary: string;
  inquiryPrompt: string;
}

export const OBSERVATORY_TARGETS: ObservatoryTarget[] = [
  {
    id: 'obs-earth-1',
    mode: 'Earth Hub Observatory',
    name: 'Atmospheric Limb & Tropospheric Aerosol Band',
    catalogId: 'LEO-LIMB-01',
    coordinates: 'LAT 28.57° N · LON 80.65° W · ALT 408 km',
    domainTopic: 'Atmospheric Optics & Rayleigh Scattering',
    scientificSummary: 'Low Earth Orbit terminator view illustrating short-wavelength Rayleigh scattering along the stratospheric boundary and cloud-top albedo contrast.',
    inquiryPrompt: 'Record an observation comparing terminator twilight scattering against cloud deck altitude or albedo modeling.',
  },
  {
    id: 'obs-earth-2',
    mode: 'Earth Hub Observatory',
    name: 'East African Rift Geothermal & Tectonic Corridor',
    catalogId: 'GEO-EAR-04',
    coordinates: 'LAT 8.98° N · LON 38.75° E · ALT 420 km',
    domainTopic: 'Plate Tectonics & Remote Sensing',
    scientificSummary: 'Divergent continental rift system providing measurable crustal deformation, volcanic basins, and hydrologic watershed dynamics visible from orbital multispectral sensors.',
    inquiryPrompt: 'Document remote sensing indices or geophysical questions relevant to rift valley hydrology or crustal motion.',
  },
  {
    id: 'obs-earth-3',
    mode: 'Earth Hub Observatory',
    name: 'Polar Cryosphere & Sea-Ice Extent Monitor',
    catalogId: 'CRYO-ARC-09',
    coordinates: 'LAT 78.22° N · LON 15.63° E · ALT 705 km',
    domainTopic: 'Climate Telemetry & Radiative Feedback',
    scientificSummary: 'Sun-synchronous orbital pass monitoring seasonal sea-ice albedo feedback and glacial mass balance telemetry.',
    inquiryPrompt: 'Log quantitative notes or literature references on ice-albedo feedback equations and satellite altimetry error bounds.',
  },
  {
    id: 'obs-space-1',
    mode: 'Deep Space Finder',
    name: 'Stephan’s Quintet Compact Galaxy Group',
    catalogId: 'HCG 92 / NGC 7317–7320',
    coordinates: 'RA 22h 35m 57.5s · DEC +33° 57′ 36″',
    domainTopic: 'Extragalactic Dynamics & Tidal Shockwaves',
    scientificSummary: 'Five visual galaxies (four gravitationally bound at ~290 million light-years) exhibiting intergalactic tidal tails and shock-heated gas.',
    inquiryPrompt: 'Record redshift differences between foreground NGC 7320 and the interacting quartet, or analyze tidal interaction timescales.',
  },
  {
    id: 'obs-space-2',
    mode: 'Deep Space Finder',
    name: 'SMACS 0723 Gravitational Lensing Cluster',
    catalogId: 'SMACS J0723.3-7327',
    coordinates: 'RA 07h 23m 19.5s · DEC −73° 27′ 15.6″',
    domainTopic: 'General Relativity & Deep-Field Cosmology',
    scientificSummary: 'Massive galaxy cluster at z ≈ 0.39 acting as a gravitational lens, magnifying background galaxies from the early universe.',
    inquiryPrompt: 'Calculate or note Einstein ring angular deflection factors and how lensing reveals dark matter halo distributions.',
  },
  {
    id: 'obs-space-3',
    mode: 'Deep Space Finder',
    name: 'TRAPPIST-1 Exoplanetary System',
    catalogId: '2MASS J23062928-0502285',
    coordinates: 'RA 23h 06m 29.3s · DEC −05° 02′ 28.6″',
    domainTopic: 'Transit Photometry & Habitability',
    scientificSummary: 'Ultra-cool M8V dwarf star hosting seven temperate Earth-sized terrestrial exoplanets discovered via transit photometry.',
    inquiryPrompt: 'Log transit depth calculations (ΔF ≈ (Rp/Rs)²) or atmospheric retention constraints around M-dwarf stars.',
  },
];
