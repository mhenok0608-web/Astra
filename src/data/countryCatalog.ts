import { SourceAttributionType, UniversityCountry, VerificationStatus } from '../types/foundation';

export interface CountrySourceCitation {
  title: string;
  url: string;
  sourceType: SourceAttributionType;
  verifiedDate: string;
  applicationCycle: string;
  verificationStatus: VerificationStatus;
}

export interface CountryScholarshipChannel {
  name: string;
  coverage: string;
  deadline: string;
  officialUrl: string;
  verificationStatus: VerificationStatus;
}

export interface CountryOverviewReference {
  /** Primary tab group: USA, Canada, Germany, China, or Global */
  country: UniversityCountry;
  /** Exact country/region name displayed in Country Explorer and Expanded Directory */
  specificCountry: string;
  /** Short 2–3 letter country badge code (e.g. US, CA, DE, CN, UK, CH, SG) */
  isoCode: string;
  /** True for the 5 primary explorer tabs; false for countries in the Expandable Directory */
  isPrimaryTab: boolean;
  regionLabel: string;
  summary: string;
  csProgramsOverview: string;
  csUndergraduateStructure: string;
  languageRequirements: string;
  entranceRequirements: string;
  standardizedTestsSummary: string;
  internationalRoutes: string;
  firstYearAndTransferRoutes: string;
  costsOverview: {
    tuitionRange: string;
    livingCostEstimate: string;
    applicationFees: string;
    otherSignificantExpenses: string;
    verificationStatus: VerificationStatus;
  };
  deadlinesAndIntakes: {
    applicationDeadlines: string;
    scholarshipDeadlines: string;
    intakePeriods: string;
  };
  majorScholarships: string[];
  scholarshipChannels: CountryScholarshipChannel[];
  officialSources: CountrySourceCitation[];
  officialPortalUrl: string;
  verifiedDate: string;
  applicationCycle: string;
}

/**
 * PRIMARY 5 COUNTRY OVERVIEWS (USA, Canada, Germany, China, Global)
 * Note: "ALL" is computed dynamically in the UI by combining all 5 primary categories
 * without conflating "ALL" with the "Global" category.
 */
export const PRIMARY_COUNTRY_OVERVIEWS: CountryOverviewReference[] = [
  {
    country: 'USA',
    specificCountry: 'United States',
    isoCode: 'US',
    isPrimaryTab: true,
    regionLabel: 'North America',
    summary:
      'Holistic undergraduate admissions evaluating secondary coursework rigor, academic grades, essays, teacher/counselor recommendations, extracurricular impact, and institutional standardized testing policies.',
    csProgramsOverview:
      'B.S. / B.A. in Computer Science, Electrical Engineering & Computer Sciences (EECS), Artificial Intelligence, Software Engineering, Data Science, and Mathematics-CS joint majors.',
    csUndergraduateStructure:
      '4-year undergraduate degree combining general education, core CS theory/systems, technical electives, and flexible undergraduate research or double-major paths.',
    languageRequirements:
      'TOEFL iBT (typically 90–100+), IELTS Academic (typically 7.0+ with subscore checks), or Duolingo English Test (120–135+ where accepted). Waivers vary by medium of instruction.',
    entranceRequirements:
      'Secondary school transcript, Secondary School Report, 1–2 teacher recommendations, personal statement + institutional supplemental essays, and SAT/ACT where required.',
    standardizedTestsSummary:
      'SAT / ACT: Policy varies sharply by university (required at MIT, Harvard, Stanford, Cornell, Georgia Tech, UT Austin; test-optional at UIUC, UMich, CMU; test-free at UC Berkeley). AP / IB HL / A-Level exams strengthen rigor and may award credit.',
    internationalRoutes:
      'Direct first-year application via Common App, Coalition App, UC Application, or dedicated portals (e.g., MIT Portal), or 2-year transfer from an accredited university or US community college.',
    firstYearAndTransferRoutes:
      'First-year admission offers the broadest financial aid eligibility. International transfer is available at most universities, though credit evaluation occurs course-by-course via syllabi and top CS programs (e.g., MIT, Stanford, UIUC CS) have highly constrained transfer seats.',
    costsOverview: {
      tuitionRange: 'Public out-of-state ~$35,000–$58,000/yr; Private ~$60,000–$68,000/yr (before aid)',
      livingCostEstimate: '~$18,000–$26,000/yr (housing, dining, books, health insurance)',
      applicationFees: '$70–$90 per university (fee waivers available for eligible applicants)',
      otherSignificantExpenses: 'CSS Profile ($25 first school + $16/additional), SEVIS I-901 fee ($350), F-1 visa fee, mandatory student health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Early Action / Early Decision: Oct 15 – Nov 15; UC: Nov 30; Regular Decision: Jan 1 – Jan 15; Transfer: Feb 1 – Mar 15',
      scholarshipDeadlines: 'Priority merit deadlines often Nov 1 – Dec 1; CSS Profile / financial aid deadlines typically Nov 15 (Early) and Feb 1 – Feb 15 (Regular)',
      intakePeriods: 'Primary intake: Fall (August/September). Select universities offer Spring transfer intake.',
    },
    majorScholarships: [
      'Institutional need-based financial aid (need-blind & 100% demonstrated need for internationals at MIT, Harvard, Princeton, Yale, Amherst, Bowdoin, Dartmouth, Brown)',
      'Need-aware full-need institutional aid at selective private universities',
      'Competitive merit scholarships at select public and private research universities',
    ],
    scholarshipChannels: [
      {
        name: 'EducationUSA Financial Aid & Scholarship Directory',
        coverage: 'Official guidance on US need-based & merit funding channels',
        deadline: 'Varies by institution (typically Nov–Feb)',
        officialUrl: 'https://educationusa.state.gov/your-5-steps-us-study/finance-your-studies',
        verificationStatus: 'Verified',
      },
      {
        name: 'CSS Profile (College Board) for International Financial Aid',
        coverage: 'Primary financial aid application used by US private universities',
        deadline: 'Matches each university financial aid deadline',
        officialUrl: 'https://cssprofile.collegeboard.org/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'EducationUSA — U.S. Department of State Official Portal',
        url: 'https://educationusa.state.gov/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
      {
        title: 'Common Data Set Initiative (Section C7 Standards)',
        url: 'https://commondataset.org/',
        sourceType: 'cds',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://educationusa.state.gov/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Canada',
    specificCountry: 'Canada',
    isoCode: 'CA',
    isPrimaryTab: true,
    regionLabel: 'North America',
    summary:
      'Academically driven admissions emphasizing senior-year mathematics and overall averages, paired with supplemental applications for competitive CS and co-op programs.',
    csProgramsOverview:
      'Honours B.Sc. / B.Math / B.C.S. in Computer Science, Software Engineering (B.SE / B.Eng), Computer Engineering, Artificial Intelligence, and integrated Co-op degrees.',
    csUndergraduateStructure:
      '4-year Honours bachelor degree (or 4.5–5 years with paid Co-op work terms, notably at Waterloo, U of T Scarborough, SFU, and McMaster).',
    languageRequirements:
      'IELTS Academic (typically 6.5 overall, no band below 6.0), TOEFL iBT (typically 89–100+ with writing/speaking minimums), or Duolingo English Test (115–125+ where accepted; verify per school).',
    entranceRequirements:
      'Strong final two secondary years with Senior Calculus / Advanced Functions, plus supplemental written/video profiles for top CS tracks (e.g., Waterloo AIF, U of T CS Supplemental, UBC Personal Profile).',
    standardizedTestsSummary:
      'SAT/ACT generally only required for US-curriculum applicants (often optional); non-US applicants evaluated directly on IB, A-Level, or national diplomas. Math contests (Waterloo Euclid, CCC) strongly encouraged for Waterloo CS.',
    internationalRoutes:
      'Apply via OUAC (Ontario Universities Application Centre) for Ontario universities, EducationPlannerBC (BC), or direct provincial portals (McGill, Alberta).',
    firstYearAndTransferRoutes:
      'First-year direct entry or first-year stream admission (e.g., U of T CMP1, UBC Science Year 1 -> CS Year 2). International transfer is supported at most Canadian universities, though Waterloo CS and U of T St. George CS have very limited external transfer seats and strict syllabus review.',
    costsOverview: {
      tuitionRange: 'CAD $34,000–$68,000/yr depending on university and CS/Engineering fee tier',
      livingCostEstimate: 'CAD $18,000–$24,000/yr (note IRCC study permit proof-of-funds requirement)',
      applicationFees: 'CAD $120–$210 (OUAC international base + per-program supplemental fees)',
      otherSignificantExpenses: 'Provincial/university health coverage (UHIP/MSP), Canadian Study Permit & biometrics fees, PAL (Provincial Attestation Letter) process',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Early consideration: Nov 1 – Dec 1; Main Fall CS deadlines: Jan 15 – Feb 1 (some extend to Mar 1)',
      scholarshipDeadlines: 'Major full-ride nominations (Pearson, UBC International Scholars): Oct – Dec',
      intakePeriods: 'Primary intake: Fall (September). Select institutions (e.g., SFU, Alberta) offer Winter/Spring intakes.',
    },
    majorScholarships: [
      'Lester B. Pearson International Scholarship (University of Toronto — school nomination required)',
      'UBC International Scholars Program (need-and-merit full awards)',
      'University of Waterloo International Entrance & Mathematics Faculty Scholarships',
      'McGill Major Entrance Scholarships & Need-Based Entrance Bursaries',
    ],
    scholarshipChannels: [
      {
        name: 'EduCanada — Official Scholarships for International Students',
        coverage: 'Government portal indexing international awards & study rules',
        deadline: 'Varies by program (Oct–Feb)',
        officialUrl: 'https://www.educanada.ca/scholarships-bourses/index.aspx?lang=eng',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'EduCanada — Government of Canada Official Study Portal',
        url: 'https://www.educanada.ca/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
      {
        title: 'OUAC — Ontario Universities Application Centre',
        url: 'https://www.ouac.on.ca/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.educanada.ca/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Germany',
    specificCountry: 'Germany',
    isoCode: 'DE',
    isPrimaryTab: true,
    regionLabel: 'Central Europe',
    summary:
      'Rigorous public research universities (TU9 & Excellence Universities) offering low or zero tuition across most federal states, with strict secondary-credential equivalence (HZB) and mathematical depth.',
    csProgramsOverview:
      'B.Sc. Informatik (Computer Science), B.Sc. Information Engineering, B.Sc. Artificial Intelligence / Data Science, and B.Sc. Computer Engineering. Most public CS bachelors are German-taught, with select English-taught tracks (e.g., Saarland, TUM Heilbronn, Constructor).',
    csUndergraduateStructure:
      '3-year (6-semester, 180 ECTS) specialized bachelor degree focused immediately on discrete mathematics, algorithms, computer architecture, and formal methods.',
    languageRequirements:
      'German-taught programs: TestDaF (4x4), DSH-2, Goethe C2, or telc C1 Hochschule. English-taught tracks: IELTS 6.5+ or TOEFL iBT 88–95+.',
    entranceRequirements:
      'Recognized Hochschulzugangsberechtigung (HZB) verified via anabin / uni-assist VPD. If secondary diploma is not directly equivalent, applicants complete 1-year Studienkolleg (T-Kurs) + Feststellungsprüfung.',
    standardizedTestsSummary:
      'TestAS (Mathematics, Computer Science & Natural Sciences module) is recommended or bonus-weighted at several German universities (e.g., RWTH, TU Berlin). SAT/AP only used when establishing HZB equivalence for US high school diplomas; IB/A-Levels follow strict KMK subject rules.',
    internationalRoutes:
      'Direct admission via uni-assist / university portal if HZB is directly recognized; otherwise Studienkolleg T-Kurs pathway.',
    firstYearAndTransferRoutes:
      'Most international students enter Semester 1. Transferring into a higher semester (höheres Fachsemester) is possible only after individual ECTS module equivalence review by the examination board (Prüfungsausschuss) — credit transfer is conservative.',
    costsOverview: {
      tuitionRange: '€0/yr at most public universities (semester contribution €150–€350/sem); Baden-Württemberg €1,500/sem non-EU; TUM €2,000–€3,000/sem non-EU; Private €20,000/yr',
      livingCostEstimate: '€11,904/yr minimum blocked account (Sperrkonto) requirement for German student visa',
      applicationFees: 'uni-assist €75 first application + €30 each additional; direct university portals often €0',
      otherSignificantExpenses: 'Mandatory German student health insurance (~€125–€145/mo), blocked account setup fee, visa fee (€75), semester transit ticket',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Winter Semester: typically May 15 – July 15 (apply for uni-assist VPD 6–8 weeks earlier); Summer Semester (where offered): Nov 15 – Jan 15',
      scholarshipDeadlines: 'Deutschlandstipendium after enrollment; TUM waivers per semester; DAAD undergraduate awards limited (check country rules)',
      intakePeriods: 'Primary intake: Winter Semester (October). Select German-taught programs also admit in Summer Semester (April).',
    },
    majorScholarships: [
      'DAAD Scholarship Database (check nationality-specific undergraduate & Studienkolleg listings)',
      'Deutschlandstipendium (€300/month merit grant once enrolled)',
      'TUM International Tuition Fee Waivers (need & merit)',
      'German political/academic foundations (Studienstiftung, Heinrich Böll, Friedrich Ebert — check residency/language rules)',
    ],
    scholarshipChannels: [
      {
        name: 'DAAD Official Scholarship Database',
        coverage: 'Official German Academic Exchange Service funding search',
        deadline: 'Program-dependent',
        officialUrl: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/',
        verificationStatus: 'Verified',
      },
      {
        name: 'anabin / DAAD Admission Requirements Database',
        coverage: 'Check whether your high school diploma grants direct HZB or requires Studienkolleg',
        deadline: 'Check prior to uni-assist application',
        officialUrl: 'https://www.daad.de/en/studying-in-germany/requirements/admission-database/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'DAAD — Study in Germany Official Portal',
        url: 'https://www.daad.de/en/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
      {
        title: 'uni-assist — International Student Applications Germany',
        url: 'https://www.uni-assist.de/en/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.daad.de/en/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'China',
    specificCountry: 'China',
    isoCode: 'CN',
    isPrimaryTab: true,
    regionLabel: 'East Asia',
    summary:
      'Leading C9 League and Double First-Class universities offering globally competitive Computer Science, AI, and Engineering programs with dedicated international Application-Review admissions and government scholarships.',
    csProgramsOverview:
      'B.Eng. in Computer Science & Technology, Artificial Intelligence, Software Engineering, Computer Engineering (including English-taught joint institutes like ZJU-UIUC and SJTU Global College).',
    csUndergraduateStructure:
      '4-year B.Eng. / B.S. degree combining intensive calculus/linear algebra/physics foundations with systems, algorithms, AI labs, and senior capstone research.',
    languageRequirements:
      'Distinguished strictly by track: Chinese-taught CS programs require HSK Level 4–5 (often HSK 5 ≥180–210); English-taught engineering/CS tracks require IELTS (6.0–6.5+) or TOEFL iBT (80–90+) and do not require HSK for admission.',
    entranceRequirements:
      'Application-Review system (dossier + online academic interview): high school transcripts, standardized test scores (SAT/ACT/IB/A-Level/national exam), personal statement, 2 recommendation letters, and non-criminal/physical exam forms.',
    standardizedTestsSummary:
      'SAT, ACT, IB Diploma, A-Levels, or recognized national university entrance exams accepted by Tsinghua, PKU, ZJU, SJTU, Fudan, USTC; CSCA / institutional math interviews may apply.',
    internationalRoutes:
      'Apply directly via each university international admissions portal; simultaneously apply for CSC (Type A via Chinese Embassy or Type B via university) where eligible.',
    firstYearAndTransferRoutes:
      'International admissions strongly favor first-year entry. Direct international undergraduate credit transfer is rare and requires case-by-case departmental approval.',
    costsOverview: {
      tuitionRange: 'RMB 20,000–35,000/yr (~$2,800–$5,000/yr) for standard public CS; Joint English Institutes (e.g., ZJU-UIUC) RMB 100,000–160,000/yr',
      livingCostEstimate: 'RMB 25,000–50,000/yr (~$3,500–$7,000/yr depending on campus dorm vs off-campus in Beijing/Shanghai)',
      applicationFees: 'RMB 400–800 (~$55–$115) per university',
      otherSignificantExpenses: 'Mandatory comprehensive international student insurance (RMB 800/yr), X1 student visa & residence permit, physical examination',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Multi-batch rounds typically October – March (Tsinghua/PKU early batches start Oct–Dec; ZJU/SJTU/Fudan/USTC Dec–Mar)',
      scholarshipDeadlines: 'CSC Embassy Track (Type A): typically Jan – Mar; Municipal scholarships (Beijing/Shanghai): Feb – Apr',
      intakePeriods: 'Primary intake: Fall (September).',
    },
    majorScholarships: [
      'Chinese Government Scholarship (CSC — full tuition, dorm/accommodation stipend, living allowance, medical insurance)',
      'Beijing Government Scholarship & Shanghai Government Scholarship',
      'USTC Fellowship & C9 University Tuition Waivers',
    ],
    scholarshipChannels: [
      {
        name: 'Campus China — Official Chinese Government Scholarship (CSC) Portal',
        coverage: 'Full or partial government scholarships for international undergraduates',
        deadline: 'Varies by embassy/country (typically Jan–Mar)',
        officialUrl: 'https://www.campuschina.org/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in China (CSC / Campus China Official Portal)',
        url: 'https://www.campuschina.org/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.campuschina.org/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Global Destinations (Outside USA, Canada, Germany & China)',
    isoCode: 'GLB',
    isPrimaryTab: true,
    regionLabel: 'Europe, UK, Asia-Pacific & Middle East',
    summary:
      'High-caliber international CS destinations outside USA, Canada, Germany, and China—spanning the UK, Switzerland, Singapore, Netherlands, Australia, France, Ireland, Italy, Denmark, Sweden, South Korea, Malaysia, Hong Kong, Taiwan, Saudi Arabia, Japan, and Finland.',
    csProgramsOverview:
      '3-year and 4-year BSc/BEng/MEng programs in Computer Science, Informatics, AI, Data Science, and Computer Engineering—both English-taught and local-language pathways.',
    csUndergraduateStructure:
      'Highly subject-focused from Year 1 (3 years in UK/Netherlands/Switzerland/Australia/Sweden/Italy/Finland; 4 years in Singapore/Hong Kong/South Korea/Japan/Saudi Arabia/Taiwan/Scotland).',
    languageRequirements:
      'English-taught programs typically require IELTS 6.0–7.5 or TOEFL 80–110. Local-language routes require German C1 (ETH Zurich), French B2/C1 (EPFL), Italian B2 (Politecnico di Milano Italian tracks), or TOCFL/HSK (Taiwan Chinese tracks).',
    entranceRequirements:
      'Strongly credential- and math-driven: IB HL Mathematics, A-Level Mathematics/Further Mathematics, SAT/AP equivalents, plus subject entrance exams where published (Oxford MAT, Imperial TMUA, TU Delft CST, ETH Entrance Exam, Politecnico TOLC-I).',
    standardizedTestsSummary:
      'No single global test: UK uses UCAS + MAT/TMUA; Netherlands uses Numerus Fixus CST; Finland (Aalto) & Saudi Arabia (KFUPM) offer dedicated SAT admission tracks; Singapore & Hong Kong evaluate IB/A-Level/SAT/AP/National diplomas.',
    internationalRoutes:
      'National centralized portals (UCAS for UK, Studielink for Netherlands, UniversityAdmissions.se for Sweden, Studyinfo.fi for Finland) or direct university portals (ETH, EPFL, NUS, NTU, KAIST, HKUST, KFUPM).',
    firstYearAndTransferRoutes:
      'Most Global destinations strongly favor Year 1 entry because technical curricula begin immediately in Semester 1. Credit transfers (e.g., Year 2 entry in Australia/UK/Hong Kong) require detailed course syllabus matching and rarely preserve 100% of credits.',
    costsOverview: {
      tuitionRange: 'Ranges widely from subsidized/full-scholarship routes (KAIST, KFUPM, Italian DSU, Swiss public ~CHF 1,460–4,380/yr) to high international fees (UK £32k–£50k/yr, Australia AUD $48k–$58k/yr, Singapore/HK)',
      livingCostEstimate: '~$7,000/yr (Malaysia/Taiwan) to ~$22,000–$28,000/yr (Zurich/London/Sydney/Singapore)',
      applicationFees: '$0 (KAIST/Sweden EU) to $25–$120 per portal/institution',
      otherSignificantExpenses: 'National student visas, health surcharge (e.g., UK IHS, Australia OSHC), housing deposits',
      verificationStatus: 'Needs verification',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'UK Oxbridge: Oct 15; UK UCAS Equal Consideration & TU Delft/Sweden/Finland: Jan 15; Singapore/HK/Switzerland: Jan–Apr; Australia: Dual Feb & Jul intakes',
      scholarshipDeadlines: 'Often earlier than or simultaneous with admission (e.g., HKUST early round Nov, MEXT embassy spring, KFUPM SAT track window)',
      intakePeriods: 'Northern Hemisphere: Aug–Oct (Fall); Southern Hemisphere (Australia): Feb & Jul; Malaysia/Korea: Dual Spring & Fall.',
    },
    majorScholarships: [
      'KAIST International Undergraduate Scholarship (South Korea — full tuition + stipend)',
      'KFUPM SAT Track International Scholarship (Saudi Arabia — full funding)',
      'Singapore MOE Tuition Grant & ASEAN/Nanyang Scholarships',
      'MEXT Japanese Government Scholarship & Taiwan Scholarship',
      'Italian Regional DSU Need-Based Scholarships (Politecnico di Milano)',
    ],
    scholarshipChannels: [
      {
        name: 'UCAS — Official UK Admissions & Funding Guide',
        coverage: 'UK centralized portal for up to 5 undergraduate CS choices',
        deadline: 'Oct 15 (Oxford/Cambridge) / Late Jan (Main UCAS)',
        officialUrl: 'https://www.ucas.com/',
        verificationStatus: 'Verified',
      },
      {
        name: 'Study in Europe — European Commission Official Portal',
        coverage: 'Official national portals across Switzerland, Netherlands, France, Sweden, Denmark, Italy, Ireland & Finland',
        deadline: 'Varies by country (Jan–May)',
        officialUrl: 'https://education.ec.europa.eu/study-in-europe',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Europe — European Commission Portal',
        url: 'https://education.ec.europa.eu/study-in-europe',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
      {
        title: 'UCAS — UK Universities and Colleges Admissions Service',
        url: 'https://www.ucas.com/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://education.ec.europa.eu/study-in-europe',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
];

/**
 * EXPANDABLE DIRECTORY OF OTHER CREDIBLE CS DESTINATIONS (17 Countries)
 * Dynamically counted in UI — never invent a fixed number!
 */
export const EXPANDED_COUNTRY_OVERVIEWS: CountryOverviewReference[] = [
  {
    country: 'Global',
    specificCountry: 'United Kingdom',
    isoCode: 'UK',
    isPrimaryTab: false,
    regionLabel: 'Europe',
    summary:
      'Subject-intensive undergraduate CS programs administered through UCAS (up to 5 choices), emphasizing advanced mathematics grades and dedicated mathematical admissions tests at top institutions.',
    csProgramsOverview: 'BSc / BEng / MEng Computer Science, AI, Software Engineering, Mathematics & CS, Informatics (Scotland).',
    csUndergraduateStructure: '3-year BSc / 4-year integrated MEng in England/Wales/NI; 4-year Honours BSc in Scotland (e.g., Edinburgh).',
    languageRequirements: 'IELTS Academic 6.5–7.5 overall (subscores 6.0–7.0) or TOEFL iBT 90–110; DET accepted only at select UK institutions (verify per university).',
    entranceRequirements: 'A-Level Mathematics (often A* plus Further Mathematics recommended), IB HL Math AA (6–7), or AP Calculus BC + high GPA; plus UCAS Personal Statement and 1 academic reference.',
    standardizedTestsSummary: 'Oxford requires MAT; Imperial & Cambridge require TMUA. SAT/AP used for US diploma equivalency rather than universal requirement.',
    internationalRoutes: 'Apply online via UCAS (maximum 5 programs; cannot apply to both Oxford and Cambridge in the same cycle).',
    firstYearAndTransferRoutes: 'Standard entry is Year 1 (Year 2 direct entry occasionally available in Scotland with strong IB/A-Levels). External credit transfer is uncommon at selective UK CS departments.',
    costsOverview: {
      tuitionRange: '£28,000–£59,000/yr for international CS undergraduates (varies sharply by institution)',
      livingCostEstimate: '£13,000–£18,000/yr (£1,483/mo London visa maintenance baseline)',
      applicationFees: '£28.50 UCAS single fee covering up to 5 choices',
      otherSignificantExpenses: 'UK Student Visa fee + Immigration Health Surcharge (IHS £776/yr)',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Oxford/Cambridge: October 15; Main UCAS Equal Consideration: late January (typically Jan 14–29)',
      scholarshipDeadlines: 'Institutional scholarships typically close Feb – Apr after holding an offer',
      intakePeriods: 'Autumn (September/October).',
    },
    majorScholarships: [
      'Reach Oxford Scholarship (limited developing-country full awards)',
      'Edinburgh Global Undergraduate Mathematics / Informatics merit bursaries',
      'External home-country & Chevening-equivalent undergraduate foundations',
    ],
    scholarshipChannels: [
      {
        name: 'Study UK — British Council Official Portal',
        coverage: 'Official guide to UK degrees, visas, and international scholarships',
        deadline: 'Varies by university',
        officialUrl: 'https://study-uk.britishcouncil.org/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'UCAS Official Undergraduate Portal',
        url: 'https://www.ucas.com/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.ucas.com/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Australia',
    isoCode: 'AU',
    isPrimaryTab: false,
    regionLabel: 'Asia-Pacific',
    summary:
      'Group of Eight (Go8) public research universities offering flexible English-taught Computer Science, AI, and Software Engineering degrees with transparent published ATAR/IB/SAT cutoffs and dual annual intakes.',
    csProgramsOverview: 'BSc Computer Science, Bachelor of Computing & Software Systems, BEng Software Engineering, Data Science & AI.',
    csUndergraduateStructure: '3-year Bachelor of Science / Computer Science (optional 4th Honours year) or 4-year accredited Bachelor of Engineering (Software).',
    languageRequirements: 'IELTS Academic 6.5 overall (no band < 6.0) or TOEFL iBT 79–90; verify institution-specific DET acceptance.',
    entranceRequirements: 'Published minimum score conversions for IB Diploma, A-Levels, SAT, AP, or recognized national secondary certificates + Senior Mathematics prerequisite.',
    standardizedTestsSummary: 'SAT accepted directly alongside US high school diploma (published cutoffs, e.g., ~1250–1380+ depending on program); IB and A-Levels assessed via exact grade tables.',
    internationalRoutes: 'Direct university international portal or approved education agents; transparent conditional offers.',
    firstYearAndTransferRoutes: 'Both First-Year and Advanced Standing (Credit Transfer) are formally supported via syllabus-based credit mapping.',
    costsOverview: {
      tuitionRange: 'AUD $45,000–$58,000/yr at Group of Eight universities',
      livingCostEstimate: 'AUD $29,710/yr (Australian student visa financial capacity benchmark)',
      applicationFees: 'AUD $100–$150 per university',
      otherSignificantExpenses: 'Mandatory Overseas Student Health Cover (OSHC), Subclass 500 Student Visa fee',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Semester 1 (Feb): Oct – Nov; Semester 2 (Jul): Apr – May (UNSW runs 3 terms: Feb, May, Sep)',
      scholarshipDeadlines: 'Automatic merit consideration on admission at Melbourne & UNSW; separate full scholarships earlier',
      intakePeriods: 'Dual/Trimester intakes (February, May/July, September).',
    },
    majorScholarships: [
      'Melbourne International Undergraduate Scholarship (up to 100% tuition remission for top academics)',
      'UNSW International Scientia Coursework Scholarship',
    ],
    scholarshipChannels: [
      {
        name: 'Study Australia — Official Australian Government Portal',
        coverage: 'Official course search, scholarships, and visa requirements',
        deadline: 'Varies by intake',
        officialUrl: 'https://www.studyaustralia.gov.au/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study Australia — Australian Government Official Portal',
        url: 'https://www.studyaustralia.gov.au/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyaustralia.gov.au/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Switzerland',
    isoCode: 'CH',
    isPrimaryTab: false,
    regionLabel: 'Central Europe',
    summary:
      'Federal Institutes of Technology (ETH Zurich and EPFL) offer world-leading Computer Science education at comparatively low public tuition, governed by strict diploma equivalence and local-language (German or French) Bachelor instruction.',
    csProgramsOverview: 'BSc Computer Science (German at ETH; French at EPFL), Computational Science & Engineering, Data Science (Master follow-on).',
    csUndergraduateStructure: '3-year (180 ECTS) BSc featuring rigorous first-year qualifying exams (Basisprüfung / Propaedeutic year).',
    languageRequirements: 'ETH Zurich: Recognized German C1 certificate mandatory before enrollment. EPFL: French B2 recommended/required (C1 strongly advised) for BSc.',
    entranceRequirements: 'Strict country-by-country secondary diploma equivalence (Swiss Matura equivalent with specific math/science/language subjects) or ETH Entrance Exam / EPFL CMS preparatory year.',
    standardizedTestsSummary: 'SAT is NOT sufficient alone; US diplomas require specific AP exams (Calculus BC, Physics, Chemistry/Bio, Languages). IB & A-Levels have exact subject lists.',
    internationalRoutes: 'Direct online application to ETH Zurich or EPFL.',
    firstYearAndTransferRoutes: 'Standard entry is Semester 1. Transferring from foreign universities is strictly evaluated and rarely exempts students from first-year qualifying exams.',
    costsOverview: {
      tuitionRange: 'CHF ~1,460/yr base public tuition — note ETH Board approved 3x tuition increase (~CHF 4,380/yr) for new foreign students from Autumn 2025',
      livingCostEstimate: 'CHF 21,000–26,000/yr (Zurich/Lausanne high living costs)',
      applicationFees: 'CHF 150',
      otherSignificantExpenses: 'Mandatory Swiss health insurance (or approved exemption), residence permit fees',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'March 31 (with entrance exam) / April 30 (direct diploma admission)',
      scholarshipDeadlines: 'Limited Year 1 scholarships; ETH/EPFL social aid primarily available after passing Year 1 exams',
      intakePeriods: 'Autumn Semester (September) only.',
    },
    majorScholarships: [
      'ETH Zurich Need-Based Financial Aid (eligible from Year 2 after Basisprüfung)',
      'EPFL Social Scholarships (after Year 1)',
    ],
    scholarshipChannels: [
      {
        name: 'swissuniversities — Official Swiss Higher Education Portal',
        coverage: 'Official admission rules by country of diploma',
        deadline: 'March–April',
        officialUrl: 'https://www.swissuniversities.ch/en/topics/studying/admission-to-universities',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'swissuniversities — Official Swiss Admission Portal',
        url: 'https://www.swissuniversities.ch/en/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.swissuniversities.ch/en/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'France',
    isoCode: 'FR',
    isPrimaryTab: false,
    regionLabel: 'Western Europe',
    summary:
      'Distinct dual system of public universities (Licence) and elite Grandes Écoles (including École Polytechnique’s English-taught Bachelor of Science in Math & CS) with subsidized housing benefits (CAF).',
    csProgramsOverview: 'Bachelor of Science in Mathematics & Computer Science (English-taught at École Polytechnique), Licence Informatique (French-taught at public universities).',
    csUndergraduateStructure: '3-year (180 ECTS) Bachelor / Licence; elite Math & CS tracks lead seamlessly into MSc/Ingénieur degrees.',
    languageRequirements: 'English-taught Bachelor programs: IELTS 6.5+ or TOEFL iBT 90+. French-taught Licence programs: DELF B2 / DALF C1.',
    entranceRequirements: 'Strong mathematics grades, transcripts, academic recommendations, essays, and oral math interview (École Polytechnique). Public universities use Parcoursup / Études en France.',
    standardizedTestsSummary: 'IB HL Math AA, A-Level Math/Further Math, or AP Calculus BC strongly valued; SAT optional/supplementary.',
    internationalRoutes: 'Direct portal for École Polytechnique Bachelor; Campus France / Études en France for public universities.',
    firstYearAndTransferRoutes: 'Primarily Year 1 intake for specialized English-taught Bachelor degrees.',
    costsOverview: {
      tuitionRange: 'Public non-EU differentiated fee ~€2,850/yr; École Polytechnique Bachelor ~€19,200/yr non-EU (verify annual schedule)',
      livingCostEstimate: '€10,000–€14,000/yr (Paris/Palaiseau; students can apply for CAF housing assistance)',
      applicationFees: '€95 (École Polytechnique) / Campus France regional fee',
      otherSignificantExpenses: 'CVEC student life contribution (~€103/yr), long-stay student visa (VLS-TS)',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'École Polytechnique: 3 rounds (Nov, Jan, Mar); Études en France: typically Nov – Dec',
      scholarshipDeadlines: 'École Polytechnique tuition fee waivers & need-based scholarships applied with admission',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: [
      'École Polytechnique Need-Based Tuition Waivers & Women in Science Scholarships',
      'Campus France Bourses (Check embassy/country availability)',
    ],
    scholarshipChannels: [
      {
        name: 'Campus France — Official Higher Education Portal',
        coverage: 'Official catalog of English-taught degrees and national scholarships',
        deadline: 'Varies by program (Nov–Mar)',
        officialUrl: 'https://www.campusfrance.org/en',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Campus France Official Portal',
        url: 'https://www.campusfrance.org/en',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.campusfrance.org/en',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Ireland',
    isoCode: 'IE',
    isPrimaryTab: false,
    regionLabel: 'Western Europe',
    summary:
      'English-speaking EU technology hub hosting European headquarters of major computing companies, with direct international applications and 4-year Honours CS degrees.',
    csProgramsOverview: 'BA / BSc / MAI (Integrated Master) in Computer Science, Computer Science & Business, Software Engineering.',
    csUndergraduateStructure: '4-year Honours Bachelor (with optional 5th year integrated Master MAI at Trinity College Dublin and industry internships).',
    languageRequirements: 'IELTS Academic 6.5 (no band < 6.0), TOEFL iBT 90, or Duolingo English Test 120 (verify per institution).',
    entranceRequirements: 'Strong high school mathematics + overall grades (IB, A-Levels, SAT/AP, or recognized national certificate).',
    standardizedTestsSummary: 'US curriculum students typically submit SAT (e.g., 1300–1400+) or ACT + AP Calculus; IB/A-Level evaluated directly.',
    internationalRoutes: 'Non-EU international students apply directly to university portals (EU students apply via CAO).',
    firstYearAndTransferRoutes: 'First-year direct entry is standard; advanced entry (Year 2) evaluated case-by-case via accredited university transcripts.',
    costsOverview: {
      tuitionRange: '€22,000–€29,000/yr for non-EU CS undergraduates',
      livingCostEstimate: '€12,000–€17,000/yr (Dublin accommodation is competitive)',
      applicationFees: '€55–€65 per university',
      otherSignificantExpenses: 'Private medical insurance for visa, IRP registration fee (€300/yr)',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Priority round: Feb 1; Rolling / Final non-EU deadlines: May – June',
      scholarshipDeadlines: 'Global Excellence Scholarships: typically Feb – May',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: [
      'Trinity College Dublin Global Excellence Undergraduate Scholarships',
      'Government of Ireland International Education Scholarships (primarily final-year/postgrad — verify eligibility)',
    ],
    scholarshipChannels: [
      {
        name: 'Education in Ireland — Official Government Portal',
        coverage: 'Official Irish higher education & scholarship guidance',
        deadline: 'Feb–Jun',
        officialUrl: 'https://www.educationinireland.com/en/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Education in Ireland Official Portal',
        url: 'https://www.educationinireland.com/en/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.educationinireland.com/en/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Italy',
    isoCode: 'IT',
    isPrimaryTab: false,
    regionLabel: 'Southern Europe',
    summary:
      'Affordable public polytechnic and research universities offering income-adjusted tuition and regional need-based DSU scholarships (covering tuition, housing, and meals for eligible international students).',
    csProgramsOverview: 'B.Sc. Computer Science & Engineering, AI, Applied Computer Science (select English-taught programs at Politecnico di Milano, Sapienza, Bologna, Padova, Turin).',
    csUndergraduateStructure: '3-year Laurea (180 ECTS) with strong mathematics, physics, and engineering foundations.',
    languageRequirements: 'English-taught bachelors: IELTS 5.5–6.0+ or TOEFL iBT 78+. Italian-taught tracks: Italian B2.',
    entranceRequirements: '12 years of schooling (or foundation year if 11 years), Declaration of Value (DOV) / CIMEA, and national/institutional entrance test (TOL / TOLC-I / English TOLC-I / SAT substitution where accepted).',
    standardizedTestsSummary: 'English TOLC-I / TOL entrance exam is primary; Politecnico di Milano and several Italian public universities also accept SAT scores meeting published thresholds.',
    internationalRoutes: 'Pre-enrollment via Universitaly portal + direct university admission portal.',
    firstYearAndTransferRoutes: 'First-year entry via entrance test; credit recognition for transfers is evaluated strictly after enrollment.',
    costsOverview: {
      tuitionRange: '€156–€3,900/yr at public universities (often €0 with DSU scholarship)',
      livingCostEstimate: '€9,000–€14,000/yr (Milan higher; smaller university cities lower)',
      applicationFees: '€30–€50 (TOLC/entrance test fee)',
      otherSignificantExpenses: 'CIMEA / legalization fees, residence permit (Permesso di Soggiorno), health insurance',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Non-EU visa-requiring calls: typically Feb – May (Universitaly pre-enrollment closes Jun/Jul)',
      scholarshipDeadlines: 'Regional DSU scholarship calls: typically July – August (requires family income/asset docs translated & legalized)',
      intakePeriods: 'Autumn (September/October).',
    },
    majorScholarships: [
      'Regional DSU Scholarships (Lombardy/PoliMi, Lazio, Emilia-Romagna — full tuition waiver + stipend/meals/dorm based on family ISEE)',
      'Invest Your Talent in Italy (primarily Master — verify undergrad eligibility)',
    ],
    scholarshipChannels: [
      {
        name: 'Universitaly — Italian Ministry of University and Research',
        coverage: 'Official international pre-enrollment & English-taught program catalog',
        deadline: 'Spring–Summer',
        officialUrl: 'https://www.universitaly.it/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Universitaly Official Portal',
        url: 'https://www.universitaly.it/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.universitaly.it/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Netherlands',
    isoCode: 'NL',
    isPrimaryTab: false,
    regionLabel: 'Western Europe',
    summary:
      'Extensive selection of fully English-taught Computer Science & Engineering research degrees (WO universities like TU Delft, TU/e, UvA, Groningen) with centralized Studielink applications and selective Numerus Fixus exams.',
    csProgramsOverview: 'BSc Computer Science & Engineering (CSE), BSc Artificial Intelligence, BSc Data Science.',
    csUndergraduateStructure: '3-year (180 ECTS) research university BSc featuring a Binding Study Advice (BSA) credit requirement in Year 1.',
    languageRequirements: 'IELTS Academic 6.5 overall (min 6.0 per band) or TOEFL iBT 90 (min 21 per section).',
    entranceRequirements: 'VWO-equivalent secondary diploma (IB Diploma with Math AA HL, 3+ A-Levels including Math, or US HS + 4 APs including Calculus BC).',
    standardizedTestsSummary: 'Numerus Fixus programs (such as TU Delft CSE) run a mandatory online selection exam (CST — Math, Systematic Reasoning, Algorithmic Thinking). SAT alone is not equivalent to Dutch VWO.',
    internationalRoutes: 'Apply via Studielink + institutional portal (maximum 2 Numerus Fixus applications nationwide per year).',
    firstYearAndTransferRoutes: 'Standard entry is Year 1; Dutch WO research universities rarely grant full transfer standing from foreign institutions.',
    costsOverview: {
      tuitionRange: 'Non-EU/EEA statutory institutional fee ~€12,000–€17,500/yr (EU/EEA ~€2,530–€2,601/yr)',
      livingCostEstimate: '€13,500–€17,000/yr (note nationwide student housing shortage — start housing search early)',
      applicationFees: '€100 non-refundable assessment fee for non-Dutch diplomas',
      otherSignificantExpenses: 'IND residence permit fee (~€228), Dutch student health/liability insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Numerus Fixus (e.g., TU Delft CSE): strict January 15 deadline; Non-fixus programs: April 1 – May 1',
      scholarshipDeadlines: 'Limited undergraduate scholarships for non-EU students (check NL Scholarship / university portals by Feb–Apr)',
      intakePeriods: 'Autumn (September) only.',
    },
    majorScholarships: [
      'NL Scholarship (€5,000 first-year grant at participating institutions — verify undergraduate availability)',
      'Limited institutional merit grants (note TU Delft primarily funds Master scholarships)',
    ],
    scholarshipChannels: [
      {
        name: 'Study in NL — Nuffic Official Portal',
        coverage: 'Official database of English-taught Dutch degrees & diploma rules',
        deadline: 'Jan 15 (Fixus) / Apr–May',
        officialUrl: 'https://www.studyinnl.org/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in NL (Nuffic Official Portal)',
        url: 'https://www.studyinnl.org/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinnl.org/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Denmark',
    isoCode: 'DK',
    isPrimaryTab: false,
    regionLabel: 'Northern Europe',
    summary:
      'High-trust Nordic engineering & tech education featuring project-based learning (e.g., DTU General Engineering with Cyber/Software specialization), tuition-free for EU/EEA and moderate tuition for non-EU students.',
    csProgramsOverview: 'BSc General Engineering (English-taught at DTU), BSc Data Science (ITU Copenhagen), Danish-taught BSc Software Technology / Computer Science.',
    csUndergraduateStructure: '3-year (180 ECTS) BSc with intensive team engineering projects and seamless continuation to English-taught MSc.',
    languageRequirements: 'IELTS Academic 6.5 or TOEFL iBT 88 for English-taught programs; Studieprøven for Danish-taught tracks.',
    entranceRequirements: 'Upper secondary diploma equivalent to Danish Studentereksamen with strong Mathematics A, Physics B, and Chemistry/English prerequisites.',
    standardizedTestsSummary: 'Evaluated on secondary diploma GPA and exact math/physics hours/grades (IB, A-Levels, APs); no general SAT admission track.',
    internationalRoutes: 'Apply via optagelse.dk (Quota 2 for international qualifications).',
    firstYearAndTransferRoutes: 'Year 1 entry standard via Quota 2; credit transfer only assessed post-admission.',
    costsOverview: {
      tuitionRange: 'Non-EU/EEA ~€15,000/yr at DTU (EU/EEA €0)',
      livingCostEstimate: 'DKK 85,000–110,000/yr (~€11,500–€15,000/yr)',
      applicationFees: 'Typically DKK 750 (~€100) for non-EU applicants at select institutions',
      otherSignificantExpenses: 'Danish student residence permit processing fee',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Quota 2 (international applicants): strict March 15 (12:00 CET)',
      scholarshipDeadlines: 'Very limited Danish government undergraduate tuition waivers (mostly Master level — verify before relying)',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: [
      'Danish Government Scholarships (note: predominantly allocated to MSc programs — Needs verification for BSc)',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Denmark — Official Government Portal',
        coverage: 'Official Danish higher education, optagelse.dk rules & tuition guide',
        deadline: 'March 15 (Quota 2)',
        officialUrl: 'https://studyindenmark.dk/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Denmark Official Portal',
        url: 'https://studyindenmark.dk/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://studyindenmark.dk/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Sweden',
    isoCode: 'SE',
    isPrimaryTab: false,
    regionLabel: 'Northern Europe',
    summary:
      'Innovation-focused Nordic universities with a single centralized national application portal (UniversityAdmissions.se) and respected English-taught ICT and Computer Science bachelor programs (e.g., KTH, Gothenburg, Jönköping).',
    csProgramsOverview: 'BSc Information & Communication Technology (KTH), BSc Software Engineering & Management (Gothenburg), Swedish-taught Civilingenjör / CS.',
    csUndergraduateStructure: '3-year (180 ECTS) BSc focused on software engineering, networks, systems, and collaborative industry capstones.',
    languageRequirements: 'English 6 equivalent: IELTS Academic 6.5 (no section < 5.5) or TOEFL iBT 90 (min 20 writing).',
    entranceRequirements: 'Upper secondary diploma meeting Swedish general + specific Mathematics 3c/4 and Physics equivalents.',
    standardizedTestsSummary: 'Selection is strictly merit-rating based on high school GPA/diploma conversion (IB, A-Levels, national grades); SAT not used for national merit conversion.',
    internationalRoutes: 'Apply online via UniversityAdmissions.se (rank up to 8 bachelor programs in priority order).',
    firstYearAndTransferRoutes: 'Standard entry is Year 1; credit transfer evaluated by department after enrollment.',
    costsOverview: {
      tuitionRange: 'Non-EU/EEA SEK 145,000–170,000/yr (~$13,500–$16,000/yr); EU/EEA SEK 0',
      livingCostEstimate: 'SEK 125,000–135,000/yr (Migrationsverket living requirement ~SEK 10,584/month)',
      applicationFees: 'SEK 900 (~$85) single fee covering all applications on UniversityAdmissions.se',
      otherSignificantExpenses: 'Swedish residence permit fee (SEK 1,500)',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'International First Admission Round: mid-January (typically Jan 15); supporting documents Feb 1',
      scholarshipDeadlines: 'University tuition waivers: Jan – Feb (note SI Scholarships are Master-only)',
      intakePeriods: 'Autumn (late August / September).',
    },
    majorScholarships: [
      'University-specific undergraduate tuition waivers (limited; note Swedish Institute Scholarships are for Master’s)',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Sweden & UniversityAdmissions.se',
        coverage: 'Official centralized Swedish admissions portal',
        deadline: 'January 15',
        officialUrl: 'https://www.universityadmissions.se/intl/start',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'UniversityAdmissions.se Official Portal',
        url: 'https://www.universityadmissions.se/intl/start',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.universityadmissions.se/intl/start',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'South Korea',
    isoCode: 'KR',
    isPrimaryTab: false,
    regionLabel: 'East Asia',
    summary:
      'Powerhouse science & technology universities (notably KAIST, UNIST, POSTECH, Seoul National, Yonsei) offering English-taught CS/AI curricula and generous full scholarships including KAIST’s automatic international funding and GKS.',
    csProgramsOverview: 'B.S. Computer Science, School of Computing, AI, Electrical Engineering (KAIST offers 80%+ English instruction and major-free Year 1 exploration).',
    csUndergraduateStructure: '4-year B.S. degree with strong math/physics core, undergraduate research (URP), and industry semiconductor/AI labs.',
    languageRequirements: 'English-taught universities (KAIST): IELTS 6.5+, TOEFL iBT 83+, or TEPS/TOEIC. Korean-taught programs require TOPIK Level 3–4+.',
    entranceRequirements: 'High school transcript, school profile, essays, 1–2 teacher recommendations, honors/STEM awards, and standardized test scores.',
    standardizedTestsSummary: 'SAT, ACT, AP, IB, A-Levels, or national STEM olympiads strongly bolster applications (KAIST accepts SAT/ACT/IB/A-Level/AP).',
    internationalRoutes: 'Direct university international portals or Global Korea Scholarship (GKS) embassy/university track.',
    firstYearAndTransferRoutes: 'First-year intake is primary (KAIST has Early, Regular, and Late/Spring tracks); international transfer seats are scarce.',
    costsOverview: {
      tuitionRange: 'KAIST: full tuition waived under KAIST Scholarship (maintain GPA ≥2.7/4.3); National/Private Korean universities ~$4,000–$10,000/yr',
      livingCostEstimate: '~$5,000–$8,500/yr (campus dorms very affordable; KAIST provides monthly living stipend)',
      applicationFees: '$80 (KAIST)',
      otherSignificantExpenses: 'Korean National Health Insurance (NHIS), D-2 student visa',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'KAIST Fall: Early (Oct), Regular (Jan), Late (May); Spring intake: Sep; GKS Undergraduate: Sep – Oct (embassy)',
      scholarshipDeadlines: 'KAIST Scholarship automatically evaluated with admission; GKS opens Sep',
      intakePeriods: 'Fall (September) and Spring (March).',
    },
    majorScholarships: [
      'KAIST International Undergraduate Scholarship (full tuition for 8 semesters + monthly living allowance + health insurance)',
      'Global Korea Scholarship (GKS-U — full tuition, airfare, stipend, 1-year Korean language)',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Korea — Official NIIED / GKS Portal',
        coverage: 'Official South Korean government study & GKS scholarship portal',
        deadline: 'September–October (GKS-U)',
        officialUrl: 'https://www.studyinkorea.go.kr/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Korea (NIIED Official Portal)',
        url: 'https://www.studyinkorea.go.kr/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinkorea.go.kr/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Singapore',
    isoCode: 'SG',
    isPrimaryTab: false,
    regionLabel: 'Southeast Asia',
    summary:
      'Globally top-ranked English-taught Computer Science hubs (NUS & NTU) with rigorous quantitative standards, merit scholarships, and the Ministry of Education (MOE) Tuition Grant scheme (3-year Singapore work bond option).',
    csProgramsOverview: 'Bachelor of Computing (Honours) in Computer Science, AI, Information Security, Data Science & Analytics, Computer Engineering.',
    csUndergraduateStructure: '4-year Honours degree with mandatory industry internship/capstone and specialized focus areas (AI, Systems, Graphics, Algorithms).',
    languageRequirements: 'IELTS Academic 6.5 (writing 6.5 at NUS) or TOEFL iBT 90–92+ (waived for select English-medium curricula).',
    entranceRequirements: 'Exceptionally high grades in Mathematics and Sciences under IB Diploma, A-Levels, APs + SAT, or recognized national high school leaving exams.',
    standardizedTestsSummary: 'US diploma applicants typically require SAT (or ACT) + 3–5 AP scores (including Calculus BC); IB HL Math AA and A-Level Math assessed directly.',
    internationalRoutes: 'Direct online application to NUS and NTU international undergraduate admissions portals.',
    firstYearAndTransferRoutes: 'First-year admission is the standard route; external transfer spots for international CS applicants are extremely selective.',
    costsOverview: {
      tuitionRange: 'With MOE Tuition Grant: ~SGD $17,650–$18,550/yr (3-yr Singapore work bond); Full unsubsidized international fee ~SGD $39,000–$42,000/yr',
      livingCostEstimate: 'SGD $12,000–$16,000/yr (campus hall vs off-campus)',
      applicationFees: 'SGD $20–$30',
      otherSignificantExpenses: 'Student’s Pass (ICA), mandatory student health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Varies by qualification: typically October – February/March (e.g., IB/US/International qualifications Feb–Mar)',
      scholarshipDeadlines: 'ASEAN & Nanyang / Science & Technology Undergraduate Scholarships considered alongside admission',
      intakePeriods: 'Autumn (August) only.',
    },
    majorScholarships: [
      'Singapore MOE Tuition Grant (reduces tuition ~50%+ in exchange for 3-year work commitment in Singapore)',
      'NUS Science & Technology Undergraduate Scholarship (for Asian citizens)',
      'NTU Nanyang Scholarship & ASEAN Undergraduate Scholarship',
    ],
    scholarshipChannels: [
      {
        name: 'Singapore Ministry of Education — Tuition Grant Portal',
        coverage: 'Official tuition subsidy scheme for international undergraduates',
        deadline: 'Indicated during university admission application',
        officialUrl: 'https://www.moe.gov.sg/financial-matters/tuition-grant-scheme',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Singapore Ministry of Education (MOE) Official Portal',
        url: 'https://www.moe.gov.sg/post-secondary/admissions',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.moe.gov.sg/post-secondary/admissions',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Malaysia',
    isoCode: 'MY',
    isPrimaryTab: false,
    regionLabel: 'Southeast Asia',
    summary:
      'Accessible, English-taught public and international branch-campus CS degrees (led by Universiti Malaya) combining low tuition, low living costs, and recognized accreditation.',
    csProgramsOverview: 'Bachelor of Computer Science (Artificial Intelligence, Software Engineering, Data Science, Computer Systems & Networks).',
    csUndergraduateStructure: '3.5-year (7-semester) Honours bachelor degree including industrial training and final-year research project.',
    languageRequirements: 'IELTS Academic 5.5–6.0+ or TOEFL iBT 60–80+ (MUET/Cambridge equivalents accepted).',
    entranceRequirements: 'Recognized pre-university qualification (A-Levels, IB Diploma, STPM, SAT/AP, or national 12-year diploma) with strong Mathematics credit.',
    standardizedTestsSummary: 'SAT/ACT accepted for US high school curriculum equivalents; A-Levels and IB evaluated via direct grade cutoffs.',
    internationalRoutes: 'Direct university international portal + EMGS (Education Malaysia Global Services) Student Pass processing.',
    firstYearAndTransferRoutes: 'Both first-year and credit-transfer (subject to MQA credit limits, typically max 30%–50%) routes exist.',
    costsOverview: {
      tuitionRange: 'Public flagship (Universiti Malaya): ~MYR 65,000–75,000 total degree (~$4,000–$5,000/yr)',
      livingCostEstimate: 'MYR 18,000–28,000/yr (~$4,000–$6,200/yr)',
      applicationFees: 'MYR 300 (~$65)',
      otherSignificantExpenses: 'EMGS Visa Approval Letter (VAL) & medical screening fee',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'October Intake: typically Apr – Jul; March Intake: Nov – Jan',
      scholarshipDeadlines: 'Institutional partial merit waivers & external foundations vary by cycle',
      intakePeriods: 'Dual intakes: October (main) and March.',
    },
    majorScholarships: [
      'Universiti Malaya International Merit / Partial Fee Waivers (Needs verification per intake)',
      'External Commonwealth / regional foundation awards',
    ],
    scholarshipChannels: [
      {
        name: 'Education Malaysia Global Services (EMGS)',
        coverage: 'Official Malaysian international student portal & visa guide',
        deadline: 'Varies by intake',
        officialUrl: 'https://educationmalaysia.gov.my/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Education Malaysia Global Services (EMGS)',
        url: 'https://educationmalaysia.gov.my/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://educationmalaysia.gov.my/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Hong Kong',
    isoCode: 'HK',
    isPrimaryTab: false,
    regionLabel: 'East Asia',
    summary:
      'English-medium research universities (HKUST, HKU, CUHK) with internationally renowned AI/CS faculties, clear published merit scholarship thresholds, and strong global industry ties.',
    csProgramsOverview: 'BEng / BSc Computer Science, Computer Science & AI, Data Science & Technology, Engineering with Extended Major in AI.',
    csUndergraduateStructure: '4-year Honours undergraduate degree combining common core, major depth, and optional undergraduate research (UROP at HKUST).',
    languageRequirements: 'IELTS Academic 6.0–6.5 or TOEFL iBT 80–93 (waived for qualifying English-medium curricula).',
    entranceRequirements: 'Strong IB (typically 38–42+ for competitive CS), A-Levels (A*AA–3A*s), or SAT + AP exams + personal statement and academic reference.',
    standardizedTestsSummary: 'US curriculum students submit SAT/ACT + AP exams (Calculus BC, Physics/CS); IB and A-Levels have transparent published scholarship score tiers.',
    internationalRoutes: 'Direct Non-JUPAS international portal per university.',
    firstYearAndTransferRoutes: 'First-year entry is standard; Senior Year / Transfer entry available for accredited Associate/University students with high GPA.',
    costsOverview: {
      tuitionRange: 'HKD 170,000–218,000/yr (~$21,800–$28,000/yr before merit scholarships)',
      livingCostEstimate: 'HKD 55,000–85,000/yr (~$7,000–$11,000/yr)',
      applicationFees: 'HKD 450 (~$58)',
      otherSignificantExpenses: 'Hong Kong student visa sponsorship & hall lodging deposit',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Early Round: mid-November; Main Round: early January; Rolling/Late: up to June (space permitting)',
      scholarshipDeadlines: 'Automatically evaluated during Early & Main admission rounds (apply early for best merit funding)',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: [
      'HKUST Admissions Scholarships (up to Full Tuition + HKD 60,000/yr living allowance for top IB/A-Level/Olympiad scores)',
      'HKSAR Government Belt and Road Scholarship (nationality-specific full tuition)',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Hong Kong — Official Education Bureau Portal',
        coverage: 'Official Hong Kong university & scholarship information',
        deadline: 'Nov (Early) / Jan (Main)',
        officialUrl: 'https://www.studyinhongkong.edu.hk/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Hong Kong (Education Bureau Official Portal)',
        url: 'https://www.studyinhongkong.edu.hk/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinhongkong.edu.hk/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Taiwan',
    isoCode: 'TW',
    isPrimaryTab: false,
    regionLabel: 'East Asia',
    summary:
      'Semiconductor and computing leader anchored by National Taiwan University (NTU), offering low public tuition and Ministry of Education Taiwan Scholarships alongside Chinese- and select English-taught STEM tracks.',
    csProgramsOverview: 'B.S. Computer Science & Information Engineering (CSIE), Electrical Engineering, International English-taught engineering tracks.',
    csUndergraduateStructure: '4-year B.S. degree with strong algorithms, hardware/VLSI, and AI coursework.',
    languageRequirements: 'Chinese-taught CSIE: TOCFL Level 3–4 (or HSK equivalent per NTU rules) + English B2; English-taught programs: IELTS 6.0+ or TOEFL iBT 79+.',
    entranceRequirements: 'High school diploma, transcripts, study plan, 2 recommendation letters, language proof, and optional SAT/AP/IB/Olympiad scores.',
    standardizedTestsSummary: 'SAT, ACT, IB, A-Levels, and AP scores strengthen dossier review significantly for NTU CSIE.',
    internationalRoutes: 'Direct international student admission portal at each university.',
    firstYearAndTransferRoutes: 'First-year admission is primary; credit waiver for prior university courses reviewed after matriculation.',
    costsOverview: {
      tuitionRange: 'NTD 100,000–130,000/yr (~$3,200–$4,200/yr for public CS/Engineering)',
      livingCostEstimate: 'NTD 140,000–200,000/yr (~$4,500–$6,400/yr)',
      applicationFees: 'NTD 2,000 (~$65)',
      otherSignificantExpenses: 'National Health Insurance (NHI after 6 months), Alien Resident Certificate (ARC)',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'NTU International Undergraduate: 1st Round Oct – Dec; 2nd Round Jan – Feb',
      scholarshipDeadlines: 'MOE Taiwan Scholarship: typically Feb – Mar via Taiwan representative office; NTU Entrance Scholarship with admission',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: [
      'MOE Taiwan Scholarship (tuition contribution up to NTD 40,000/sem + monthly stipend NTD 15,000)',
      'NTU International Undergraduate Tuition Waiver & Stipend Awards',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Taiwan — Official MOE Portal',
        coverage: 'Official catalog of Taiwanese universities & MOE scholarships',
        deadline: 'Feb–Mar (MOE Scholarship)',
        officialUrl: 'https://www.studyintaiwan.org/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Taiwan (Ministry of Education Official Portal)',
        url: 'https://www.studyintaiwan.org/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyintaiwan.org/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Saudi Arabia',
    isoCode: 'SA',
    isPrimaryTab: false,
    regionLabel: 'Middle East',
    summary:
      'English-taught engineering and computing flagship King Fahd University of Petroleum & Minerals (KFUPM) offers a transparent SAT-based international admission track with full scholarships covering tuition, housing, and stipend.',
    csProgramsOverview: 'B.S. Computer Science, Software Engineering, Computer Engineering, Artificial Intelligence (English-taught).',
    csUndergraduateStructure: '4-year B.S. (or 4+1 orientation if math/English placement required) modeled on US engineering accreditation (ABET).',
    languageRequirements: 'English-taught instruction; SAT Reading/Writing + IELTS/TOEFL used for placement and exemption from preparatory English.',
    entranceRequirements: 'High school diploma with strong math/science grades + official SAT score (KFUPM SAT Track requires competitive SAT, historically 1350+ minimum cutoff — check annual threshold).',
    standardizedTestsSummary: 'SAT is the centerpiece for international applicants via the KFUPM SAT Track (no Qudrat/Tahsili required on international SAT track).',
    internationalRoutes: 'Direct KFUPM International SAT Track portal or Study in Saudi platform.',
    firstYearAndTransferRoutes: 'First-year SAT Track is the main international route; transfer opportunities for non-residents are very limited.',
    costsOverview: {
      tuitionRange: 'Full tuition scholarship provided to admitted KFUPM international scholarship students (verify current cycle terms)',
      livingCostEstimate: 'Campus housing & monthly stipend included for full-scholarship recipients',
      applicationFees: 'Verify per cycle (historically $0 / low portal fee — Needs verification)',
      otherSignificantExpenses: 'SAT official score report fee, visa medical checks',
      verificationStatus: 'Needs verification',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'KFUPM SAT Track windows typically open in January and/or May–June (check official calendar annually)',
      scholarshipDeadlines: 'Integrated with SAT Track admission application',
      intakePeriods: 'Fall (August/September).',
    },
    majorScholarships: [
      'KFUPM International Full Scholarship (tuition, campus housing, monthly stipend, textbooks, annual round-trip airfare — verify terms annually)',
      'Study in Saudi Government External Scholarships',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Saudi — Official Ministry of Education Portal',
        coverage: 'Official national portal for Saudi university admissions & scholarships',
        deadline: 'Varies by track',
        officialUrl: 'https://studyinsaudi.moe.gov.sa/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Saudi Official Portal',
        url: 'https://studyinsaudi.moe.gov.sa/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://studyinsaudi.moe.gov.sa/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Japan',
    isoCode: 'JP',
    isPrimaryTab: false,
    regionLabel: 'East Asia',
    summary:
      'World-class research universities offering affordable public tuition, MEXT Government Scholarships, and English-taught international bachelor tracks (e.g., UTokyo PEAK, Kyoto iUP, Tohoku FGL, Waseda, Keio).',
    csProgramsOverview: 'B.Eng / B.S. Computer Science, Information Science, Environmental/Data Sciences (English-taught tracks + Japanese-taught CS via MEXT/EJU).',
    csUndergraduateStructure: '4-year bachelor degree featuring liberal arts foundation (e.g., UTokyo Junior Division) followed by specialized laboratory research.',
    languageRequirements: 'English-taught tracks: IELTS 6.5–7.0 or TOEFL iBT 90–100. Japanese-taught national universities: EJU + JLPT N2/N1.',
    entranceRequirements: 'High school transcripts, standardized tests (SAT/ACT/IB/A-Level), essays, recommendations, and academic interview.',
    standardizedTestsSummary: 'SAT, ACT, IB Diploma, or A-Levels accepted for English-taught programs; EJU (Examination for Japanese University Admission) for Japanese-taught tracks.',
    internationalRoutes: 'Direct university English-track portal or MEXT Embassy Recommendation (includes 1-year Japanese prep).',
    firstYearAndTransferRoutes: 'Primarily first-year entry; credit transfer rarely used for undergraduate international tracks.',
    costsOverview: {
      tuitionRange: 'National universities ~JPY 535,800–642,960/yr (~$3,600–$4,400/yr) + one-time admission fee JPY 282,000',
      livingCostEstimate: 'JPY 1,200,000–1,600,000/yr (~$8,000–$11,000/yr)',
      applicationFees: 'JPY 17,000–35,000 (~$115–$230)',
      otherSignificantExpenses: 'National Health Insurance (NHI), visa & initial housing key money',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'English-taught tracks (e.g., UTokyo PEAK): typically Nov – Dec; MEXT Embassy Recommendation: Apr – Jun (year prior)',
      scholarshipDeadlines: 'MEXT Embassy track opens spring; JASSO & university tuition exemptions upon enrollment',
      intakePeriods: 'Autumn (September/October) for English tracks; April for Japanese tracks.',
    },
    majorScholarships: [
      'MEXT Japanese Government Undergraduate Scholarship (full tuition, airfare, JPY 117,000/mo stipend)',
      'UTokyo / National University Tuition Exemptions & JASSO stipends',
    ],
    scholarshipChannels: [
      {
        name: 'Study in Japan — Official JASSO Portal',
        coverage: 'Official catalog of English-taught Japanese degrees & MEXT scholarships',
        deadline: 'Varies by program (Apr–Dec)',
        officialUrl: 'https://www.studyinjapan.go.jp/en/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Japan (JASSO Official Portal)',
        url: 'https://www.studyinjapan.go.jp/en/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinjapan.go.jp/en/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Finland',
    isoCode: 'FI',
    isPrimaryTab: false,
    regionLabel: 'Northern Europe',
    summary:
      'Transparent, merit-based Nordic admissions via Studyinfo.fi, highlighted by Aalto University’s English-taught Bachelor’s Programme in Science and Technology (Data Science, Computational Engineering, Computer Engineering) with a direct SAT admission group.',
    csProgramsOverview: 'BSc Data Science, BSc Computer Engineering, BSc Computational Engineering (Aalto University — English-taught).',
    csUndergraduateStructure: '3-year (180 ECTS) BSc with automatic continuation right to a 2-year English-taught Master of Science (Technology).',
    languageRequirements: 'IELTS Academic 6.5 (writing 5.5+), TOEFL iBT 92, or qualifying SAT Evidence-Based Reading & Writing / IB English score.',
    entranceRequirements: 'Admission Group I: SAT score (Math + EBRW ranked competitively) OR Admission Group II: IB / EB / DIA / Finnish Matriculation grades.',
    standardizedTestsSummary: 'SAT is a primary transparent admission pathway for international applicants at Aalto University (verify annual published minimum/cutoff SAT scores — historically competitive ~1450+ for Data Science).',
    internationalRoutes: 'Centralized national application via Studyinfo.fi during January joint application window.',
    firstYearAndTransferRoutes: 'First-year intake via Studyinfo.fi; external transfer routes exist only in narrow Finnish-system cases.',
    costsOverview: {
      tuitionRange: 'Non-EU/EEA €12,000/yr for English BSc at Aalto (EU/EEA €0)',
      livingCostEstimate: '€9,600–€13,000/yr (Migri requires €800/month proof of funds)',
      applicationFees: '€100 national non-EU application fee (introduced for Studyinfo.fi 2025+)',
      otherSignificantExpenses: 'Finnish residence permit fee & student health insurance',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Joint International Application Window: early to mid-January (typically Jan 7 – Jan 22)',
      scholarshipDeadlines: 'Aalto University Scholarship (100% tuition waiver) applied directly inside the January Studyinfo form',
      intakePeriods: 'Autumn (September) only.',
    },
    majorScholarships: [
      'Aalto University Scholarship Programme (100% tuition fee waiver for top-ranked non-EU applicants)',
    ],
    scholarshipChannels: [
      {
        name: 'Studyinfo.fi — Official Finnish National Portal',
        coverage: 'Centralized admissions portal for all Finnish higher education degrees',
        deadline: 'Mid-January',
        officialUrl: 'https://opintopolku.fi/konfo/en/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Finland (Finnish National Agency for Education)',
        url: 'https://www.studyinfinland.fi/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinfinland.fi/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Ethiopia',
    isoCode: 'ET',
    isPrimaryTab: false,
    regionLabel: 'East Africa',
    summary:
      'English-medium public higher-education system led by Addis Ababa University (AAU), specialized science and technology universities (AASTU and ASTU), and regional institutes of technology (Bahir Dar, Hawassa, Jimma, Mekelle) offering Computer Science and Software Engineering degrees.',
    csProgramsOverview:
      'B.Sc. Computer Science, B.Sc. Software Engineering, B.Sc. Computer Science & Engineering, B.Sc. Electrical & Computer Engineering, and Information Systems.',
    csUndergraduateStructure:
      '4-year B.Sc. (Computer Science / IT / IS) or 5-year B.Sc. (Software & Computer Engineering) under Ethiopia’s harmonized national curriculum (with Freshman common year at most public universities).',
    languageRequirements:
      'English is the official medium of instruction across Ethiopian public universities; foreign applicants from non-English secondary systems verify English proof directly with the target university Registrar.',
    entranceRequirements:
      'Ethiopian Secondary School Leaving Certificate Examination (ESLCE) for domestic placement; AAU additionally administers its Undergraduate Admission Test (UAT), and AASTU/ASTU administer specialized STEM entrance exams. Foreign diplomas require authentication/equivalency from Ethiopia’s Education and Training Authority (ETA).',
    standardizedTestsSummary:
      'Domestic admissions rely on ESLCE plus institutional UAT (AAU) or Science & Technology entrance exams (AASTU/ASTU); SAT/ACT is not a standard national requirement.',
    internationalRoutes:
      'International / foreign applicants apply directly through each university’s Office of the Registrar with ETA-authenticated secondary credentials (self-sponsored or bilateral agreements).',
    firstYearAndTransferRoutes:
      'First-year entry is the standard pathway; inter-university transfers are restricted and subject to Senate Legislation.',
    costsOverview: {
      tuitionRange:
        'Ethiopian regular students use the public cost-sharing system; international / self-sponsored fee schedules vary by institution and are not uniformly published online — verify directly with each university Registrar',
      livingCostEstimate: 'Unknown / Not published as a standardized national international budget — verify city living costs independently',
      applicationFees: 'Unknown / Varies by university Registrar — verify per cycle',
      otherSignificantExpenses: 'ETA foreign credential authentication fee, student visa/residence permit for foreign nationals',
      verificationStatus: 'Needs verification',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Published annually by Ethiopia’s Ministry of Education and individual university Registrars (typically summer/early autumn ahead of the academic year)',
      scholarshipDeadlines: 'Bilateral government / African Union scholarships follow separate intergovernmental cycles',
      intakePeriods: 'Annual main academic intake typically begins September–October (verify each university calendar).',
    },
    majorScholarships: [
      'Ethiopian Government Public Cost-Sharing (for qualifying Ethiopian nationals in regular public tracks)',
      'Bilateral Intergovernmental & Regional Fellowships (verify active calls via Ministry of Education / African Union)',
    ],
    scholarshipChannels: [
      {
        name: 'Ministry of Education Ethiopia (MoE)',
        coverage: 'Official national higher-education policy, ESLCE placement & public university oversight',
        deadline: 'Annual national calendar',
        officialUrl: 'https://moe.gov.et/',
        verificationStatus: 'Verified',
      },
      {
        name: 'Addis Ababa University Registrar',
        coverage: 'Autonomous public flagship admission & UAT announcements',
        deadline: 'Published per cycle',
        officialUrl: 'https://www.aau.edu.et/offices/registrar/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Ministry of Education Ethiopia (MoE)',
        url: 'https://moe.gov.et/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
      {
        title: 'Addis Ababa University Official Portal',
        url: 'https://www.aau.edu.et/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://moe.gov.et/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'South Africa',
    isoCode: 'ZA',
    isPrimaryTab: false,
    regionLabel: 'Southern Africa',
    summary:
      'Home to Africa’s highest-ranked public research universities (UCT, Wits), offering English-taught B.Sc. Computer Science and Engineering degrees with transparent Admissions Point Score (APS/FPS) criteria.',
    csProgramsOverview: 'B.Sc. Computer Science, Computational & Applied Mathematics, B.Sc. (Eng) Electrical & Computer / Information Engineering.',
    csUndergraduateStructure: '3-year B.Sc. (plus optional 1-year Honours) or 4-year B.Sc. (Eng).',
    languageRequirements: 'IELTS 6.5–7.0 or TOEFL iBT 88–100 (or qualifying English-medium school leaving certificate).',
    entranceRequirements: 'Universities South Africa (USAf) matriculation exemption + strong Mathematics grades.',
    standardizedTestsSummary: 'Uses secondary qualification conversion (NSC/IB/A-Level/SAT+HS) and USAf exemption; check NBT requirement by residence.',
    internationalRoutes: 'Apply directly to each university online portal and obtain USAf foreign exemption.',
    firstYearAndTransferRoutes: 'First-year intake in February; upper-year transfer considered for accredited transcripts.',
    costsOverview: {
      tuitionRange: '~$5,000–$11,000/yr USD equivalent for non-SADC international B.Sc. students',
      livingCostEstimate: '~$4,500–$8,000/yr USD equivalent',
      applicationFees: 'ZAR 300–700 (~$16–$38)',
      otherSignificantExpenses: 'Mandatory South African medical aid & study visa',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'July 31 (UCT) to September 30 (Wits) for February entry',
      scholarshipDeadlines: 'Limited international undergraduate aid (verify Mastercard Foundation cycles separately)',
      intakePeriods: 'Single annual intake in February.',
    },
    majorScholarships: [
      'Mastercard Foundation Scholars Program (verify active undergraduate vs postgraduate eligibility per university)',
    ],
    scholarshipChannels: [
      {
        name: 'Universities South Africa (USAf) — Matriculation Board',
        coverage: 'Official foreign secondary qualification exemption portal',
        deadline: 'Apply before registration',
        officialUrl: 'https://mb.usaf.ac.za/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'USAf Matriculation Board',
        url: 'https://mb.usaf.ac.za/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://mb.usaf.ac.za/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Ghana',
    isoCode: 'GH',
    isPrimaryTab: false,
    regionLabel: 'West Africa',
    summary:
      'English-medium West African higher-education hub anchored in this directory by Ashesi University, known for rigorous B.Sc. Computer Science/Engineering and strong Mastercard Foundation Scholars financial aid.',
    csProgramsOverview: 'B.Sc. Computer Science, B.Sc. Computer Engineering, Management Information Systems.',
    csUndergraduateStructure: '4-year undergraduate B.Sc. integrating ethics, liberal arts core, and software/engineering capstones.',
    languageRequirements: 'English-medium instruction; English subject pass or IELTS/TOEFL for non-English secondary curricula.',
    entranceRequirements: 'Recognized national or international secondary certificate (WASSCE, IB, A-Levels, Ethiopian ESLCE, etc.) with strong Mathematics.',
    standardizedTestsSummary: 'SAT/ACT optional; evaluated holistically on transcripts, exams, essays, and recommendations.',
    internationalRoutes: 'Direct online application via university portal.',
    firstYearAndTransferRoutes: 'First-year and accredited university transfer routes available.',
    costsOverview: {
      tuitionRange: '~$9,500–$10,500/yr (Ashesi published tuition before need-based aid)',
      livingCostEstimate: '~$2,500–$4,000/yr campus housing & meals',
      applicationFees: '~$30–$40',
      otherSignificantExpenses: 'Student residence permit & health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Early Admissions ~March; Regular ~June',
      scholarshipDeadlines: 'Financial aid & Mastercard Foundation Scholars evaluated alongside admission',
      intakePeriods: 'Autumn (August/September).',
    },
    majorScholarships: [
      'Mastercard Foundation Scholars Program at Ashesi University (full tuition, housing, stipend)',
    ],
    scholarshipChannels: [
      {
        name: 'Ashesi University Financial Aid & Scholarships',
        coverage: 'Need-based aid & Mastercard Foundation Scholars Program',
        deadline: 'March (Early) / June (Regular)',
        officialUrl: 'https://www.ashesi.edu.gh/admissions/financial-aid.html',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Ashesi University Admissions',
        url: 'https://admissions.ashesi.edu.gh/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://admissions.ashesi.edu.gh/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Rwanda',
    isoCode: 'RW',
    isPrimaryTab: false,
    regionLabel: 'East Africa',
    summary:
      'Fast-growing East African tech and education hub featuring English-taught pan-African programs such as African Leadership University (ALU) Kigali’s B.Sc. (Hons) Software Engineering.',
    csProgramsOverview: 'B.Sc. (Hons) Software Engineering, Entrepreneurial Leadership.',
    csUndergraduateStructure: '3–4 year honours degree centered on applied software builds and internships.',
    languageRequirements: 'English-medium instruction.',
    entranceRequirements: 'Secondary certificate eligible for Rwanda Higher Education Council (HEC) equivalence with Mathematics readiness.',
    standardizedTestsSummary: 'SAT/ACT not required; internal online assessments + secondary credentials.',
    internationalRoutes: 'Direct online application via university portal + Rwanda student permit.',
    firstYearAndTransferRoutes: 'First-year intake standard (September / January).',
    costsOverview: {
      tuitionRange: '~$3,000/yr published standard tuition at ALU Rwanda',
      livingCostEstimate: '~$2,500–$4,500/yr in Kigali',
      applicationFees: 'Verify per intake',
      otherSignificantExpenses: 'HEC equivalence fee & Rwanda student permit',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Multiple rolling rounds ahead of September and January intakes',
      scholarshipDeadlines: 'Financial aid & partner scholarships reviewed per intake cycle',
      intakePeriods: 'September and January.',
    },
    majorScholarships: ['ALU Financial Aid & Partner Scholarships (verify active Mastercard Foundation cycles)'],
    scholarshipChannels: [
      {
        name: 'African Leadership University Admissions',
        coverage: 'Official ALU Kigali Software Engineering & financial aid portal',
        deadline: 'Rolling rounds',
        officialUrl: 'https://www.alueducation.com/admissions/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'African Leadership University',
        url: 'https://www.alueducation.com/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.alueducation.com/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Kenya',
    isoCode: 'KE',
    isPrimaryTab: false,
    regionLabel: 'East Africa',
    summary:
      'East African innovation hub featuring English-medium public universities led by the University of Nairobi, with accessible self-sponsored international B.Sc. Computer Science tracks.',
    csProgramsOverview: 'B.Sc. Computer Science, Mathematics & Computing, Electrical & Electronic Engineering.',
    csUndergraduateStructure: '4-year undergraduate B.Sc. degree.',
    languageRequirements: 'English-medium instruction.',
    entranceRequirements: 'KCSE or KNEC/KNQA-equated foreign secondary certificate with strong Mathematics and Physics.',
    standardizedTestsSummary: 'Credential-based admission (no SAT/ACT required).',
    internationalRoutes: 'Direct online application to university portal with KNQA/KNEC certificate equation.',
    firstYearAndTransferRoutes: 'First-year and credit-transfer routes available.',
    costsOverview: {
      tuitionRange: '~$3,000–$5,000/yr USD equivalent for international self-sponsored B.Sc. (verify per university)',
      livingCostEstimate: 'Unknown / Varies by Nairobi housing choice',
      applicationFees: 'KES 3,000–4,000 (~$25–$35)',
      otherSignificantExpenses: 'KNEC/KNQA equation fee & Kenya Student Pass',
      verificationStatus: 'Needs verification',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Typically closes July–August for September intake',
      scholarshipDeadlines: 'International students typically self-fund or use external fellowships',
      intakePeriods: 'September main intake.',
    },
    majorScholarships: ['External regional & home-country fellowships (public HELB is restricted to Kenyan citizens)'],
    scholarshipChannels: [
      {
        name: 'University of Nairobi Admissions',
        coverage: 'Official international undergraduate application portal',
        deadline: 'July–August',
        officialUrl: 'https://www.uonbi.ac.ke/admissions',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'University of Nairobi Official Portal',
        url: 'https://www.uonbi.ac.ke/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.uonbi.ac.ke/admissions',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'India',
    isoCode: 'IN',
    isPrimaryTab: false,
    regionLabel: 'South Asia',
    summary:
      'Major English-medium STEM ecosystem led by the Indian Institutes of Technology (IITs, e.g., IIT Bombay), admitting foreign nationals via the JEE (Advanced) Foreign Nationals supernumerary seat pathway.',
    csProgramsOverview: 'B.Tech. Computer Science and Engineering, Electrical Engineering, AI & Data Science.',
    csUndergraduateStructure: '4-year English-taught B.Tech. degree.',
    languageRequirements: 'English-medium instruction.',
    entranceRequirements: 'Class 12 / equivalent with Physics, Chemistry, and Mathematics + JEE (Advanced) qualification.',
    standardizedTestsSummary: 'JEE (Advanced) is strictly mandatory for IIT B.Tech. admission (SAT is not accepted at IITs; SAT is accepted at select non-IIT DASA institutes).',
    internationalRoutes: 'Register directly for JEE (Advanced) Foreign Nationals category via jeeadv.ac.in.',
    firstYearAndTransferRoutes: 'First-year intake only.',
    costsOverview: {
      tuitionRange: 'Verify current IIT foreign national fee schedule (~$4,000–$7,500/yr USD equivalent at IIT Bombay — Needs verification)',
      livingCostEstimate: '~$1,800–$3,000/yr campus hostel & mess',
      applicationFees: '~$100–$200 JEE (Advanced) foreign registration fee',
      otherSignificantExpenses: 'Indian student visa & health insurance',
      verificationStatus: 'Needs verification',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'JEE (Advanced) Foreign registration: April–May (exam May)',
      scholarshipDeadlines: 'Verify ICCR / Study in India rules (note IITs are generally excluded from ICCR)',
      intakePeriods: 'July/August.',
    },
    majorScholarships: ['Study in India / ICCR (verify exact participating institutes — IITs generally excluded)'],
    scholarshipChannels: [
      {
        name: 'JEE (Advanced) Official Portal',
        coverage: 'Official foreign nationals IIT B.Tech. examination portal',
        deadline: 'April–May',
        officialUrl: 'https://jeeadv.ac.in/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'JEE (Advanced) Official Portal',
        url: 'https://jeeadv.ac.in/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://jeeadv.ac.in/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Belgium',
    isoCode: 'BE',
    isPrimaryTab: false,
    regionLabel: 'Western Europe',
    summary:
      'Affordable Western European research universities led by KU Leuven, offering English-taught B.Sc. Engineering Technology (Electronics-ICT) alongside Dutch/French Computer Science tracks.',
    csProgramsOverview: 'B.Sc. Engineering Technology (English-taught), B.Sc. Informatica (Dutch).',
    csUndergraduateStructure: '3-year (180 ECTS) Bologna bachelor degree.',
    languageRequirements: 'IELTS 6.5 or TOEFL iBT 80+ for English-taught tracks.',
    entranceRequirements: 'Recognized secondary diploma + published Mathematics score proof (SAT Math / OMPT-D / IB / A-Level).',
    standardizedTestsSummary: 'SAT Math or OMPT-D accepted for math readiness on non-EEA diplomas.',
    internationalRoutes: 'Direct online application to university portal.',
    firstYearAndTransferRoutes: 'First-year September entry standard.',
    costsOverview: {
      tuitionRange: 'Non-EEA ~€7,150–€7,500/yr at KU Leuven (EEA ~€1,116/yr)',
      livingCostEstimate: '€11,000–€14,000/yr',
      applicationFees: '€90',
      otherSignificantExpenses: 'Belgian student visa & blocked solvency account',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'March 1 (non-EEA) / June 1 (EEA)',
      scholarshipDeadlines: 'Limited undergraduate non-EEA scholarships',
      intakePeriods: 'Autumn (September).',
    },
    majorScholarships: ['Limited institutional undergraduate grants (Flemish Master Mind is Master-only)'],
    scholarshipChannels: [
      {
        name: 'Study in Flanders — Official Portal',
        coverage: 'Official Flemish higher education directory',
        deadline: 'March 1 (non-EEA)',
        officialUrl: 'https://www.studyinflanders.be/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Flanders Official Portal',
        url: 'https://www.studyinflanders.be/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studyinflanders.be/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Poland',
    isoCode: 'PL',
    isPrimaryTab: false,
    regionLabel: 'Central Europe',
    summary:
      'Affordable EU higher education featuring world-class mathematics and competitive programming traditions at the University of Warsaw alongside growing English-taught technical programs.',
    csProgramsOverview: 'B.Sc. Computer Science (Polish-taught at UW MIMUW), Data Science & Economics tracks (English).',
    csUndergraduateStructure: '3-year (180 ECTS) B.Sc. or 3.5-year B.Eng.',
    languageRequirements: 'B2 in teaching language (Polish B2 or English IELTS 6.0+ / TOEFL 87+).',
    entranceRequirements: 'Apostilled/legalized secondary diploma with strong Mathematics grades.',
    standardizedTestsSummary: 'Points-based conversion of secondary Mathematics and Science exams via IRK.',
    internationalRoutes: 'Direct university online recruitment (IRK).',
    firstYearAndTransferRoutes: 'First-year October intake.',
    costsOverview: {
      tuitionRange: 'Non-EU ~€2,500–€4,500/yr at public universities',
      livingCostEstimate: '€6,500–€9,500/yr',
      applicationFees: 'PLN 85 (~€20)',
      otherSignificantExpenses: 'Polish national student visa & health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'June – early July (IRK main round)',
      scholarshipDeadlines: 'Verify NAWA Poland My First Choice / Banach eligibility by nationality & level',
      intakePeriods: 'October.',
    },
    majorScholarships: ['NAWA Polish Government Scholarships (verify undergraduate vs Master eligibility per call)'],
    scholarshipChannels: [
      {
        name: 'Study in Poland — Official NAWA Portal',
        coverage: 'Official Polish higher education & NAWA scholarship guide',
        deadline: 'Varies by call',
        officialUrl: 'https://study.gov.pl/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study in Poland (NAWA)',
        url: 'https://study.gov.pl/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://study.gov.pl/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'New Zealand',
    isoCode: 'NZ',
    isPrimaryTab: false,
    regionLabel: 'Oceania',
    summary:
      'English-medium public university system led by the University of Auckland, featuring transparent published qualification entry tables for Computer Science and Software Engineering.',
    csProgramsOverview: 'B.Sc. Computer Science, B.E. (Hons) Software Engineering, Computer Systems Engineering, Data Science.',
    csUndergraduateStructure: '3-year B.Sc. or 4-year B.E. (Hons).',
    languageRequirements: 'IELTS 6.0–6.5 or TOEFL iBT 80–90+.',
    entranceRequirements: 'Recognized international secondary qualification (IB, A-Levels, SAT+HS, or foundation) meeting guaranteed entry score.',
    standardizedTestsSummary: 'Published score tables per curriculum (IB/A-Level/SAT).',
    internationalRoutes: 'Direct university online portal.',
    firstYearAndTransferRoutes: 'First-year and credit-transfer routes available.',
    costsOverview: {
      tuitionRange: 'NZD $45,000–$55,000/yr (~$27,000–$33,000 USD/yr)',
      livingCostEstimate: 'NZD $20,000–$27,000/yr',
      applicationFees: 'NZD $0 at University of Auckland',
      otherSignificantExpenses: 'Student visa & mandatory health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Early December (February intake) / May (July intake)',
      scholarshipDeadlines: 'October (Sem 1) / April (Sem 2)',
      intakePeriods: 'February and July.',
    },
    majorScholarships: ['University of Auckland International Student Excellence Scholarship (up to NZD $10,000)'],
    scholarshipChannels: [
      {
        name: 'Study with New Zealand — Official Government Portal',
        coverage: 'Official New Zealand universities & scholarship search',
        deadline: 'Varies by university',
        officialUrl: 'https://www.studywithnewzealand.govt.nz/',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Study with New Zealand',
        url: 'https://www.studywithnewzealand.govt.nz/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www.studywithnewzealand.govt.nz/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Brazil',
    isoCode: 'BR',
    isPrimaryTab: false,
    regionLabel: 'Latin America',
    summary:
      'Public federal and state research universities (led by University of São Paulo — USP) charge BRL 0 ($0) tuition to both Brazilian and international undergraduates via FUVEST or the diplomatic PEC-G program.',
    csProgramsOverview: 'Bacharelado em Ciência da Computação, Engenharia de Computação, Ciência de Dados.',
    csUndergraduateStructure: '4-year Computer Science or 5-year Computer Engineering degree taught in Portuguese.',
    languageRequirements: 'Portuguese proficiency (Celpe-Bras for PEC-G; Portuguese exam for FUVEST).',
    entranceRequirements: 'Revalidated secondary diploma + FUVEST exam or PEC-G bilateral nomination.',
    standardizedTestsSummary: 'FUVEST national/state entrance exam in Portuguese (SAT not used).',
    internationalRoutes: 'FUVEST entrance exam or PEC-G via Brazilian Embassy.',
    firstYearAndTransferRoutes: 'First-year intake in February/March.',
    costsOverview: {
      tuitionRange: 'BRL 0 ($0 tuition at Brazilian public universities like USP)',
      livingCostEstimate: '~$5,500–$9,000/yr USD equivalent',
      applicationFees: 'FUVEST ~BRL 211 (~$40); PEC-G free',
      otherSignificantExpenses: 'Document revalidation & Brazilian student visa',
      verificationStatus: 'Verified',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'August–October (FUVEST) or mid-year (PEC-G)',
      scholarshipDeadlines: 'PEC-G coordinated via Brazilian Embassy',
      intakePeriods: 'February/March.',
    },
    majorScholarships: ['PEC-G Tuition-Free Bilateral Program (verify active partner country list)'],
    scholarshipChannels: [
      {
        name: 'PEC-G Official Program (Ministry of Foreign Affairs Brazil)',
        coverage: 'Tuition-free undergraduate placements at Brazilian public universities',
        deadline: 'Mid-year via Brazilian Embassy',
        officialUrl: 'https://www.gov.br/mre/pt-br/assuntos/cultura-e-educacao/temas-educacionais/programas-de-estudo-para-estrangeiros/pec-g',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'University of São Paulo Official Portal',
        url: 'https://www5.usp.br/english/',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://www5.usp.br/english/',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
  {
    country: 'Global',
    specificCountry: 'Mexico',
    isoCode: 'MX',
    isPrimaryTab: false,
    regionLabel: 'Latin America',
    summary:
      'Major Latin American engineering and tech hub highlighted by Tecnológico de Monterrey (ITESM), offering English-taught and bilingual B.S. Computer Science and Robotics degrees with merit scholarships.',
    csProgramsOverview: 'B.S. Computer Science and Technology (ITC), Data Science & Mathematics, Robotics.',
    csUndergraduateStructure: '4-year challenge-based bachelor degree.',
    languageRequirements: 'English B2+ (IELTS 6.0 / TOEFL 80) for English tracks or Spanish for Spanish tracks.',
    entranceRequirements: 'High school diploma + SAT/ACT or College Board PAA + personal essay.',
    standardizedTestsSummary: 'SAT/ACT accepted for international applicants.',
    internationalRoutes: 'Direct online university application.',
    firstYearAndTransferRoutes: 'First-year and credit revalidation routes available.',
    costsOverview: {
      tuitionRange: '~$14,000–$17,500/yr at Tecnológico de Monterrey (before merit scholarships)',
      livingCostEstimate: '~$6,000–$9,500/yr',
      applicationFees: '~$80–$95',
      otherSignificantExpenses: 'Mexican student residence visa & health insurance',
      verificationStatus: 'Annual update pending',
    },
    deadlinesAndIntakes: {
      applicationDeadlines: 'Rolling through May–June for August intake',
      scholarshipDeadlines: 'Apply early for Academic Talent Scholarships',
      intakePeriods: 'August and February.',
    },
    majorScholarships: ['Tecnológico de Monterrey Academic Talent Scholarships (partial tuition)'],
    scholarshipChannels: [
      {
        name: 'Tecnológico de Monterrey International Admissions',
        coverage: 'Official degree catalog & merit scholarships',
        deadline: 'Rolling',
        officialUrl: 'https://tec.mx/en/admissions',
        verificationStatus: 'Verified',
      },
    ],
    officialSources: [
      {
        title: 'Tecnológico de Monterrey',
        url: 'https://tec.mx/en',
        sourceType: 'official',
        verifiedDate: '2026-02-20',
        applicationCycle: '2025–2026 / 2026–2027',
        verificationStatus: 'Verified',
      },
    ],
    officialPortalUrl: 'https://tec.mx/en/admissions',
    verifiedDate: '2026-02-20',
    applicationCycle: '2025–2026 / 2026–2027',
  },
];

export const ALL_COUNTRY_OVERVIEWS: CountryOverviewReference[] = [
  ...PRIMARY_COUNTRY_OVERVIEWS,
  ...EXPANDED_COUNTRY_OVERVIEWS,
];
