/**
 * STAGE 5.4.2 — BUSINESS ACADEMY CURRICULUM, OPPORTUNITIES DIRECTORY & READING LIBRARY
 * Dedicated beginner-to-advanced Business Academy strictly separated from SAT/ACT/IELTS/TOEFL/German/Math exam prep.
 * Every pathway includes structured lessons, practical examples, interactive exercises, flashcards,
 * 2+ quizzes, a unit assessment, and connects cleanly to the cumulative Business Academy Final Test.
 */

export type BusinessPathwayId =
  | 'foundations'
  | 'entrepreneurship'
  | 'tech_digital'
  | 'finance_strategy'
  | 'opportunities_internships'
  | 'reading_library';

export type BusinessDifficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';

export interface BusinessMicroLesson {
  id: string;
  title: string;
  level: BusinessDifficulty;
  estimatedMinutes: number;
  conceptTag: string;
  coreIdea: string;
  explanation: string[];
  practicalExample: {
    scenario: string;
    breakdown: string;
    takeaway: string;
  };
  interactiveExercise: {
    prompt: string;
    hint: string;
    options: string[];
    correctIndex: number;
    feedbackCorrect: string;
    feedbackIncorrect: string;
  };
}

export interface BusinessFlashcard {
  id: string;
  front: string;
  back: string;
  conceptTag: string;
  level: BusinessDifficulty;
}

export interface BusinessQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  conceptTag: string;
  explanation: string;
  pathwayId?: BusinessPathwayId;
}

export interface BusinessQuizSet {
  id: string;
  title: string;
  kind: 'quiz_1' | 'quiz_2' | 'unit_assessment';
  description: string;
  comparableGroupKey: string;
  estimatedMinutes: number;
  questions: BusinessQuizQuestion[];
}

export interface BusinessPathway {
  id: BusinessPathwayId;
  number: string;
  title: string;
  shortTitle: string;
  level: BusinessDifficulty;
  tagline: string;
  overview: string;
  outcomes: string[];
  lessons: BusinessMicroLesson[];
  flashcards: BusinessFlashcard[];
  quizzes: BusinessQuizSet[]; // Always at least 2 quizzes + 1 unit assessment
}

export type OpportunityCategoryKind =
  | 'Actual Employment'
  | 'Internships'
  | 'Competitions'
  | 'Grants'
  | 'Prizes'
  | 'Freelance Opportunities'
  | 'Training Certificates';

export interface OpportunityCategoryGuide {
  kind: OpportunityCategoryKind;
  whatItIs: string;
  paymentReality: string;
  typicalEligibility: string;
  typicalCosts: string;
  keyConditions: string;
  scamRedFlags: string[];
}

export interface VerifiedBusinessOpportunity {
  id: string;
  title: string;
  provider: string;
  category: OpportunityCategoryKind;
  track:
    | 'Verified Internships'
    | 'Startup Programs'
    | 'Entrepreneurship Competitions'
    | 'Incubators & Accelerators'
    | 'Free Business Education'
    | 'Legitimate Paid Opportunities'
    | 'Student Entrepreneurship Programs';
  payment: string;
  eligibility: string;
  costs: string;
  conditions: string;
  scamCaution: string;
  officialUrl: string;
  typicalDeadline: string;
}

export interface BusinessLibraryResource {
  id: string;
  title: string;
  authorOrProvider: string;
  format: 'Book' | 'Free Website' | 'Open Course' | 'Practical Toolkit';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  cost: 'Free' | 'Paid / Library Borrow';
  whatItTeaches: string;
  bestForPathway: BusinessPathwayId;
  officialUrl: string;
}

export interface CustomGeneratedBusinessModule {
  id: string;
  title: string;
  pathwayId: BusinessPathwayId;
  sourceFileName: string;
  sourceKind: 'pdf' | 'text';
  createdAt: string;
  summary: string;
  lessons: BusinessMicroLesson[];
  flashcards: BusinessFlashcard[];
  quizQuestions: BusinessQuizQuestion[];
}

export interface BusinessSavedNote {
  id: string;
  pathwayId: BusinessPathwayId;
  title: string;
  content: string;
  resourceUrl?: string;
  createdAt: string;
}

/* ============================================================================
 * 1–6 CORE BUSINESS ACADEMY LEARNING PATHWAYS
 * ========================================================================== */

export const BUSINESS_PATHWAYS: BusinessPathway[] = [
  /* --------------------------------------------------------------------------
   * PATHWAY 1 — BUSINESS FOUNDATIONS
   * ------------------------------------------------------------------------ */
  {
    id: 'foundations',
    number: '01',
    title: 'Business Foundations',
    shortTitle: 'Foundations',
    level: 'Beginner',
    tagline: 'How value is created, exchanged, priced, and turned into sustainable profit.',
    overview:
      'Build rock-solid economic intuition from first principles: what makes a business work, how products differ from services, why customers pay, and how pricing, markets, and profit-and-loss statements actually function.',
    outcomes: [
      'Distinguish revenue, fixed vs. variable expenses, gross margin, and net profit.',
      'Analyze customer pain points, value propositions, and core business models.',
      'Apply supply-and-demand reasoning and value-based pricing to real scenarios.',
    ],
    lessons: [
      {
        id: 'fnd-l1',
        title: 'What Is a Business? Products vs. Services',
        level: 'Beginner',
        estimatedMinutes: 8,
        conceptTag: 'Value Creation & Products vs. Services',
        coreIdea:
          'A business is an organized system that solves a real problem for a specific customer and captures a share of the value it creates in a repeatable way.',
        explanation: [
          'Every legitimate business answers three core questions: Who has a problem? What solution relieves that problem? Why will customers pay more than it costs to deliver?',
          'Products are tangible or digital goods (a bicycle, a notebook, a mobile app download) that can be produced once or manufactured in batches and stored as inventory.',
          'Services are actions, expertise, or time performed for a customer (tutoring, web design, repair, logistics). Services usually have lower upfront inventory costs, while products scale more easily without adding proportional human hours.',
          'Many modern companies combine both—called productized services or hardware-plus-service bundles (for example, a solar home kit sold with monthly maintenance).',
        ],
        practicalExample: {
          scenario:
            'Two high school students want to earn income helping classmates prepare for science fairs.',
          breakdown:
            'Student A offers 1-on-1 poster design tutoring at $15/hour (a service: immediate cash, zero inventory, capped by personal hours). Student B builds a reusable $9 digital science-fair data-graphing template pack (a product: takes 12 hours upfront, then sells to 60 students without extra delivery time).',
          takeaway:
            'Services are faster to start with zero capital; products decouple revenue from personal hours once upfront creation costs are covered.',
        },
        interactiveExercise: {
          prompt:
            'A neighborhood shop repairs cracked phone screens for $55 per repair and also sells tempered glass protectors for $12 each. Which statement accurately classifies its operations?',
          hint: 'Separate labor/expertise performed per customer from physical inventory bought and resold.',
          options: [
            'Both screen repair and glass protectors are pure services.',
            'Screen repair is a service; tempered glass protectors are physical products.',
            'Screen repair is a product; glass protectors are a subscription.',
            'Neither counts as a business because both happen in a local shop.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Repairing a screen applies skilled labor per job (service), while the glass protector is a stocked tangible item (product). Combining both increases average order value.',
          feedbackIncorrect:
            'Look closely at what can be stocked on a shelf versus what requires live technician labor per customer. Glass protectors are physical products; repair labor is a service.',
        },
      },
      {
        id: 'fnd-l2',
        title: 'Customers, Problems & Business Models',
        level: 'Beginner',
        estimatedMinutes: 10,
        conceptTag: 'Customer Problems & Business Models',
        coreIdea:
          'Customers do not buy features—they pay to solve an urgent problem or achieve a desired outcome. A business model describes how value is created, delivered, and monetized.',
        explanation: [
          'Distinguish between a user (who uses the product) and a customer/buyer (who pays). In student EdTech, the student may be the user while a parent or school district is the paying customer.',
          'Core business models include: Direct Sales (one-time purchase), Subscription (recurring fee for ongoing access), Freemium (free base tier + paid power features), Marketplace Commission (percentage fee on transactions), and Advertising (attention monetized by sponsors).',
          'A strong business model matches how customers prefer to pay with predictable cash flow and manageable delivery costs.',
        ],
        practicalExample: {
          scenario:
            'A local community bookstore struggles with seasonal dips when textbook orders slow down.',
          breakdown:
            'Instead of relying purely on one-time book sales (Direct Sales), the store launches a $18/month "Curated Science & Classics Club" (Subscription) with a monthly book plus a reading discussion evening.',
          takeaway:
            'Shifting even 25% of revenue into a recurring subscription stabilizes cash flow across quiet months.',
        },
        interactiveExercise: {
          prompt:
            'An online platform lets independent language tutors list classes and keeps a 12% fee on each booked lesson. Which business model is this?',
          hint: 'Notice the platform connects two sides (tutors and learners) and takes a percentage per transaction.',
          options: [
            'Direct manufacturing sales',
            'Hardware leasing',
            'Marketplace commission model',
            'Pure advertising model',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Connecting buyers and sellers while taking a percentage take-rate per completed booking is a classic marketplace commission model.',
          feedbackIncorrect:
            'Because the platform does not manufacture goods or sell ad space, and instead earns a 12% cut on transactions between tutors and students, it is a marketplace commission model.',
        },
      },
      {
        id: 'fnd-l3',
        title: 'Revenue, Expenses, Profit & Loss',
        level: 'Beginner',
        estimatedMinutes: 10,
        conceptTag: 'Revenue, Expenses & Profit/Loss',
        coreIdea:
          'Revenue is total sales coming in—NOT profit. Profit is what remains only after every variable and fixed expense is subtracted.',
        explanation: [
          'Revenue (Top Line) = Price × Units Sold. High revenue can still hide a losing business if expenses exceed sales.',
          'Cost of Goods Sold (COGS) / Variable Expenses rise with every unit sold (ingredients, packaging, payment processing fees, shipping).',
          'Gross Profit = Revenue − COGS. Gross Margin (%) = (Gross Profit ÷ Revenue) × 100.',
          'Fixed Expenses (Operating Expenses / OpEx) stay roughly the same each month regardless of sales volume (rent, software tools, insurance, core salaries).',
          'Net Profit (Bottom Line) = Gross Profit − Fixed Expenses − Taxes. If Net Profit is negative, the business has a Net Loss.',
        ],
        practicalExample: {
          scenario:
            'A student-run iced-tea stand sells 200 cups at $3.00 each during a weekend fair.',
          breakdown:
            'Revenue = 200 × $3 = $600. Variable costs (tea, cups, ice, lemons) = $0.90 × 200 = $180 → Gross Profit = $420 (70% gross margin). Fixed booth permit + ice cooler rental = $150. Net Profit = $420 − $150 = $270.',
          takeaway:
            'Always compute Net Profit after BOTH per-unit variable costs and fixed setup expenses before claiming a venture is profitable.',
        },
        interactiveExercise: {
          prompt:
            'A small notebook brand sells 100 notebooks at $12 each. Printing & shipping cost $5 per notebook, and monthly website + design software costs $400. What is the Net Profit?',
          hint: 'Calculate Revenue − (100 × $5 variable cost) − $400 fixed cost.',
          options: ['$1,200', '$700', '$300', '−$100 (Net Loss)'],
          correctIndex: 2,
          feedbackCorrect:
            'Spot on! Revenue is $1,200. Subtract $500 variable printing/shipping → $700 Gross Profit. Subtract $400 fixed software cost → $300 Net Profit.',
          feedbackIncorrect:
            'Walk step by step: Revenue = 100 × $12 = $1,200. Variable costs = 100 × $5 = $500. Fixed costs = $400. Net Profit = $1,200 − $500 − $400 = $300.',
        },
      },
      {
        id: 'fnd-l4',
        title: 'Markets, Competition, Supply & Demand',
        level: 'Beginner',
        estimatedMinutes: 10,
        conceptTag: 'Markets, Supply & Demand',
        coreIdea:
          'Prices and sales volume emerge from the balance between customer demand, available supply, and how easily buyers can switch to competitors.',
        explanation: [
          'A market is the group of active and potential buyers and sellers for a specific category of solution.',
          'Law of Demand: When price drops (all else equal), more customers are willing to buy; when price rises, fewer buy. Law of Supply: Higher prices incentivize producers to supply more.',
          'Direct competitors offer the same solution (e.g., two nearby coffee shops). Indirect competitors solve the same customer need in a different way (e.g., home espresso machines or canned cold brew).',
          'Competitive advantage ("moat") explains why customers choose you instead of a cheaper copycat: stronger quality, faster delivery, trusted brand, unique technology, or lower cost structure.',
        ],
        practicalExample: {
          scenario:
            'During graduation week, demand for local photographers spikes 4× while only 10 experienced photographers exist in town.',
          breakdown:
            'Because supply is fixed in the short run and demand surges, equilibrium prices rise and early booking slots sell out first. Photographers who differentiate with guaranteed 24-hour edited galleries command premium pricing even after peak week.',
          takeaway:
            'Competing purely on the lowest price erodes margins; competing on reliable differentiation protects profitability.',
        },
        interactiveExercise: {
          prompt:
            'A sudden shortage of semiconductor chips reduces the supply of laptops while back-to-school student demand rises sharply. What typically happens to laptop prices in the short term?',
          hint: 'Fewer units available + more buyers competing for them.',
          options: [
            'Prices fall sharply because students have budgets.',
            'Prices rise and wait times lengthen until supply recovers.',
            'Supply automatically doubles overnight.',
            'Competition disappears permanently.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exactly right! Higher demand paired with constrained supply pushes short-term prices upward and creates stock shortages until production expands.',
          feedbackIncorrect:
            'When supply drops and demand increases simultaneously, buyers compete for scarce inventory, pushing prices up rather than down.',
        },
      },
      {
        id: 'fnd-l5',
        title: 'Pricing & Value Creation',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Pricing & Value Creation',
        coreIdea:
          'Effective pricing is anchored to the value delivered to the customer—not merely your production cost plus a small markup.',
        explanation: [
          'Three primary pricing strategies: (1) Cost-Plus Pricing (cost + fixed margin—simple, but often leaves value on the table); (2) Competitor-Based Pricing (matching market norms); (3) Value-Based Pricing (charging based on measurable time saved, revenue gained, or risk avoided by the customer).',
          'Unit Economics check: Price must cover variable costs with enough contribution margin left over to pay fixed costs and fund growth.',
          'Price elasticity measures how sensitive buyers are to price changes. Essentials or unique mission-critical tools are inelastic; commodity goods with many substitutes are elastic.',
        ],
        practicalExample: {
          scenario:
            'A freelance developer writes an inventory script in 6 hours that saves a small warehouse 15 hours of manual work every week ($300/week saved).',
          breakdown:
            'Under hourly cost-plus pricing ($25/hr), the developer earns only $150. Under value-based pricing (charging $900—just 3 weeks of the client’s savings), the warehouse earns a huge return in month one and the developer earns 6× more.',
          takeaway:
            'Always quantify the customer’s economic or time benefit before setting a price.',
        },
        interactiveExercise: {
          prompt:
            'If a product costs $8 to produce and you price it at $10 purely by adding 25% markup without checking that customers save $60 using it, which pricing method are you using?',
          hint: 'The price was determined strictly from your own production cost + a fixed percentage.',
          options: [
            'Value-based pricing',
            'Cost-plus pricing',
            'Auction pricing',
            'Loss-leader pricing',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! Setting price as Cost + fixed markup ignores customer perceived value and is textbook cost-plus pricing.',
          feedbackIncorrect:
            'When you only look at your own $8 cost and add a 25% markup without factoring in the $60 customer value, that is cost-plus pricing.',
        },
      },
    ],
    flashcards: [
      {
        id: 'fnd-fc1',
        front: 'Revenue vs. Profit',
        back: 'Revenue is total sales collected (Price × Quantity). Profit is what remains ONLY after subtracting all variable (COGS) and fixed operating expenses.',
        conceptTag: 'Revenue, Expenses & Profit/Loss',
        level: 'Beginner',
      },
      {
        id: 'fnd-fc2',
        front: 'Gross Margin Formula',
        back: 'Gross Margin (%) = ((Revenue − Cost of Goods Sold) ÷ Revenue) × 100. Measures how much each sales dollar remains to cover fixed costs and profit.',
        conceptTag: 'Revenue, Expenses & Profit/Loss',
        level: 'Beginner',
      },
      {
        id: 'fnd-fc3',
        front: 'User vs. Customer',
        back: 'The user interacts with the product; the customer pays for it. They can be different people (e.g., students use an app while parents or schools pay).',
        conceptTag: 'Customer Problems & Business Models',
        level: 'Beginner',
      },
      {
        id: 'fnd-fc4',
        front: 'Direct vs. Indirect Competitor',
        back: 'Direct competitors sell the same category of solution; indirect competitors solve the same customer job using a different format or substitute.',
        conceptTag: 'Markets, Supply & Demand',
        level: 'Beginner',
      },
      {
        id: 'fnd-fc5',
        front: 'Value-Based Pricing',
        back: 'Setting price according to the measurable benefit (money saved, revenue earned, or urgent problem solved) for the buyer rather than production cost alone.',
        conceptTag: 'Pricing & Value Creation',
        level: 'Intermediate',
      },
      {
        id: 'fnd-fc6',
        front: 'Break-Even Units Formula',
        back: 'Break-Even Units = Fixed Costs ÷ (Price per Unit − Variable Cost per Unit). Shows how many units must sell before Net Profit turns positive.',
        conceptTag: 'Revenue, Expenses & Profit/Loss',
        level: 'Intermediate',
      },
    ],
    quizzes: [
      {
        id: 'fnd-q1',
        title: 'Quiz 1: Core Business & Models',
        kind: 'quiz_1',
        description: 'Checks products vs. services, customer problem clarity, and monetization models.',
        comparableGroupKey: 'Business-Foundations-Quiz1',
        estimatedMinutes: 6,
        questions: [
          {
            id: 'fnd-q1-1',
            prompt: 'Which feature best distinguishes a pure service from a physical product?',
            options: [
              'Services never require customers.',
              'Services deliver live action or expertise and cannot be stored as physical shelf inventory.',
              'Products cannot be sold online.',
              'Services always have higher profit margins than software products.',
            ],
            correctIndex: 1,
            conceptTag: 'Value Creation & Products vs. Services',
            explanation:
              'Services are intangible actions performed for customers and cannot be warehoused like physical inventory.',
          },
          {
            id: 'fnd-q1-2',
            prompt:
              'A design app lets anyone edit basic posters for free, while charging $10/month for brand templates and team export. What business model is this?',
            options: ['Freemium + Subscription', 'Wholesale manufacturing', 'Grant-funded charity', 'Auction marketplace'],
            correctIndex: 0,
            conceptTag: 'Customer Problems & Business Models',
            explanation:
              'Offering a free base product alongside paid recurring upgrades is a Freemium + Subscription model.',
          },
          {
            id: 'fnd-q1-3',
            prompt: 'Why can a company with $100,000 in monthly revenue still go bankrupt?',
            options: [
              'Revenue is always taxed at 100%.',
              'Its variable and fixed expenses may exceed $100,000, producing a recurring net loss.',
              'High revenue prevents hiring employees.',
              'Customers stop paying once revenue hits $100,000.',
            ],
            correctIndex: 1,
            conceptTag: 'Revenue, Expenses & Profit/Loss',
            explanation:
              'Revenue ignores costs. If expenses exceed revenue and cash runs out, the business fails despite strong sales.',
          },
        ],
      },
      {
        id: 'fnd-q2',
        title: 'Quiz 2: Profit, Supply/Demand & Pricing',
        kind: 'quiz_2',
        description: 'Tests contribution margin, break-even math, competition, and pricing logic.',
        comparableGroupKey: 'Business-Foundations-Quiz2',
        estimatedMinutes: 8,
        questions: [
          {
            id: 'fnd-q2-1',
            prompt:
              'A backpack costs $20 in materials/shipping and sells for $45. Fixed monthly costs are $500. How many backpacks must be sold each month to break even?',
            options: ['12 backpacks', '20 backpacks', '25 backpacks', '50 backpacks'],
            correctIndex: 1,
            conceptTag: 'Revenue, Expenses & Profit/Loss',
            explanation:
              'Contribution margin per backpack = $45 − $20 = $25. Break-even = $500 ÷ $25 = 20 backpacks.',
          },
          {
            id: 'fnd-q2-2',
            prompt:
              'If five identical lemonade stands open on the same street corner with no differentiation, what usually happens to prices?',
            options: [
              'Prices rise rapidly due to increased competition.',
              'Price competition pushes margins downward unless a stand differentiates its offering.',
              'Demand automatically quintuples.',
              'Fixed costs drop to zero.',
            ],
            correctIndex: 1,
            conceptTag: 'Markets, Supply & Demand',
            explanation:
              'When supply expands with undifferentiated substitutes, competitors cut prices to attract buyers, compressing profit margins.',
          },
          {
            id: 'fnd-q2-3',
            prompt: 'What is the main advantage of value-based pricing over cost-plus pricing?',
            options: [
              'It ignores customer willingness to pay.',
              'It captures a fair share of the measurable outcome delivered to the customer.',
              'It guarantees the lowest price in the market.',
              'It removes the need to track production costs.',
            ],
            correctIndex: 1,
            conceptTag: 'Pricing & Value Creation',
            explanation:
              'Value-based pricing links price to customer impact (time saved, quality, or ROI) instead of leaving value behind with an arbitrary cost markup.',
          },
        ],
      },
      {
        id: 'fnd-unit',
        title: 'Unit 1 Assessment: Business Foundations',
        kind: 'unit_assessment',
        description: 'Comprehensive mastery check across all 8 Business Foundations topics.',
        comparableGroupKey: 'Business-Foundations-UnitAssessment',
        estimatedMinutes: 12,
        questions: [
          {
            id: 'fnd-u-1',
            prompt:
              'A student builds an automated study-schedule template (takes 10 hours once) and sells 80 copies at $6 each with $0.50 payment fee per sale. What is Gross Profit?',
            options: ['$480', '$440', '$400', '$380'],
            correctIndex: 1,
            conceptTag: 'Revenue, Expenses & Profit/Loss',
            explanation: 'Revenue = 80 × $6 = $480. Variable fees = 80 × $0.50 = $40. Gross Profit = $440.',
          },
          {
            id: 'fnd-u-2',
            prompt:
              'Which pair accurately represents an indirect competitor to a neighborhood movie theater?',
            options: [
              'Another movie theater two blocks away',
              'A home streaming platform like Netflix or a live concert venue',
              'The popcorn supplier selling kernels to the theater',
              'A movie theater ticket printer',
            ],
            correctIndex: 1,
            conceptTag: 'Markets, Supply & Demand',
            explanation:
              'Home streaming and concerts compete for the same evening entertainment budget using a different delivery format (indirect competition).',
          },
          {
            id: 'fnd-u-3',
            prompt:
              'Which statement about fixed vs. variable expenses is ALWAYS true?',
            options: [
              'Variable expenses increase directly as unit sales volume increases.',
              'Fixed expenses equal zero when you sell zero units.',
              'Rent is always a variable expense.',
              'Payment processing percentages are fixed expenses.',
            ],
            correctIndex: 0,
            conceptTag: 'Revenue, Expenses & Profit/Loss',
            explanation:
              'Variable costs scale with each unit produced or sold; fixed costs like rent remain due even at zero sales.',
          },
          {
            id: 'fnd-u-4',
            prompt:
              'A tutor raises rates from $20/hr to $25/hr and keeps 100% of existing students because families trust their exam results. What does this indicate about demand?',
            options: [
              'Demand is highly price-elastic.',
              'Demand is relatively price-inelastic due to differentiated trust and perceived value.',
              'Supply has exceeded demand.',
              'The tutor is operating at a net loss.',
            ],
            correctIndex: 1,
            conceptTag: 'Pricing & Value Creation',
            explanation:
              'When buyers continue purchasing after a price increase because substitutes feel inferior, demand is relatively price-inelastic.',
          },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * PATHWAY 2 — ENTREPRENEURSHIP AND INNOVATION
   * ------------------------------------------------------------------------ */
  {
    id: 'entrepreneurship',
    number: '02',
    title: 'Entrepreneurship & Innovation',
    shortTitle: 'Entrepreneurship',
    level: 'Intermediate',
    tagline: 'Spot real problems, validate demand early, ship an MVP, and run a resilient venture.',
    overview:
      'Move from abstract ideas to customer-validated execution. Learn how disciplined entrepreneurs interview users, test assumptions cheaply before coding or manufacturing, build Minimum Viable Products, and manage day-to-day small business operations.',
    outcomes: [
      'Identify genuine, painful problems rather than building solutions nobody asked for.',
      'Design fast, low-cost validation experiments and non-leading customer interviews.',
      'Scope a true Minimum Viable Product (MVP) and run iterative product & operations loops.',
    ],
    lessons: [
      {
        id: 'ent-l1',
        title: 'Finding Real-World Problems & Discovering Opportunities',
        level: 'Beginner',
        estimatedMinutes: 9,
        conceptTag: 'Problem Discovery & Opportunities',
        coreIdea:
          'Great ventures rarely start with a flashy brainstorm—they start by noticing recurring friction, wasted time, or broken workflows people already try to patch.',
        explanation: [
          'Look for "hair-on-fire" problems: frequent, costly, or frustrating tasks where people already spend time or money on clumsy workarounds (spreadsheets, paper logs, slow WhatsApp threads).',
          'Avoid "tarpit ideas"—ideas that sound fun to everyone (like another generic social app) but fail repeatedly because of brutal distribution or retention barriers.',
          'Evaluate an opportunity across three lenses: Urgency (do they need it now?), Reachability (can you find and talk to 20 customers this week?), and Ability to Deliver (can you solve it credibly?).',
        ],
        practicalExample: {
          scenario:
            'A student notices local youth sports coaches spend 4 hours every Sunday manually texting schedule updates and chasing unpaid tournament fees.',
          breakdown:
            'Existing clumsy workaround = group texts + paper envelopes. Frequency = weekly. Reachability = 15 local leagues within 5 km. That is a concrete, testable opportunity.',
          takeaway:
            'Whenever you see people duct-taping spreadsheets and group chats together to do a recurring task, a real business opportunity is hiding there.',
        },
        interactiveExercise: {
          prompt:
            'Which signal is the STRONGEST indicator of a real business opportunity?',
          hint: 'Look for actual behavior and existing spending/workarounds rather than polite compliments.',
          options: [
            'Ten friends say "That sounds cool, I would totally use it someday!"',
            'Local shop owners currently pay $200/month or spend 6 hours/week using messy spreadsheets to solve the problem.',
            'Nobody has ever tried solving the problem because nobody cares about it.',
            'The idea uses three trending buzzwords in its title.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Yes! Active time or money spent on imperfect workarounds proves real urgency and willingness to adopt a better solution.',
          feedbackIncorrect:
            'Polite compliments from friends are unreliable. Real demand is shown when people are already expending time or money trying to fix the pain point.',
        },
      },
      {
        id: 'ent-l2',
        title: 'Customer Research & Testing Ideas Without Bias',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Customer Research & Idea Validation',
        coreIdea:
          'Ask about past real behavior—never hypothetical future promises. Test your riskiest assumption before building full products.',
        explanation: [
          'The "Mom Test" rule of customer interviews: Never ask "Would you buy my app?" People want to be polite and will say yes even if they will never pay.',
          'Instead ask: "Tell me about the last time you dealt with [problem]. What did you try? How much did it cost you in time or money? Why was it frustrating?"',
          'Idea validation tests include: landing-page pre-order/waitlist signups, manual "concierge" delivery (doing the workflow by hand for 5 real users), and clickable prototypes.',
        ],
        practicalExample: {
          scenario:
            'Before writing 5,000 lines of code for a homework-planner app, a founder interviews 15 students.',
          breakdown:
            'Asking "Show me how you tracked deadlines last week" reveals 12 students already tried 3 planner apps and quit because manual data entry took too long. That insight saves months of building the wrong product.',
          takeaway:
            'Ten honest interviews about last week’s real habits beat six months of guessing in isolation.',
        },
        interactiveExercise: {
          prompt:
            'Which interview question gives the most trustworthy customer research data?',
          hint: 'Good interview questions examine concrete past behavior, not hypothetical future opinions.',
          options: [
            '"If I built a smart study timer, would you pay $5/month for it?"',
            '"Don’t you think students need a better way to organize notes?"',
            '"Walk me through the last time you missed a study deadline—what tools were you using and what broke down?"',
            '"Rate my startup idea from 1 to 10."',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Excellent! Asking for a concrete past walkthrough surfaces real workflow breakdowns without biasing the interviewee.',
          feedbackIncorrect:
            'Leading or hypothetical questions ("would you pay", "don’t you think", "rate my idea") invite polite false positives. Ask about specific past events.',
        },
      },
      {
        id: 'ent-l3',
        title: 'Building a Minimum Viable Product (MVP) & Product Development',
        level: 'Intermediate',
        estimatedMinutes: 11,
        conceptTag: 'MVP & Product Development',
        coreIdea:
          'An MVP is the smallest functional version of your solution that delivers core value to early adopters and produces real behavioral learning.',
        explanation: [
          'MVP does NOT mean broken or sloppy—it means tightly scoped to the ONE core job customers care about most.',
          'Build-Measure-Learn Loop: (1) Ship a focused v1 quickly; (2) Measure whether real users return, finish the task, or pay; (3) Iterate based on observed friction, not guesses.',
          'Feature creep is the #1 enemy of student and early-stage builders: adding dark themes, referrals, and complex dashboards before proving anyone wants the core workflow wastes precious runway.',
        ],
        practicalExample: {
          scenario:
            'Zappos founder Nick Swinmurn tested whether people would buy shoes online without building a warehouse first.',
          breakdown:
            'He photographed shoes at local stores, posted them on a simple website, and when an order arrived, bought the pair at retail and mailed it himself. That Concierge MVP validated real demand at near-zero inventory risk.',
          takeaway:
            'Validate whether customers truly want the outcome before investing heavily in automated infrastructure.',
        },
        interactiveExercise: {
          prompt:
            'You want to build a campus textbook exchange platform. What is the smartest MVP to launch in week one?',
          hint: 'Solve the core matching job fast and observe whether students actually list and buy books.',
          options: [
            'Spend 9 months building a native iOS/Android app with AI price prediction and social feeds.',
            'Launch a simple searchable form/sheet + verified student pickup meetup list for the top 20 required courses.',
            'Print 10,000 flyers before collecting any book listings.',
            'Wait until you raise $500,000 in venture capital.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Right on! A simple curated listing and pickup workflow tests real supply and demand in days, teaching you exactly what software to automate next.',
          feedbackIncorrect:
            'An MVP tests the core transaction with minimum time and capital. Spending 9 months coding or printing flyers before validating listings carries huge wasted risk.',
        },
      },
      {
        id: 'ent-l4',
        title: 'Starting & Managing a Small Business',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Small Business Operations',
        coreIdea:
          'Turning an idea into a dependable small business requires repeatable operations: customer delivery, bookkeeping, compliance, and customer retention.',
        explanation: [
          'Core operational pillars: (1) Consistent Quality Delivery (standard checklists so every order meets expectations); (2) Simple Bookkeeping (separate personal and business accounts, track every invoice and receipt); (3) Legal & Tax Basics (understand local registration, permits, and age/guardian rules for student founders).',
          'Retention beats constant acquisition: delighting an existing customer costs far less than finding a brand-new one and drives word-of-mouth referrals.',
          'Cash flow timing matters: a business can be "profitable on paper" yet fail if customers pay 60 days late while suppliers demand payment today.',
        ],
        practicalExample: {
          scenario:
            'A student-run lawn care & gardening micro-business grows from 3 neighbors to 18 recurring households.',
          breakdown:
            'By writing a 5-step job checklist, invoicing digitally on the 1st of each month, and setting aside 20% of revenue for equipment repair and taxes, the founder avoids cash crunches and keeps 95% client retention.',
          takeaway:
            'Simple written checklists and disciplined cash tracking transform fragile hustle into a real operating business.',
        },
        interactiveExercise: {
          prompt:
            'A small catering service has $3,000 in confirmed invoices from clients who will pay in 45 days, but $0 in the bank and $1,200 due to food suppliers tomorrow. What problem is it facing?',
          hint: 'Look at the timing gap between money owed to you and cash needed right now.',
          options: [
            'Zero customer demand',
            'A cash-flow timing crisis (working capital shortage)',
            'Excess inventory surplus',
            'A product-market fit failure',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Spot on! Even with confirmed sales, collecting cash slower than you pay suppliers creates a dangerous cash-flow crunch—which is why deposits and clear payment terms matter.',
          feedbackIncorrect:
            'Customers clearly want the service ($3,000 invoiced), so demand exists. The danger is timing: cash coming in after bills are due is a cash-flow crisis.',
        },
      },
    ],
    flashcards: [
      {
        id: 'ent-fc1',
        front: 'Minimum Viable Product (MVP)',
        back: 'The smallest functional version of a product that solves the core customer problem and generates real behavioral validation with minimal wasted build time.',
        conceptTag: 'MVP & Product Development',
        level: 'Beginner',
      },
      {
        id: 'ent-fc2',
        front: 'The "Mom Test" Principle',
        back: 'Talk about the customer’s life and past actions rather than pitching your idea; concrete past behavior reveals truth while compliments hide false positives.',
        conceptTag: 'Customer Research & Idea Validation',
        level: 'Intermediate',
      },
      {
        id: 'ent-fc3',
        front: 'Concierge MVP',
        back: 'Manually delivering the promised outcome for your first few customers before writing automation code, proving demand at low cost.',
        conceptTag: 'MVP & Product Development',
        level: 'Intermediate',
      },
      {
        id: 'ent-fc4',
        front: 'Product-Market Fit',
        back: 'The stage where customers actively pull the product from you—evidenced by strong retention, organic referrals, and willingness to pay.',
        conceptTag: 'Problem Discovery & Opportunities',
        level: 'Intermediate',
      },
      {
        id: 'ent-fc5',
        front: 'Working Capital / Cash-Flow Gap',
        back: 'The timing mismatch when you must pay suppliers or expenses before customer payments arrive in your bank account.',
        conceptTag: 'Small Business Operations',
        level: 'Intermediate',
      },
    ],
    quizzes: [
      {
        id: 'ent-q1',
        title: 'Quiz 1: Problem Discovery & Interviews',
        kind: 'quiz_1',
        description: 'Tests opportunity evaluation and unbiased customer research techniques.',
        comparableGroupKey: 'Business-Entrepreneurship-Quiz1',
        estimatedMinutes: 6,
        questions: [
          {
            id: 'ent-q1-1',
            prompt: 'Why do experienced founders distrust answers to "Would you use this app if I built it?"',
            options: [
              'Customers dislike technology.',
              'Hypothetical future questions produce polite "yes" answers that rarely convert into real usage or payment.',
              'It takes too long to ask.',
              'Legal rules prohibit asking customers questions.',
            ],
            correctIndex: 1,
            conceptTag: 'Customer Research & Idea Validation',
            explanation: 'Compliments cost the listener nothing; real validation measures past behavior or actual commitment (time, pre-order, or usage).',
          },
          {
            id: 'ent-q1-2',
            prompt: 'What is a "clumsy workaround" signal in opportunity discovery?',
            options: [
              'A competitor’s marketing video',
              'Customers stitching together spreadsheets, sticky notes, or group chats to solve a recurring pain point',
              'An idea that nobody thinks about',
              'A business that has no customers',
            ],
            correctIndex: 1,
            conceptTag: 'Problem Discovery & Opportunities',
            explanation: 'Active workarounds prove the problem is painful enough that users are already trying to solve it.',
          },
          {
            id: 'ent-q1-3',
            prompt: 'Which action best tests willingness to pay before building full software?',
            options: [
              'Designing a 40-slide pitch deck in private',
              'Offering a manual pilot or refundable pre-order to 10 target customers',
              'Buying an expensive logo and office furniture',
              'Asking family members if they like the brand name',
            ],
            correctIndex: 1,
            conceptTag: 'Customer Research & Idea Validation',
            explanation: 'Real commitment (paying for a pilot or refundable pre-order) validates demand far more honestly than opinions.',
          },
        ],
      },
      {
        id: 'ent-q2',
        title: 'Quiz 2: MVP & Small Business Management',
        kind: 'quiz_2',
        description: 'Checks MVP scoping, iteration loops, and practical small-business management.',
        comparableGroupKey: 'Business-Entrepreneurship-Quiz2',
        estimatedMinutes: 7,
        questions: [
          {
            id: 'ent-q2-1',
            prompt: 'What is the primary goal of launching an MVP quickly?',
            options: [
              'To ship low-quality work permanently',
              'To learn from real customer usage and validate the core value proposition with minimal wasted effort',
              'To hide the product from competitors',
              'To include every feature competitors have built over 10 years',
            ],
            correctIndex: 1,
            conceptTag: 'MVP & Product Development',
            explanation: 'An MVP maximizes validated learning per unit of build effort.',
          },
          {
            id: 'ent-q2-2',
            prompt: 'Why should even a tiny student business separate business money from personal pocket money?',
            options: [
              'To accurately measure true profit, track expenses, and avoid accidentally spending funds owed for supplies or taxes',
              'Because banks refuse personal accounts',
              'To make revenue appear larger',
              'It is only necessary after reaching $1 million in sales',
            ],
            correctIndex: 0,
            conceptTag: 'Small Business Operations',
            explanation: 'Mixing personal and venture funds obscures true unit economics and creates cash-flow surprises.',
          },
          {
            id: 'ent-q2-3',
            prompt: 'Which metric best signals that early users genuinely value your product?',
            options: [
              'Total website clicks from paid ads',
              'Repeat usage / retention and unprompted referrals to peers',
              'Number of logo revisions',
              'Social media followers who never use the product',
            ],
            correctIndex: 1,
            conceptTag: 'MVP & Product Development',
            explanation: 'Retention and organic referrals prove ongoing value; raw clicks or followers can be vanity metrics.',
          },
        ],
      },
      {
        id: 'ent-unit',
        title: 'Unit 2 Assessment: Entrepreneurship & Innovation',
        kind: 'unit_assessment',
        description: 'Scenario-based assessment covering discovery, validation, MVP design, and operations.',
        comparableGroupKey: 'Business-Entrepreneurship-UnitAssessment',
        estimatedMinutes: 12,
        questions: [
          {
            id: 'ent-u-1',
            prompt:
              'You built a tutoring booking prototype. 40 students signed up, 38 never booked a second session, and 2 power users booked weekly. What should you do next?',
            options: [
              'Spend $1,000 on Instagram ads to get 4,000 more signups immediately.',
              'Interview both the 2 retained users and several who dropped off to diagnose why retention broke before scaling marketing.',
              'Add a dark mode and custom avatars first.',
              'Assume the market does not exist and quit without asking anyone.',
            ],
            correctIndex: 1,
            conceptTag: 'Customer Research & Idea Validation',
            explanation:
              'Never pour marketing money into a leaky bucket. Diagnose the exact difference between retained and churned users first.',
          },
          {
            id: 'ent-u-2',
            prompt:
              'A founder requires 50% upfront deposits on custom design projects instead of billing 100% after delivery. What operational risk does this reduce?',
            options: [
              'Cash-flow crunch and non-payment risk',
              'Tax rates',
              'Software bug frequency',
              'Competition from large enterprises',
            ],
            correctIndex: 0,
            conceptTag: 'Small Business Operations',
            explanation:
              'Upfront deposits fund working capital and confirm serious buyer commitment before labor is invested.',
          },
          {
            id: 'ent-u-3',
            prompt: 'Which of the following is an example of "feature creep" during MVP development?',
            options: [
              'Fixing a broken checkout button so customers can pay',
              'Delaying launch by 3 months to build an AI chatbot, gamified badges, and 12 themes before the first user has tested the core workflow',
              'Writing a 1-page customer feedback survey',
              'Tracking weekly active users',
            ],
            correctIndex: 1,
            conceptTag: 'MVP & Product Development',
            explanation: 'Adding speculative secondary features before validating the core value proposition delays feedback and burns resources.',
          },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * PATHWAY 3 — TECHNOLOGY AND DIGITAL BUSINESS
   * ------------------------------------------------------------------------ */
  {
    id: 'tech_digital',
    number: '03',
    title: 'Technology & Digital Business',
    shortTitle: 'Tech & Digital',
    level: 'Intermediate',
    tagline: 'Software economics, AI products, SaaS metrics, digital marketplaces, and tech startups.',
    overview:
      'Understand why technology businesses scale differently from traditional shops. Master zero-marginal-cost software distribution, AI product unit economics (inference costs & defensibility), SaaS recurring metrics (MRR, churn, LTV/CAC), and two-sided marketplace dynamics.',
    outcomes: [
      'Analyze SaaS economics: MRR, ARR, churn rate, CAC, and LTV/CAC ratio.',
      'Evaluate AI-powered products honestly across data quality, inference cost, and reliability.',
      'Explain network effects, cold-start challenges, and monetization in digital marketplaces.',
    ],
    lessons: [
      {
        id: 'tech-l1',
        title: 'Software Businesses & SaaS Platforms',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Software & SaaS Economics',
        coreIdea:
          'Software has high upfront engineering costs but near-zero marginal cost per extra copy, enabling high gross margins (often 70–85%) when paired with recurring SaaS subscriptions.',
        explanation: [
          'SaaS (Software-as-a-Service) delivers cloud software via recurring monthly or annual subscriptions instead of a one-time license.',
          'Essential SaaS metrics: MRR (Monthly Recurring Revenue), ARR (Annual Recurring Revenue = MRR × 12), Churn Rate (% of customers or revenue canceling each period).',
          'Unit Economics Rule of Thumb: Customer Lifetime Value (LTV) should meaningfully exceed Customer Acquisition Cost (CAC)—commonly LTV ≥ 3× CAC—so growth compounds profitably.',
        ],
        practicalExample: {
          scenario:
            'A note-organization SaaS has 200 subscribers paying $10/month with 5% monthly churn and $45 CAC.',
          breakdown:
            'MRR = $2,000 ($24,000 ARR). Average customer lifespan = 1 ÷ 0.05 = 20 months. Assuming 80% gross margin, LTV = $10 × 0.80 × 20 = $160. LTV/CAC = $160 ÷ $45 = 3.56× (healthy economics).',
          takeaway:
            'Even a small drop in monthly churn dramatically expands Lifetime Value and compounding SaaS growth.',
        },
        interactiveExercise: {
          prompt:
            'A SaaS tool has 100 paying customers at $20/month. If 10 customers cancel in a month and no new customers join, what is the monthly customer churn rate and ending MRR?',
          hint: 'Churn rate = Lost customers ÷ Starting customers. Multiply remaining customers by $20.',
          options: [
            '10% churn and $1,800 MRR',
            '20% churn and $1,600 MRR',
            '10% churn and $2,000 MRR',
            '5% churn and $1,900 MRR',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Exact! 10 ÷ 100 = 10% monthly customer churn, leaving 90 customers × $20 = $1,800 MRR.',
          feedbackIncorrect:
            '10 lost out of 100 starting customers equals 10% churn. Remaining 90 customers × $20/month equals $1,800 MRR.',
        },
      },
      {
        id: 'tech-l2',
        title: 'AI-Powered Products: Value, Costs & Defensibility',
        level: 'Intermediate',
        estimatedMinutes: 11,
        conceptTag: 'AI-Powered Products',
        coreIdea:
          'Unlike classic software, AI products carry per-query compute/API costs and probabilistic errors—so winning AI businesses combine workflow design, reliable evaluation, and domain context.',
        explanation: [
          'AI Unit Economics: Every prompt, image, or audio call consumes GPU/API tokens (variable COGS). Pricing an unlimited $5/month plan when heavy users consume $18/month in API calls creates negative margins!',
          'Thin Wrapper Risk: If a product merely forwards raw prompts to a public model with no proprietary workflow, memory, verification, or integration, competitors can clone it overnight.',
          'Durable AI Products win through: deep domain workflow integration, clear verification/human-in-the-loop controls, structured user records, and predictable latency/cost budgets.',
        ],
        practicalExample: {
          scenario:
            'Two startups launch AI study helpers. Startup A offers an unlimited chat box for $4/month. Startup B integrates structured diagnostics, spaced flashcards, and capped high-value PDF synthesis for $12/month.',
          breakdown:
            'Startup A loses money on power users and has high churn because generic chatbots already exist. Startup B controls API cost per seat and delivers structured progress users cannot easily replicate in a blank chat box.',
          takeaway:
            'Great AI products solve end-to-end workflows with sustainable token economics—never "AI for AI’s sake."',
        },
        interactiveExercise: {
          prompt:
            'An AI video-summary app charges $9/month unlimited, and active users cost $11/month in cloud GPU & model API fees. What is the immediate business problem?',
          hint: 'Compare price per user against variable compute cost per user.',
          options: [
            'Strong network effects',
            'Negative gross margin—every active user loses $2/month before fixed costs',
            'Too high a profit margin',
            'Zero variable costs',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! Losing $2 per active subscriber on variable compute means scaling up actually accelerates losses unless pricing, usage caps, or model routing change.',
          feedbackIncorrect:
            'With $9 revenue and $11 variable compute cost per user, gross profit is −$2 per user (negative gross margin).',
        },
      },
      {
        id: 'tech-l3',
        title: 'Digital Marketplaces & Online Business Models',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Digital Marketplaces & Network Effects',
        coreIdea:
          'Digital marketplaces create value by aggregating fragmented supply and demand, building trust, and capturing network effects—where each new participant makes the platform more useful.',
        explanation: [
          'Two-Sided Marketplaces (e.g., Airbnb, Uber, Upwork, Etsy) face the "Chicken-and-Egg" (Cold-Start) problem: buyers won’t come without sellers, and sellers won’t list without buyers.',
          'Winning marketplaces solve cold start by starting hyper-narrow (one city, one campus, or one niche category) and subsidizing or curating the harder side first.',
          'Liquidity is the #1 marketplace health metric: what percentage of listings sell or bookings complete within a target timeframe? Without liquidity, marketplaces stall.',
          'Other online models include E-Commerce / Direct-to-Consumer (DTC), Creator/Education Products, API/Usage-Based Platforms (Stripe, Twilio), and Open-Core Software.',
        ],
        practicalExample: {
          scenario:
            'A student launches a peer-to-peer musical instrument rental marketplace across an entire country on day one.',
          breakdown:
            'With 12 instruments spread across 10 cities, almost zero renters find a violin nearby (near-0% liquidity). Focusing strictly on one university conservatory first achieves 65% monthly rental utilization.',
          takeaway:
            'Dominate liquidity in one dense niche before expanding geographically.',
        },
        interactiveExercise: {
          prompt:
            'Why is starting a two-sided marketplace in a single dense neighborhood or campus usually smarter than launching nationwide on day one?',
          hint: 'Think about matching density (liquidity) between buyers and sellers.',
          options: [
            'Websites cannot load in multiple cities.',
            'Concentrating supply and demand in one dense niche maximizes match liquidity and solves the cold-start problem.',
            'Nationwide launches have zero marketing costs.',
            'Marketplaces do not benefit from network effects.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exactly! Concentrating both sides in one dense market ensures buyers actually find matches and sellers actually earn income, kickstarting network effects.',
          feedbackIncorrect:
            'Spreading thin supply across a whole country kills match rates (liquidity). Dense local or niche concentration makes the marketplace genuinely useful early.',
        },
      },
      {
        id: 'tech-l4',
        title: 'Technology Startups: Bootstrapping vs. Venture Capital',
        level: 'Advanced',
        estimatedMinutes: 10,
        conceptTag: 'Tech Startups & Funding Paths',
        coreIdea:
          'Not every tech company should raise venture capital. Choose between bootstrapping (customer-funded) and equity financing based on market size, capital needs, and control goals.',
        explanation: [
          'Bootstrapping means funding growth from customer revenue and modest personal savings. Founders keep 100% ownership and focus on early profitability.',
          'Venture Capital (VC) invests institutional money in exchange for equity (partial ownership) in startups aiming for massive, rapid market capture (typically $100M+ revenue potential).',
          'Trade-off: VC accelerates R&D and hiring in winner-take-most markets, but introduces dilution (smaller ownership %) and high growth pressure. Bootstrapping builds durable, profitable businesses on the founder’s own timeline.',
        ],
        practicalExample: {
          scenario:
            'Founder A builds a specialized scheduling tool for local dental clinics ($40k/month potential). Founder B builds open-source robotics middleware requiring 12 full-time engineers for 2 years before revenue.',
          breakdown:
            'Founder A thrives by bootstrapping—profitable in month 4 with 100% ownership. Founder B genuinely needs seed/VC capital or R&D grants to finance upfront engineering.',
          takeaway:
            'Funding is a tool, not a trophy. Match the funding model to the real economics of what you are building.',
        },
        interactiveExercise: {
          prompt:
            'If a startup raises $200,000 from investors in exchange for 10% ownership of the company, what is the implied post-money valuation?',
          hint: 'If 10% equals $200,000, what does 100% equal?',
          options: ['$200,000', '$1,000,000', '$2,000,000', '$20,000,000'],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! $200,000 ÷ 0.10 = $2,000,000 post-money valuation.',
          feedbackIncorrect:
            'Divide the investment by the equity percentage: $200,000 ÷ 0.10 = $2,000,000.',
        },
      },
    ],
    flashcards: [
      {
        id: 'tech-fc1',
        front: 'MRR & ARR',
        back: 'Monthly Recurring Revenue (predictable monthly subscription income) and Annual Recurring Revenue (MRR × 12). Core top-line metrics for SaaS businesses.',
        conceptTag: 'Software & SaaS Economics',
        level: 'Intermediate',
      },
      {
        id: 'tech-fc2',
        front: 'LTV / CAC Ratio',
        back: 'Customer Lifetime Value divided by Customer Acquisition Cost. Healthy SaaS businesses generally target LTV ≥ 3× CAC so acquisition pays back sustainably.',
        conceptTag: 'Software & SaaS Economics',
        level: 'Intermediate',
      },
      {
        id: 'tech-fc3',
        front: 'Two-Sided Network Effect',
        back: 'Each additional seller makes a marketplace more valuable to buyers, and each additional buyer attracts more sellers (creating defensible compounding growth).',
        conceptTag: 'Digital Marketplaces & Network Effects',
        level: 'Intermediate',
      },
      {
        id: 'tech-fc4',
        front: 'AI Inference COGS',
        back: 'The variable cloud/GPU/API cost incurred every time a user triggers an AI model—must be factored directly into pricing and gross margin calculations.',
        conceptTag: 'AI-Powered Products',
        level: 'Intermediate',
      },
      {
        id: 'tech-fc5',
        front: 'Bootstrapping vs. Venture Capital',
        back: 'Bootstrapping funds growth via customer revenue (keeping 100% equity); Venture Capital trades equity for rapid upfront capital aimed at huge scalable markets.',
        conceptTag: 'Tech Startups & Funding Paths',
        level: 'Advanced',
      },
    ],
    quizzes: [
      {
        id: 'tech-q1',
        title: 'Quiz 1: SaaS & AI Product Economics',
        kind: 'quiz_1',
        description: 'Tests recurring revenue math, churn impact, and AI cost structure.',
        comparableGroupKey: 'Business-TechDigital-Quiz1',
        estimatedMinutes: 7,
        questions: [
          {
            id: 'tech-q1-1',
            prompt: 'A SaaS product earns $3,500 MRR. What is its annualized ARR?',
            options: ['$3,500', '$14,000', '$35,000', '$42,000'],
            correctIndex: 3,
            conceptTag: 'Software & SaaS Economics',
            explanation: 'ARR = MRR × 12 = $3,500 × 12 = $42,000.',
          },
          {
            id: 'tech-q1-2',
            prompt: 'What makes an AI-powered software product genuinely defensible against copycats?',
            options: [
              'Simply wrapping a public chatbot prompt in a purple button',
              'Deep workflow integration, verified user records, reliable evaluation, and sustainable token economics',
              'Hiding pricing until after signup',
              'Claiming the model never makes errors',
            ],
            correctIndex: 1,
            conceptTag: 'AI-Powered Products',
            explanation: 'Defensibility comes from workflow depth, structured data, reliability, and clear domain utility rather than thin prompt wrappers.',
          },
          {
            id: 'tech-q1-3',
            prompt: 'Why is software gross margin typically much higher than physical retail gross margin?',
            options: [
              'Software engineers work for free.',
              'Replicating and delivering software to one extra customer carries near-zero marginal unit cost.',
              'Software companies never pay for marketing.',
              'Physical products cannot be priced above cost.',
            ],
            correctIndex: 1,
            conceptTag: 'Software & SaaS Economics',
            explanation: 'Once built, serving an additional software customer costs pennies in hosting compared to manufacturing and shipping physical goods.',
          },
        ],
      },
      {
        id: 'tech-q2',
        title: 'Quiz 2: Marketplaces & Startup Strategy',
        kind: 'quiz_2',
        description: 'Evaluates marketplace liquidity, cold-start strategy, and funding trade-offs.',
        comparableGroupKey: 'Business-TechDigital-Quiz2',
        estimatedMinutes: 7,
        questions: [
          {
            id: 'tech-q2-1',
            prompt: 'In a digital marketplace, what does "liquidity" measure?',
            options: [
              'How much cash is in the founder’s personal wallet',
              'The probability and speed with which a listed item or service successfully matches with a buyer',
              'How many colors are in the logo',
              'The total number of server CPUs',
            ],
            correctIndex: 1,
            conceptTag: 'Digital Marketplaces & Network Effects',
            explanation: 'Marketplace liquidity measures whether buyers reliably find what they want and sellers reliably complete transactions.',
          },
          {
            id: 'tech-q2-2',
            prompt: 'Which founder situation is usually BETTER suited to bootstrapping than venture capital?',
            options: [
              'A profitable niche B2B software tool serving 300 regional architecture firms with low upfront R&D cost',
              'A commercial satellite constellation requiring $40M before launching hardware',
              'A new semiconductor fabrication plant',
              'A global payment network requiring multi-year regulatory licensing upfront',
            ],
            correctIndex: 0,
            conceptTag: 'Tech Startups & Funding Paths',
            explanation: 'Profitable niche software with modest upfront costs compounds nicely via bootstrapping while letting founders retain full ownership.',
          },
          {
            id: 'tech-q2-3',
            prompt: 'What is "usage-based pricing" in digital business (used by cloud/API platforms)?',
            options: [
              'Charging a flat fee regardless of usage',
              'Billing customers proportionally to actual consumption (e.g., per API request, gigabyte, or transaction)',
              'Never charging customers',
              'Charging only during holidays',
            ],
            correctIndex: 1,
            conceptTag: 'Software & SaaS Economics',
            explanation: 'Usage-based pricing aligns customer costs directly with variable compute/API consumption and scales smoothly as customers grow.',
          },
        ],
      },
      {
        id: 'tech-unit',
        title: 'Unit 3 Assessment: Technology & Digital Business',
        kind: 'unit_assessment',
        description: 'Applied assessment across SaaS math, AI margins, marketplaces, and startup equity.',
        comparableGroupKey: 'Business-TechDigital-UnitAssessment',
        estimatedMinutes: 12,
        questions: [
          {
            id: 'tech-u-1',
            prompt:
              'A SaaS startup spends $120 in ads to acquire each paying user (CAC = $120). Users pay $15/month with 80% gross margin and stay an average of 5 months. Is acquisition currently healthy?',
            options: [
              'Yes — LTV is $240 (2× CAC).',
              'No — Gross-margin LTV is only $60 ($15 × 0.80 × 5), losing $60 per acquired customer.',
              'Yes — any revenue above $0 is profitable.',
              'Cannot be determined without knowing the company logo.',
            ],
            correctIndex: 1,
            conceptTag: 'Software & SaaS Economics',
            explanation:
              'Gross-margin LTV = $15 × 0.80 × 5 = $60, which is half of the $120 CAC. The startup must lower CAC or boost retention before scaling ads.',
          },
          {
            id: 'tech-u-2',
            prompt:
              'An AI document-review platform switches simple classification steps to a fast low-cost model while reserving heavy reasoning models for final synthesis. What business metric improves most directly?',
            options: [
              'Gross margin (lower variable AI inference COGS per user)',
              'Office rent',
              'Equity dilution',
              'Trademark fees',
            ],
            correctIndex: 0,
            conceptTag: 'AI-Powered Products',
            explanation: 'Smart model routing cuts per-request inference COGS directly, improving gross margin without sacrificing answer quality.',
          },
          {
            id: 'tech-u-3',
            prompt:
              'If an early marketplace faces "platform leakage" (buyers and sellers meet once on the app, then pay off-platform to avoid fees), what is the healthiest long-term fix?',
            options: [
              'Remove search functionality',
              'Provide ongoing value inside the transaction (payment protection, scheduling, dispute resolution, verified reviews)',
              'Charge a 50% commission fee',
              'Ban repeat customers',
            ],
            correctIndex: 1,
            conceptTag: 'Digital Marketplaces & Network Effects',
            explanation: 'Users stay on-platform when the platform provides trusted escrow, scheduling, insurance, or reputation value worth more than the fee.',
          },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * PATHWAY 4 — BUSINESS FINANCE AND STRATEGY
   * ------------------------------------------------------------------------ */
  {
    id: 'finance_strategy',
    number: '04',
    title: 'Business Finance & Strategy',
    shortTitle: 'Finance & Strategy',
    level: 'Advanced',
    tagline: 'Budgeting, financial statements, investing fundamentals, go-to-market, and risk control.',
    overview:
      'Think like a disciplined CFO and strategist. Learn to build realistic budgets, read the three core financial statements, apply compounding and risk-adjusted investment principles, structure a crisp business plan, run ethical marketing & sales funnels, and manage downside risk.',
    outcomes: [
      'Construct a monthly budget and calculate cash runway and burn rate.',
      'Interpret the Income Statement, Balance Sheet, and Cash Flow Statement.',
      'Evaluate investment fundamentals, marketing funnel conversion, and operational risks.',
    ],
    lessons: [
      {
        id: 'fin-l1',
        title: 'Budgeting, Cash Runway & Financial Literacy',
        level: 'Beginner',
        estimatedMinutes: 10,
        conceptTag: 'Budgeting & Financial Statements',
        coreIdea:
          'Financial literacy lets you see the true health of a business through three linked lenses: profitability (Income Statement), position (Balance Sheet), and survival (Cash Flow).',
        explanation: [
          'The 3 Financial Statements: (1) Income Statement (P&L) tracks Revenue − Expenses = Net Income over a period; (2) Balance Sheet shows a snapshot of Assets = Liabilities + Owner’s Equity on a single date; (3) Cash Flow Statement tracks real cash entering and leaving the bank.',
          'Budgeting allocates limited resources intentionally across essentials (operations, delivery), growth (marketing, R&D), and an emergency reserve buffer.',
          'Net Burn Rate = Monthly Cash Outflow − Monthly Cash Inflow. Runway (months) = Cash in Bank ÷ Monthly Net Burn Rate.',
        ],
        practicalExample: {
          scenario:
            'A student hardware project has $6,000 in grant funds, spends $1,500/month on components and cloud tools, and earns $500/month in pilot revenue.',
          breakdown:
            'Net Burn = $1,500 − $500 = $1,000/month. Runway = $6,000 ÷ $1,000 = 6 months to reach break-even or secure the next milestone.',
          takeaway:
            'Never manage by bank balance guesses—know your exact monthly net burn and remaining runway.',
        },
        interactiveExercise: {
          prompt:
            'Which financial equation ALWAYS holds on a Balance Sheet?',
          hint: 'Everything a business owns is funded either by creditors or by owners.',
          options: [
            'Assets = Liabilities + Equity',
            'Revenue = Assets + Cash',
            'Profit = Liabilities − Expenses',
            'Cash = Revenue × Tax Rate',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Exact! Assets = Liabilities + Owner’s Equity is the foundational accounting identity.',
          feedbackIncorrect:
            'The fundamental Balance Sheet identity is Assets = Liabilities + Owner’s Equity.',
        },
      },
      {
        id: 'fin-l2',
        title: 'Investment Fundamentals: Compounding, Risk & Diversification',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Investment Fundamentals',
        coreIdea:
          'Investing allocates capital today to productive assets expected to grow over time—balancing expected return, time horizon, compounding, and downside risk.',
        explanation: [
          'Compound Growth: Earnings reinvested generate their own earnings. Rule of 72 estimates doubling time: Years to Double ≈ 72 ÷ Annual Return % (e.g., at 8%/yr, money doubles roughly every 9 years).',
          'Risk vs. Return: Higher potential returns always carry higher volatility or loss risk. Anyone promising "high guaranteed returns with zero risk" is signaling fraud.',
          'Diversification spreads capital across uncorrelated assets (e.g., broad low-cost index funds across sectors rather than betting everything on one speculative ticker) to reduce single-company collapse risk.',
          'Opportunity Cost: Every dollar spent on Project A cannot be invested in Project B—always compare alternatives honestly.',
        ],
        practicalExample: {
          scenario:
            'Comparing $1,000 invested at 7% average annual return vs. sitting in 0% cash over 20 years.',
          breakdown:
            'At 7% compounded annually, $1,000 × (1.07)^20 ≈ $3,870—nearly 4× growth—whereas 0% cash loses real purchasing power to inflation every year.',
          takeaway:
            'Time horizon, low fees, and disciplined diversification outperform short-term speculation.',
        },
        interactiveExercise: {
          prompt:
            'Using the Rule of 72, approximately how many years does it take for an investment growing at 6% per year to double?',
          hint: 'Divide 72 by the annual percentage rate (6).',
          options: ['6 years', '9 years', '12 years', '18 years'],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! 72 ÷ 6 = 12 years approximately.',
          feedbackIncorrect:
            'Apply the Rule of 72: 72 ÷ 6 = 12 years.',
        },
      },
      {
        id: 'fin-l3',
        title: 'Business Planning, Marketing & Sales Funnels',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Business Planning, Marketing & Sales',
        coreIdea:
          'A great product fails if nobody discovers or trusts it. Marketing attracts qualified attention; Sales converts interest into committed customers.',
        explanation: [
          'Modern One-Page Business Plan (Lean Canvas): Problem, Customer Segment, Unique Value Proposition, Solution, Channels, Revenue Streams, Cost Structure, Key Metrics, and Unfair Advantage.',
          'Marketing & Sales Funnel stages: Awareness (people learn you exist) → Interest/Consideration (they inspect proof/demo) → Conversion (they buy) → Retention & Referral.',
          'Conversion math: If 1,000 targeted visitors view a landing page, 100 start a free trial (10% signup), and 15 become paying customers (15% trial-to-paid), overall conversion is 1.5%. Improving the weakest funnel step often yields the fastest growth.',
        ],
        practicalExample: {
          scenario:
            'An online coding workshop gets 500 visitors/month, 25 inquiries, and 5 enrollments ($100 each = $500 revenue).',
          breakdown:
            'By adding real student project samples and clear syllabus outcomes on the page, inquiry-to-enrollment jumps from 20% to 40% (10 enrollments = $1,000 revenue)—doubling sales without spending $1 extra on ads.',
          takeaway:
            'Measure every step of the funnel so you fix real bottlenecks instead of guessing.',
        },
        interactiveExercise: {
          prompt:
            'A student stationery store receives 400 website visitors this week. 40 add an item to cart, and 10 complete checkout. What is the visitor-to-checkout conversion rate?',
          hint: 'Divide completed checkouts (10) by total visitors (400).',
          options: ['2.5%', '10%', '25%', '4%'],
          correctIndex: 0,
          feedbackCorrect:
            'Spot on! 10 ÷ 400 = 0.025 = 2.5% visitor-to-checkout conversion rate (and 25% cart-to-checkout conversion).',
          feedbackIncorrect:
            'Visitor-to-checkout conversion = 10 completed checkouts ÷ 400 total visitors = 2.5%.',
        },
      },
      {
        id: 'fin-l4',
        title: 'Risk Assessment & Strategic Decision-Making',
        level: 'Advanced',
        estimatedMinutes: 9,
        conceptTag: 'Risk Assessment & Strategy',
        coreIdea:
          'Smart strategists do not eliminate all risk—they identify catastrophic ("ruin") risks early, cap downside exposure, and preserve upside.',
        explanation: [
          'Four key business risk categories: Market Risk (will customers buy?), Execution/Operational Risk (can we deliver reliably?), Financial Risk (cash exhaustion or bad debt), and Legal/Reputational Risk (IP infringement, privacy, misleading claims).',
          'Risk Matrix: Score each risk by Likelihood (Low/Med/High) × Impact (Low/Med/High). Focus mitigation immediately on High-Impact risks.',
          'Pre-Mortem Exercise: Before launching, ask: "Imagine it is 6 months from now and this project failed completely—what were the top 3 causes?" Then build guardrails against them today.',
        ],
        practicalExample: {
          scenario:
            'A student e-commerce team relies on a single overseas supplier with 30-day shipping right before the holiday peak.',
          breakdown:
            'Single-supplier dependency is a High-Impact operational risk. Mitigation: qualify a backup local supplier and cap pre-orders until stock arrives physically.',
          takeaway:
            'Identify single points of failure before they happen so one setback cannot sink the venture.',
        },
        interactiveExercise: {
          prompt:
            'In a strategic Pre-Mortem exercise, what question does a team ask BEFORE launching a new initiative?',
          hint: 'Think of imagining a future failure in advance so you can prevent it.',
          options: [
            '"How will we spend our celebration bonus?"',
            '"Assume this launch failed 6 months from now—what specific causes most likely made it fail, and how do we prevent them now?"',
            '"Which competitor should we copy word-for-word?"',
            '"How can we hide weak metrics from teammates?"',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exactly! A pre-mortem counters overconfidence by surfacing blind spots while they are still cheap to fix.',
          feedbackIncorrect:
            'A pre-mortem intentionally imagines future failure in advance to expose hidden risks and build concrete safeguards before launch.',
        },
      },
    ],
    flashcards: [
      {
        id: 'fin-fc1',
        front: 'Three Core Financial Statements',
        back: '1. Income Statement (Profitability over time) · 2. Balance Sheet (Assets = Liabilities + Equity snapshot) · 3. Cash Flow Statement (Actual cash in/out).',
        conceptTag: 'Budgeting & Financial Statements',
        level: 'Beginner',
      },
      {
        id: 'fin-fc2',
        front: 'Cash Runway Formula',
        back: 'Runway (months) = Current Cash Balance ÷ Monthly Net Burn Rate (Monthly Cash Outflow − Monthly Cash Inflow).',
        conceptTag: 'Budgeting & Financial Statements',
        level: 'Intermediate',
      },
      {
        id: 'fin-fc3',
        front: 'Rule of 72',
        back: 'Approximate years to double an investment = 72 ÷ Annual Compound Return %. Example: 8% annual return doubles in ~9 years.',
        conceptTag: 'Investment Fundamentals',
        level: 'Intermediate',
      },
      {
        id: 'fin-fc4',
        front: 'Marketing vs. Sales',
        back: 'Marketing builds awareness, positioning, and qualified demand; Sales converts interested prospects into completed purchases and contracts.',
        conceptTag: 'Business Planning, Marketing & Sales',
        level: 'Beginner',
      },
      {
        id: 'fin-fc5',
        front: 'Pre-Mortem Risk Exercise',
        back: 'Imagining a project has already failed 6 months from now to proactively uncover high-impact risks and design safeguards before launch.',
        conceptTag: 'Risk Assessment & Strategy',
        level: 'Advanced',
      },
    ],
    quizzes: [
      {
        id: 'fin-q1',
        title: 'Quiz 1: Budgeting, Statements & Investing',
        kind: 'quiz_1',
        description: 'Checks cash runway, financial statement purpose, and investing principles.',
        comparableGroupKey: 'Business-Finance-Quiz1',
        estimatedMinutes: 7,
        questions: [
          {
            id: 'fin-q1-1',
            prompt:
              'A young startup holds $9,000 in cash, spends $2,000/month, and brings in $500/month in cash sales. What is its cash runway?',
            options: ['4.5 months', '6 months', '9 months', '18 months'],
            correctIndex: 1,
            conceptTag: 'Budgeting & Financial Statements',
            explanation: 'Net burn = $2,000 − $500 = $1,500/month. Runway = $9,000 ÷ $1,500 = 6 months.',
          },
          {
            id: 'fin-q1-2',
            prompt: 'Why is diversification a core principle of sound investing?',
            options: [
              'It eliminates all market fluctuations completely.',
              'It reduces the risk that a single company or sector failure wipes out your portfolio.',
              'It guarantees doubling money every year.',
              'It increases brokerage fees.',
            ],
            correctIndex: 1,
            conceptTag: 'Investment Fundamentals',
            explanation: 'Diversification lowers idiosyncratic (single-asset) risk without sacrificing long-term market compounding.',
          },
          {
            id: 'fin-q1-3',
            prompt: 'Which financial statement tracks whether real money actually entered or left your bank account?',
            options: [
              'Cash Flow Statement',
              'Mission Statement',
              'Org Chart',
              'Product Roadmap',
            ],
            correctIndex: 0,
            conceptTag: 'Budgeting & Financial Statements',
            explanation: 'The Cash Flow Statement measures actual cash inflows and outflows across operating, investing, and financing activities.',
          },
        ],
      },
      {
        id: 'fin-q2',
        title: 'Quiz 2: Strategy, Funnels & Risk',
        kind: 'quiz_2',
        description: 'Tests lean business planning, funnel conversion analysis, and risk mitigation.',
        comparableGroupKey: 'Business-Finance-Quiz2',
        estimatedMinutes: 7,
        questions: [
          {
            id: 'fin-q2-1',
            prompt:
              'If 200 leads book a product demo and 30 sign a paid contract, what is the demo-to-close conversion rate?',
            options: ['6%', '15%', '30%', '66%'],
            correctIndex: 1,
            conceptTag: 'Business Planning, Marketing & Sales',
            explanation: '30 ÷ 200 = 0.15 = 15% conversion rate.',
          },
          {
            id: 'fin-q2-2',
            prompt: 'Which risk deserves immediate mitigation priority in a Risk Matrix?',
            options: [
              'Low Likelihood + Low Impact',
              'High Likelihood + High Impact (especially single points of failure)',
              'Risks that cannot affect customers or cash',
              'Cosmetic typography choices',
            ],
            correctIndex: 1,
            conceptTag: 'Risk Assessment & Strategy',
            explanation: 'High-likelihood, high-impact risks threaten survival or customer trust and must be mitigated first.',
          },
          {
            id: 'fin-q2-3',
            prompt: 'What is "opportunity cost" in business strategy?',
            options: [
              'The price of an office lease',
              'The value of the best alternative you give up when choosing one course of action',
              'The fee for entering a startup competition',
              'Only expenses paid in foreign currency',
            ],
            correctIndex: 1,
            conceptTag: 'Investment Fundamentals',
            explanation: 'Every hour or dollar committed to one initiative carries the opportunity cost of the next-best alternative forgone.',
          },
        ],
      },
      {
        id: 'fin-unit',
        title: 'Unit 4 Assessment: Business Finance & Strategy',
        kind: 'unit_assessment',
        description: 'Applied CFO & strategy decision check.',
        comparableGroupKey: 'Business-Finance-UnitAssessment',
        estimatedMinutes: 12,
        questions: [
          {
            id: 'fin-u-1',
            prompt:
              'An online pitch promises "30% guaranteed monthly returns with zero risk if you wire $500 today." Using investment fundamentals, how should you evaluate this?',
            options: [
              'Invest immediately because 30%/month compounds quickly.',
              'Reject it as a high-probability scam—guaranteed extreme returns with zero risk violate fundamental risk/return reality.',
              'Borrow money to invest $5,000 instead.',
              'Share your bank password to verify eligibility.',
            ],
            correctIndex: 1,
            conceptTag: 'Investment Fundamentals',
            explanation: '30% compounded monthly equals >2,200% per year; guaranteed zero-risk extreme returns are a hallmark of investment fraud.',
          },
          {
            id: 'fin-u-2',
            prompt:
              'A business owns $15,000 in equipment & cash (Assets) and owes $4,000 to suppliers (Liabilities). What is Owner’s Equity?',
            options: ['$19,000', '$15,000', '$11,000', '$4,000'],
            correctIndex: 2,
            conceptTag: 'Budgeting & Financial Statements',
            explanation: 'Equity = Assets − Liabilities = $15,000 − $4,000 = $11,000.',
          },
          {
            id: 'fin-u-3',
            prompt:
              'Before signing a 12-month $800/month office lease for an untested student project, what is the smartest risk-management move?',
            options: [
              'Sign a 3-year lease to lock in a small discount',
              'Avoid fixed long-term obligations (use free campus/library or remote collaboration) until recurring customer revenue proves demand',
              'Pay all 12 months upfront with a credit card',
              'Ignore fixed costs in the budget',
            ],
            correctIndex: 1,
            conceptTag: 'Risk Assessment & Strategy',
            explanation: 'Keeping fixed costs flexible before validating demand protects runway and prevents avoidable financial distress.',
          },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * PATHWAY 5 — BUSINESS OPPORTUNITIES & INTERNSHIPS
   * ------------------------------------------------------------------------ */
  {
    id: 'opportunities_internships',
    number: '05',
    title: 'Business Opportunities & Internships',
    shortTitle: 'Opportunities',
    level: 'All Levels',
    tagline: 'Navigate real internships, accelerators, competitions, grants, and scam protection.',
    overview:
      'Learn how to tell genuine internships, employment, grants, competitions, freelance work, and training certificates apart—and protect yourself from pay-to-play scams, fake job checks, and misleading fee traps.',
    outcomes: [
      'Distinguish 7 opportunity types clearly across payment, eligibility, costs, and conditions.',
      'Spot common student internship, accelerator, and freelance scam red flags immediately.',
      'Research verified programs and save real deadlines directly to your Opportunity Radar.',
    ],
    lessons: [
      {
        id: 'opp-l1',
        title: 'Employment vs. Internships vs. Freelance vs. Certificates',
        level: 'Beginner',
        estimatedMinutes: 10,
        conceptTag: 'Opportunity Type Literacy',
        coreIdea:
          'Never confuse a paid job or structured internship with a paid training program or certificate course—know who is paying whom and what legal rights apply.',
        explanation: [
          'Actual Employment: You perform ongoing work under an employer contract for wages/salary. Legitimate employers NEVER charge you a fee to apply or get hired.',
          'Internships: Time-bound supervised learning roles (often 8–12 weeks). High-quality tech/business internships are PAID; unpaid internships must meet strict educational criteria and never charge placement fees.',
          'Freelance Opportunities: Independent project-based contract work where you set scope, deliverables, and invoice clients directly (requires written scope & milestone deposits).',
          'Training Certificates: Educational courses where YOU are the customer paying for instruction (or studying free). Completing a certificate is NOT employment and does NOT guarantee a job.',
        ],
        practicalExample: {
          scenario:
            'Two emails arrive: Email A is from an official company portal offering a paid 10-week summer intern stipend. Email B offers a "Guaranteed Global Finance Internship" if you wire a $1,400 placement fee.',
          breakdown:
            'Email A is a legitimate structured internship. Email B is a pay-to-play placement product (not true merit employment)—at best an expensive packaged program, at worst a scam.',
          takeaway:
            'Always ask: "Am I being compensated for contributing work, or am I the paying customer?"',
        },
        interactiveExercise: {
          prompt:
            'A website advertises a "Virtual Business Internship" that charges students $350 to watch pre-recorded videos and receive a PDF badge with zero real employer mentorship. How should this be classified?',
          hint: 'Look at who is paying money and what is actually delivered.',
          options: [
            'Actual full-time employment',
            'A paid training certificate / course (NOT a real employment internship)',
            'A government grant',
            'A venture capital investment',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exactly! Paying to watch videos for a certificate is a training course—calling it an "internship" blurs the line between being a student customer and an employed intern.',
          feedbackIncorrect:
            'Real internships involve working with an organization’s team (usually paid). Paying $350 for videos and a PDF is a training certificate, not employment.',
        },
      },
      {
        id: 'opp-l2',
        title: 'Grants, Prizes, Competitions & Accelerators (Conditions & Scams)',
        level: 'Intermediate',
        estimatedMinutes: 10,
        conceptTag: 'Grants, Accelerators & Scam Protection',
        coreIdea:
          'Grants and competition prizes are non-dilutive (no equity taken), whereas accelerators often trade mentorship + seed funding for 5–10% equity—always inspect terms before signing.',
        explanation: [
          'Grants: Non-repayable funds awarded for a specific educational, research, or social-impact project. Usually require milestone reporting and strict spending rules.',
          'Competitions & Prizes: Merit-based awards (e.g., Diamond Challenge, Conrad Challenge, Hult Prize). Some charge a modest transparent entry fee; many flagship student competitions are free or offer fee waivers.',
          'Incubators vs. Accelerators: Incubators nurture early ideas slowly (often university-run & free); Accelerators run intense 3-month cohorts (e.g., Y Combinator, Techstars) investing cash in exchange for equity.',
          'Top Scam Red Flags: (1) "We hired you instantly via text—deposit this check and wire back part for laptop equipment" (fake check fraud); (2) Requests for upfront "visa processing" or "background check" crypto transfers; (3) "100% guaranteed internship/funding" paid agencies.',
        ],
        practicalExample: {
          scenario:
            'A student wins a $2,500 university entrepreneurship grant versus accepting $25,000 for 10% equity from an unverified "incubator" that also charges $4,000 in mandatory desk fees.',
          breakdown:
            'The $2,500 university grant is clean non-dilutive capital with 0% equity given up. The predatory "incubator" takes 10% ownership while extracting $4,000 in fees without verifiable alumni outcomes.',
          takeaway:
            'Always verify alumni outcomes, equity terms, and official domains before submitting personal documents or fees.',
        },
        interactiveExercise: {
          prompt:
            'A "remote internship recruiter" interviews you only over text chat, hires you in 10 minutes, and emails a $2,800 check asking you to deposit it and send $1,900 via Zelle/crypto to their "equipment vendor." What is this?',
          hint: 'Legitimate employers purchase and ship equipment directly—they never send checks asking you to wire money onward.',
          options: [
            'A normal startup onboarding procedure',
            'A classic fake-check employment scam—stop immediately and never deposit the check',
            'A freelance milestone deposit',
            'A government training grant',
          ],
          correctIndex: 1,
          feedbackCorrect:
            '100% right! Fake-check equipment scams bounce days later, leaving the victim owing the bank the entire wired amount. Never deposit checks from unverified recruiters.',
          feedbackIncorrect:
            'This is one of the most common student job scams. The check will bounce after you wire real money to the scammer posing as a vendor.',
        },
      },
    ],
    flashcards: [
      {
        id: 'opp-fc1',
        front: 'Non-Dilutive Funding (Grants & Prizes)',
        back: 'Capital awarded for projects or competition wins that you do NOT repay and that takes 0% ownership (equity) in your venture.',
        conceptTag: 'Grants, Accelerators & Scam Protection',
        level: 'Beginner',
      },
      {
        id: 'opp-fc2',
        front: 'Incubator vs. Accelerator',
        back: 'Incubators support early-stage ideation flexibly (often university-backed/free); Accelerators run fixed-term cohorts investing capital for equity (commonly 5–7%).',
        conceptTag: 'Grants, Accelerators & Scam Protection',
        level: 'Intermediate',
      },
      {
        id: 'opp-fc3',
        front: 'Fake-Check Equipment Scam',
        back: 'A scammer "hires" via text and sends a fake check instructing you to wire funds to an "equipment vendor." The check bounces and your bank charges you the loss.',
        conceptTag: 'Grants, Accelerators & Scam Protection',
        level: 'Beginner',
      },
      {
        id: 'opp-fc4',
        front: 'Freelance Scope Protection',
        back: 'Always confirm deliverables, deadlines, revision limits, and an upfront milestone deposit in writing before starting freelance client work.',
        conceptTag: 'Opportunity Type Literacy',
        level: 'Intermediate',
      },
    ],
    quizzes: [
      {
        id: 'opp-q1',
        title: 'Quiz 1: Distinguishing Opportunity Types',
        kind: 'quiz_1',
        description: 'Tests clear classification across jobs, internships, grants, prizes, freelance, and certificates.',
        comparableGroupKey: 'Business-Opportunities-Quiz1',
        estimatedMinutes: 6,
        questions: [
          {
            id: 'opp-q1-1',
            prompt: 'Which opportunity type takes 0% equity and does NOT require repayment when used according to its stated purpose?',
            options: ['A high-interest credit card', 'A verified student innovation grant', 'A venture capital equity round', 'A pay-to-play certificate'],
            correctIndex: 1,
            conceptTag: 'Grants, Accelerators & Scam Protection',
            explanation: 'Grants are non-dilutive and non-repayable when spent per official project guidelines.',
          },
          {
            id: 'opp-q1-2',
            prompt: 'What separates legitimate freelance work from employment?',
            options: [
              'Freelancers operate as independent contractors delivering scoped projects rather than salaried employees.',
              'Freelancers never use written agreements.',
              'Freelancers must pay clients to work.',
              'Employment is always unpaid.',
            ],
            correctIndex: 0,
            conceptTag: 'Opportunity Type Literacy',
            explanation: 'Freelancers manage their own clients, invoices, and project contracts independently.',
          },
        ],
      },
      {
        id: 'opp-q2',
        title: 'Quiz 2: Payment, Terms & Scam Defense',
        kind: 'quiz_2',
        description: 'Verifies ability to spot predatory fees, fake job offers, and misleading claims.',
        comparableGroupKey: 'Business-Opportunities-Quiz2',
        estimatedMinutes: 6,
        questions: [
          {
            id: 'opp-q2-1',
            prompt: 'Which is a MAJOR red flag when evaluating an online internship or startup job?',
            options: [
              'An official company domain email (@company.com) and scheduled video interview',
              'Demanding upfront payment for a "background check," "laptop fee," or "guaranteed placement"',
              'Asking for a portfolio link or resume',
              'Publishing a transparent hourly stipend and start date',
            ],
            correctIndex: 1,
            conceptTag: 'Grants, Accelerators & Scam Protection',
            explanation: 'Legitimate employers never ask candidates to pay money to get hired or buy equipment.',
          },
          {
            id: 'opp-q2-2',
            prompt: 'Before joining an equity accelerator, what should a student founder always verify?',
            options: [
              'Only the font on their website',
              'Exact equity percentage taken, cash invested, program fees, and real verifiable alumni outcomes',
              'Whether they promise "100% guaranteed billionaire status"',
              'Nothing—sign any contract immediately',
            ],
            correctIndex: 1,
            conceptTag: 'Grants, Accelerators & Scam Protection',
            explanation: 'Equity is permanent; always inspect dilution terms, hidden fees, and real alumni references.',
          },
        ],
      },
      {
        id: 'opp-unit',
        title: 'Unit 5 Assessment: Opportunity & Scam Verification',
        kind: 'unit_assessment',
        description: 'Final unit check on career pathways, accelerator terms, and scam prevention.',
        comparableGroupKey: 'Business-Opportunities-UnitAssessment',
        estimatedMinutes: 8,
        questions: [
          {
            id: 'opp-u-1',
            prompt:
              'A prestigious-sounding competition charges a $250 fee just to submit a 1-page idea, offers vague unnamed judges, and has no verifiable past winners. What should you do?',
            options: [
              'Pay immediately so you do not miss out.',
              'Treat it as a suspicious pay-to-play contest and prioritize verified free or transparently governed programs instead.',
              'Submit your passport scan along with the fee.',
              'List it as a verified grant on university applications.',
            ],
            correctIndex: 1,
            conceptTag: 'Grants, Accelerators & Scam Protection',
            explanation: 'High submission fees paired with opaque judging and no verifiable winner history are classic pay-to-play red flags.',
          },
          {
            id: 'opp-u-2',
            prompt:
              'How should a free online course certificate (e.g., YC Startup School or MIT OCW) be described honestly on a resume?',
            options: [
              'As full-time paid employment at MIT or YC',
              'Accurately as completed independent business coursework or training—never as employment or venture funding',
              'As a $50,000 grant',
              'Do not track it anywhere',
            ],
            correctIndex: 1,
            conceptTag: 'Opportunity Type Literacy',
            explanation: 'Honest representation distinguishes educational training from paid employment or selective investment.',
          },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * PATHWAY 6 — BUSINESS READING LIBRARY
   * ------------------------------------------------------------------------ */
  {
    id: 'reading_library',
    number: '06',
    title: 'Business Reading Library',
    shortTitle: 'Reading Library',
    level: 'All Levels',
    tagline: 'Curated beginner-to-advanced books, open university courses, and practical toolkits.',
    overview:
      'Explore vetted books, free open university courses, and hands-on founder libraries. Every entry explains exactly what mental models it teaches—and lets you save items straight to your Personal E-Book Library.',
    outcomes: [
      'Select the right beginner or advanced business book/course for your current skill gap.',
      'Apply active reading (extracting unit economics, customer lessons, and case notes) instead of passive skimming.',
      'Connect curated resources directly to your Personal E-Book Library and Business Academy notes.',
    ],
    lessons: [
      {
        id: 'lib-l1',
        title: 'How to Read Business Books & Case Studies Actively',
        level: 'Beginner',
        estimatedMinutes: 8,
        conceptTag: 'Active Business Reading',
        coreIdea:
          'Reading 10 business books passively changes nothing; reading 1 strong book while extracting models and testing 1 idea in reality builds lasting skill.',
        explanation: [
          'Distinguish timeless foundational principles (accounting, economics, customer discovery, clear writing) from survivorship-bias hype (biographies that credit luck to genius).',
          'For every chapter or case study, record 3 concrete notes: (1) What customer problem & business model drove success? (2) What financial constraint or risk nearly broke them? (3) One small experiment you can apply.',
          'Combine free open university courses (MIT OpenCourseWare, Khan Academy, YC Startup School) with classic practical books so cost never blocks deep learning.',
        ],
        practicalExample: {
          scenario:
            'After reading "The Mom Test," a student writes 5 non-leading interview questions and talks to 6 classmates before building a study club.',
          breakdown:
            'Applying one single framework immediately turns reading into verified practical competence.',
          takeaway:
            'Always pair every book or open course with one concrete written takeaway or mini-experiment.',
        },
        interactiveExercise: {
          prompt:
            'What is "survivorship bias" when reading famous billionaire startup biographies?',
          hint: 'Think about the thousands of companies that used similar tactics and failed quietly.',
          options: [
            'Focusing only on visible winners while ignoring the many failed ventures that took the same high-risk bets.',
            'Reading too many accounting textbooks.',
            'Taking notes while reading.',
            'Comparing two different industries.',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Spot on! Studying both successes and failures (plus fundamentals like unit economics) prevents survivorship bias.',
          feedbackIncorrect:
            'Survivorship bias happens when we only study surviving winners and mistakenly treat lucky or risky choices as guaranteed formulas.',
        },
      },
    ],
    flashcards: [
      {
        id: 'lib-fc1',
        front: 'Survivorship Bias in Business Reading',
        back: 'Studying only famous winners while ignoring failed companies that used the same tactics—counter it by studying fundamentals and failure post-mortems too.',
        conceptTag: 'Active Business Reading',
        level: 'Beginner',
      },
      {
        id: 'lib-fc2',
        front: 'Three-Question Case Study Method',
        back: '1. What was the core problem & business model? 2. What financial/operational risk mattered most? 3. What principle applies to my own project?',
        conceptTag: 'Active Business Reading',
        level: 'Beginner',
      },
    ],
    quizzes: [
      {
        id: 'lib-q1',
        title: 'Quiz 1: Resource Selection & Critical Reading',
        kind: 'quiz_1',
        description: 'Checks how to match resources to learning goals and read critically.',
        comparableGroupKey: 'Business-Library-Quiz1',
        estimatedMinutes: 5,
        questions: [
          {
            id: 'lib-q1-1',
            prompt: 'Which resource is best for learning how to conduct unbiased customer interviews?',
            options: ['The Mom Test by Rob Fitzpatrick', 'A dictionary of stock tickers', 'An unverified social media thread', 'A blank spreadsheet'],
            correctIndex: 0,
            conceptTag: 'Active Business Reading',
            explanation: 'The Mom Test is a concise, practical guide dedicated to unbiased customer discovery interviews.',
          },
          {
            id: 'lib-q1-2',
            prompt: 'Why pair free open courses (like Khan Academy Economics or MIT OCW) with startup books?',
            options: [
              'Open courses ground you in rigorous economic & financial mechanics while practical books teach customer execution.',
              'Books cannot teach business concepts.',
              'Open courses cost $10,000.',
              'It avoids ever doing exercises.',
            ],
            correctIndex: 0,
            conceptTag: 'Active Business Reading',
            explanation: 'Combining quantitative fundamentals with practical startup execution builds complete business literacy.',
          },
        ],
      },
      {
        id: 'lib-q2',
        title: 'Quiz 2: Applying Business Literature',
        kind: 'quiz_2',
        description: 'Checks active study habits and distinguishing hype from fundamentals.',
        comparableGroupKey: 'Business-Library-Quiz2',
        estimatedMinutes: 5,
        questions: [
          {
            id: 'lib-q2-1',
            prompt: 'Which habit turns business reading into genuine mastery?',
            options: [
              'Skimming 20 book summaries without writing anything down',
              'Extracting unit-economics takeaways into saved notes and testing one framework on a real mini-project',
              'Memorizing inspirational quotes only',
              'Ignoring financial chapters',
            ],
            correctIndex: 1,
            conceptTag: 'Active Business Reading',
            explanation: 'Active synthesis plus real-world application converts reading into durable skill.',
          },
          {
            id: 'lib-q2-2',
            prompt: 'What is the best starting resource for a complete beginner wanting structured free microeconomics & finance basics?',
            options: [
              'Khan Academy Microeconomics & Finance + SBA Learning Center',
              'Complex derivatives pricing papers',
              'Paid "get rich quick" courses',
              'Random meme-stock forums',
            ],
            correctIndex: 0,
            conceptTag: 'Active Business Reading',
            explanation: 'Khan Academy and SBA Learning Center provide clear, free, structured foundational lessons.',
          },
        ],
      },
      {
        id: 'lib-unit',
        title: 'Unit 6 Assessment: Reading & Applied Synthesis',
        kind: 'unit_assessment',
        description: 'Verifies critical evaluation of business resources and frameworks.',
        comparableGroupKey: 'Business-Library-UnitAssessment',
        estimatedMinutes: 6,
        questions: [
          {
            id: 'lib-u-1',
            prompt:
              'A viral influencer sells a "$997 Dropshipping Secrets Course" promising $10k/month in 14 days while hiding all ad-spend and refund costs. What fundamental skill protects you?',
            options: [
              'Checking unit economics (CAC, gross margin, refunds) and recognizing survivorship bias / hype',
              'Buying the course twice',
              'Ignoring gross margin',
              'Assuming viral views prove profitability',
            ],
            correctIndex: 0,
            conceptTag: 'Active Business Reading',
            explanation: 'Real business literacy checks full unit economics—revenue screenshots never show ad spend, returns, or net profit.',
          },
        ],
      },
    ],
  },
];

/* ============================================================================
 * PATHWAY 5 SUPPORTING DATA: 7 OPPORTUNITY CATEGORIES + VERIFIED DIRECTORY
 * ========================================================================== */

export const OPPORTUNITY_CATEGORY_GUIDES: OpportunityCategoryGuide[] = [
  {
    kind: 'Actual Employment',
    whatItIs: 'Ongoing paid work under a formal employer-employee contract (part-time or full-time).',
    paymentReality: 'Legally paid hourly wage or salary (minimum wage & labor protections apply).',
    typicalEligibility: 'Meets local working-age & work-authorization/visa rules; hired via merit interview.',
    typicalCosts: '$0 to apply or start. Employers pay for required tools/onboarding.',
    keyConditions: 'Signed offer letter specifying pay rate, schedule, role duties, and tax withholding.',
    scamRedFlags: [
      'Asking you to pay an application, training, or background-check fee.',
      'Instant text-only hiring with a check mailed to buy "office equipment."',
      'Requests for bank login passwords or crypto transfers.',
    ],
  },
  {
    kind: 'Internships',
    whatItIs: 'Time-bound supervised experience (typically 8–12 weeks) inside an operating company or organization.',
    paymentReality: 'Reputable business & tech internships are paid stipends/hourly; unpaid roles must be strictly educational.',
    typicalEligibility: 'High school seniors, undergraduates, or recent grads depending on track; verify visa/work rules.',
    typicalCosts: '$0 for genuine employer-run internships (some offer housing/relocation stipends).',
    keyConditions: 'Defined mentorship, real team deliverables, clear start/end dates, and written offer.',
    scamRedFlags: [
      '"Pay $1,500–$4,000 for a guaranteed corporate internship placement" (commercial tour/agency, not merit hiring).',
      'Unpaid roles where you perform pure sales cold-calling with zero mentorship.',
    ],
  },
  {
    kind: 'Competitions',
    whatItIs: 'Time-bound entrepreneurship, case-study, or innovation contests judged against clear rubrics.',
    paymentReality: 'Only winners/finalists receive cash prizes, scholarships, or mentorship; participation is unpaid.',
    typicalEligibility: 'Specific age/grade brackets (e.g., ages 13–18 for Conrad/Diamond Challenge; university students for Hult Prize).',
    typicalCosts: 'Many are free or $0–$50 per team with fee waivers available.',
    keyConditions: 'Original student work, team size rules, pitch/prototype deadlines, and public rubric.',
    scamRedFlags: [
      'Hundreds of dollars in non-refundable entry fees with no verifiable past winners or named judges.',
      'Clauses claiming total ownership of your intellectual property just for submitting.',
    ],
  },
  {
    kind: 'Grants',
    whatItIs: 'Non-repayable, non-dilutive (0% equity) funding for a defined project, prototype, or community venture.',
    paymentReality: 'Disbursed lump-sum or by milestone; you keep 100% ownership.',
    typicalEligibility: 'Specific mission fit (student innovation, climate, social impact, local small business).',
    typicalCosts: '$0 to apply on legitimate government, foundation, or university portals.',
    keyConditions: 'Budget accountability, progress reports, and spending limited to approved project items.',
    scamRedFlags: [
      'Charging a "grant processing fee" or "release tax" before sending money.',
      'Unsolicited DM saying you won a grant you never applied for.',
    ],
  },
  {
    kind: 'Prizes',
    whatItIs: 'Merit awards recognizing completed prototypes, impact results, or top pitch outcomes.',
    paymentReality: 'Cash award, scholarship credit, or hardware/cloud credits (usually non-dilutive).',
    typicalEligibility: 'Must satisfy official competition rules and verification of original authorship.',
    typicalCosts: 'Free or modest transparent competition registration.',
    keyConditions: 'Tax reporting may apply to large cash prizes; verify whether funds go to the individual, team, or school.',
    scamRedFlags: [
      'Requiring a credit card or wire transfer to "claim" a prize.',
    ],
  },
  {
    kind: 'Freelance Opportunities',
    whatItIs: 'Independent contract projects (design, coding, bookkeeping, research) delivered for paying clients.',
    paymentReality: 'Paid per project milestone or hourly invoice; income fluctuates with client pipeline.',
    typicalEligibility: 'Demonstrable portfolio samples; minors must verify platform age rules & guardian co-signing.',
    typicalCosts: 'Marketplaces may take a transparent 5–15% platform service fee AFTER you get paid (never upfront to bid blindly).',
    keyConditions: 'Written scope of work, revision limits, milestone deposit (30–50%), and clear IP transfer on full payment.',
    scamRedFlags: [
      'Clients insisting on moving off-platform immediately and paying via "overpayment check."',
      'Asking for extensive "unpaid test projects" that are actually their full commercial deliverable.',
    ],
  },
  {
    kind: 'Training Certificates',
    whatItIs: 'Structured courses or bootcamps teaching business skills (e.g., finance, marketing, startup basics).',
    paymentReality: 'Unpaid education—YOU are the learner (free on open platforms or paid tuition).',
    typicalEligibility: 'Open enrollment or application-based cohort depending on provider.',
    typicalCosts: '$0 on MIT OCW / Khan Academy / YC Startup School / SBA; varies on paid providers.',
    keyConditions: 'Completing lessons/exams earns a learning credential—NOT employment or guaranteed placement.',
    scamRedFlags: [
      'Marketing a paid video course as a "guaranteed high-paying job" or "corporate internship."',
      'Fake countdown timers pressuring immediate $2,000+ purchases.',
    ],
  },
];

export const VERIFIED_BUSINESS_OPPORTUNITIES: VerifiedBusinessOpportunity[] = [
  {
    id: 'bopp-yc-startup-school',
    title: 'Y Combinator Startup School',
    provider: 'Y Combinator',
    category: 'Training Certificates',
    track: 'Free Business Education',
    payment: 'Unpaid educational program (free access to curriculum & co-founder matching)',
    eligibility: 'Open globally to aspiring and active founders of all ages/backgrounds',
    costs: '$0 (100% free — no equity taken)',
    conditions: 'Self-paced online curriculum; completing Startup School does NOT guarantee YC accelerator admission.',
    scamCaution: 'Only access via startupschool.org — ignore third-party paid "YC Prep" resellers.',
    officialUrl: 'https://www.startupschool.org/',
    typicalDeadline: 'Rolling (Open Year-Round)',
  },
  {
    id: 'bopp-diamond-challenge',
    title: 'Diamond Challenge (High School Entrepreneurship)',
    provider: 'University of Delaware Horn Entrepreneurship',
    category: 'Competitions',
    track: 'Entrepreneurship Competitions',
    payment: 'Merit prize pool (cash awards & educational scholarships for finalists)',
    eligibility: 'High school students worldwide (ages 14–18), teams of 2–4 with an adult advisor',
    costs: 'Free to enter (verify current cycle travel/summit policies on official site)',
    conditions: 'Requires original Business Concept or Social Innovation pitch deck & written concept.',
    scamCaution: 'Register strictly through diamondchallenge.org; never pay third-party "pitch brokers."',
    officialUrl: 'https://diamondchallenge.org/',
    typicalDeadline: 'January (Annual Submission)',
  },
  {
    id: 'bopp-conrad-challenge',
    title: 'Conrad Challenge (STEM & Business Innovation)',
    provider: 'Conrad Foundation',
    category: 'Competitions',
    track: 'Student Entrepreneurship Programs',
    payment: 'Prizes, seed grants, patent support & scholarship opportunities for top teams',
    eligibility: 'Students ages 13–18 globally, teams of 2–5 students + coach',
    costs: 'Free initial Lean Canvas round; modest transparent innovation stage fee with financial need waivers',
    conditions: 'Combines real STEM/product feasibility with a genuine business plan & market analysis.',
    scamCaution: 'Verify fee-waiver eligibility directly on conradchallenge.org.',
    officialUrl: 'https://www.conradchallenge.org/',
    typicalDeadline: 'November (Activation / Lean Canvas)',
  },
  {
    id: 'bopp-google-step',
    title: 'Google STEP / Business & Tech Student Internships',
    provider: 'Google Careers (Students)',
    category: 'Internships',
    track: 'Verified Internships',
    payment: 'Paid internship (competitive hourly/monthly compensation + relocation support where applicable)',
    eligibility: 'Currently enrolled undergraduate students meeting degree/work-authorization rules by region',
    costs: '$0 to apply',
    conditions: 'Competitive technical/analytical interviews; apply exclusively through official company careers portal.',
    scamCaution: 'Google never interviews via WhatsApp/Telegram or charges onboarding/equipment fees.',
    officialUrl: 'https://www.google.com/about/careers/applications/students/',
    typicalDeadline: 'September – November (for next summer)',
  },
  {
    id: 'bopp-yc-work-startup',
    title: 'YC Work at a Startup (Verified Startup Internships & Jobs)',
    provider: 'Y Combinator',
    category: 'Actual Employment',
    track: 'Legitimate Paid Opportunities',
    payment: 'Paid roles (salary and/or startup equity disclosed directly by hiring YC-backed startups)',
    eligibility: 'Students, engineers, designers, and business operators matching specific startup requirements',
    costs: '$0 for candidates',
    conditions: 'Direct hiring by vetted YC-funded startups; verify visa/remote eligibility per listing.',
    scamCaution: 'Always confirm equity vesting terms and written salary before starting.',
    officialUrl: 'https://www.workatastartup.com/',
    typicalDeadline: 'Rolling',
  },
  {
    id: 'bopp-hult-prize',
    title: 'Hult Prize (University Social Entrepreneurship)',
    provider: 'Hult Prize Foundation',
    category: 'Prizes',
    track: 'Startup Programs',
    payment: 'Grand prize funding ($1M seed capital for global winner) + regional mentorship',
    eligibility: 'Enrolled university students worldwide forming teams of 2–4',
    costs: '$0 to enter campus/open programs',
    conditions: 'Must build a viable for-profit social enterprise aligned with annual UN Sustainable Development Goals.',
    scamCaution: 'Only apply via official campus directors or hultprize.org.',
    officialUrl: 'https://www.hultprize.org/',
    typicalDeadline: 'February (Campus / Open Applications)',
  },
  {
    id: 'bopp-yc-core',
    title: 'Y Combinator & Techstars Accelerators (Reference Benchmark)',
    provider: 'Y Combinator / Techstars',
    category: 'Grants',
    track: 'Incubators & Accelerators',
    payment: 'Equity investment (e.g., YC standard deal invests capital in exchange for ~7% equity + SAFE — NOT a free grant)',
    eligibility: 'Founders with strong technical/business execution; open globally to incorporated startups',
    costs: '$0 application fee (funding is traded for equity, never upfront tuition)',
    conditions: 'Intense 3-month cohort culminating in Demo Day; understand equity dilution before applying.',
    scamCaution: 'Real top accelerators invest IN you — beware "accelerators" that demand upfront tuition AND equity.',
    officialUrl: 'https://www.ycombinator.com/apply',
    typicalDeadline: 'Multiple Batches Annually',
  },
  {
    id: 'bopp-mit-ocw-sloan',
    title: 'MIT OpenCourseWare — Sloan School of Management',
    provider: 'MIT OpenCourseWare',
    category: 'Training Certificates',
    track: 'Free Business Education',
    payment: 'Free open educational materials (unpaid self-study; no official MIT degree credit)',
    eligibility: 'Open to anyone worldwide with internet access',
    costs: '$0 (100% free lecture notes, syllabi, problem sets & exams)',
    conditions: 'Self-directed study across Finance Theory, New Enterprises, Microeconomics, and Strategy.',
    scamCaution: 'Official MIT OCW materials are always free at ocw.mit.edu.',
    officialUrl: 'https://ocw.mit.edu/search/?d=Sloan%20School%20of%20Management',
    typicalDeadline: 'Always Open',
  },
];

/* ============================================================================
 * PATHWAY 6 SUPPORTING DATA: CURATED BUSINESS READING LIBRARY
 * ========================================================================== */

export const BUSINESS_READING_LIBRARY: BusinessLibraryResource[] = [
  {
    id: 'blib-personal-mba',
    title: 'The Personal MBA: Master the Art of Business',
    authorOrProvider: 'Josh Kaufman',
    format: 'Book',
    level: 'Beginner',
    cost: 'Paid / Library Borrow',
    whatItTeaches:
      'Breaks every business into 5 universal parts—Value Creation, Marketing, Sales, Value Delivery, and Finance—in crystal-clear plain English without jargon.',
    bestForPathway: 'foundations',
    officialUrl: 'https://personalmba.com/',
  },
  {
    id: 'blib-mom-test',
    title: 'The Mom Test',
    authorOrProvider: 'Rob Fitzpatrick',
    format: 'Book',
    level: 'Beginner',
    cost: 'Paid / Library Borrow',
    whatItTeaches:
      'Teaches how to talk to customers and validate startup ideas honestly without getting misled by polite compliments or biased questions.',
    bestForPathway: 'entrepreneurship',
    officialUrl: 'https://www.momtestbook.com/',
  },
  {
    id: 'blib-khan-econ',
    title: 'Khan Academy — Microeconomics & Finance & Capital Markets',
    authorOrProvider: 'Khan Academy',
    format: 'Free Website',
    level: 'Beginner',
    cost: 'Free',
    whatItTeaches:
      'Interactive visual lessons and practice problems on supply & demand, elasticity, market structures, compounding, interest, accounting, and stocks/bonds.',
    bestForPathway: 'foundations',
    officialUrl: 'https://www.khanacademy.org/economics-finance-domain',
  },
  {
    id: 'blib-yc-library',
    title: 'Y Combinator Startup Library',
    authorOrProvider: 'Y Combinator',
    format: 'Free Website',
    level: 'Intermediate',
    cost: 'Free',
    whatItTeaches:
      'Free essays and lectures by experienced founders on finding ideas, launching MVPs, talking to users, pricing SaaS, and avoiding common startup mistakes.',
    bestForPathway: 'tech_digital',
    officialUrl: 'https://www.ycombinator.com/library',
  },
  {
    id: 'blib-lean-startup',
    title: 'The Lean Startup',
    authorOrProvider: 'Eric Ries',
    format: 'Book',
    level: 'Intermediate',
    cost: 'Paid / Library Borrow',
    whatItTeaches:
      'Introduces Build-Measure-Learn loops, validated learning, Minimum Viable Products (MVPs), and disciplined pivot-or-persevere decision making.',
    bestForPathway: 'entrepreneurship',
    officialUrl: 'https://theleanstartup.com/',
  },
  {
    id: 'blib-sba-learn',
    title: 'U.S. Small Business Administration (SBA) Learning Center',
    authorOrProvider: 'SBA.gov',
    format: 'Practical Toolkit',
    level: 'Beginner',
    cost: 'Free',
    whatItTeaches:
      'Step-by-step free templates for writing a business plan, estimating startup costs, understanding cash flow, and managing small-business operations.',
    bestForPathway: 'finance_strategy',
    officialUrl: 'https://www.sba.gov/sba-learning-platform',
  },
  {
    id: 'blib-mit-finance',
    title: 'MIT 15.401 Finance Theory I (OpenCourseWare)',
    authorOrProvider: 'Prof. Andrew Lo — MIT Sloan',
    format: 'Open Course',
    level: 'Advanced',
    cost: 'Free',
    whatItTeaches:
      'Rigorous university-level video lectures on time value of money, present value, risk & return, portfolio diversification, and corporate capital budgeting.',
    bestForPathway: 'finance_strategy',
    officialUrl: 'https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/',
  },
  {
    id: 'blib-zero-to-one',
    title: 'Zero to One: Notes on Startups',
    authorOrProvider: 'Peter Thiel & Blake Masters',
    format: 'Book',
    level: 'Advanced',
    cost: 'Paid / Library Borrow',
    whatItTeaches:
      'Examines technological differentiation, escaping cutthroat commodity competition, durable business moats, and long-term strategic thinking.',
    bestForPathway: 'tech_digital',
    officialUrl: 'https://www.penguinrandomhouse.com/books/317471/zero-to-one-by-peter-thiel-with-blake-masters/',
  },
  {
    id: 'blib-financial-intelligence',
    title: 'Financial Intelligence for Entrepreneurs',
    authorOrProvider: 'Karen Berman & Joe Knight',
    format: 'Book',
    level: 'Intermediate',
    cost: 'Paid / Library Borrow',
    whatItTeaches:
      'Demystifies Income Statements, Balance Sheets, Cash Flow Statements, margins, and working capital for non-accountant founders.',
    bestForPathway: 'finance_strategy',
    officialUrl: 'https://store.hbr.org/product/financial-intelligence-for-entrepreneurs/10130',
  },
  {
    id: 'blib-stripe-atlas',
    title: 'Stripe Atlas Startup Guides',
    authorOrProvider: 'Stripe',
    format: 'Practical Toolkit',
    level: 'Intermediate',
    cost: 'Free',
    whatItTeaches:
      'Practical free technical guides on SaaS pricing, online payment models, SaaS metrics, business incorporation concepts, and customer acquisition.',
    bestForPathway: 'tech_digital',
    officialUrl: 'https://stripe.com/guides',
  },
];

/* ============================================================================
 * CUMULATIVE BUSINESS ACADEMY FINAL TEST (CROSS-PATHWAY MASTERY VERIFICATION)
 * ========================================================================== */

export const BUSINESS_FINAL_TEST: {
  title: string;
  description: string;
  comparableGroupKey: string;
  estimatedMinutes: number;
  passingMasteryPct: number;
  questions: BusinessQuizQuestion[];
} = {
  title: 'Business Academy Cumulative Final Test',
  description:
    'Comprehensive 10-question assessment spanning Business Foundations, Entrepreneurship, Tech & Digital Business, Finance & Strategy, and Opportunity & Scam Verification.',
  comparableGroupKey: 'Business-Academy-FinalTest',
  estimatedMinutes: 15,
  passingMasteryPct: 80,
  questions: [
    {
      id: 'bfinal-1',
      pathwayId: 'foundations',
      prompt:
        'A student business sells 150 study planners at $14 each. Printing/shipping costs $6 per planner, and fixed software/booth costs total $500. What is the Net Profit?',
      options: ['$2,100', '$1,200', '$700', '$400'],
      correctIndex: 2,
      conceptTag: 'Revenue, Expenses & Profit/Loss',
      explanation: 'Revenue = $2,100. Variable cost = 150 × $6 = $900 → Gross Profit = $1,200. Net Profit = $1,200 − $500 = $700.',
    },
    {
      id: 'bfinal-2',
      pathwayId: 'foundations',
      prompt:
        'Which pricing approach aligns your price with the measurable value or time savings created for the customer?',
      options: ['Value-based pricing', 'Arbitrary random pricing', 'Cost-only markup', 'Below-cost dumping'],
      correctIndex: 0,
      conceptTag: 'Pricing & Value Creation',
      explanation: 'Value-based pricing captures a fair share of customer outcome rather than guessing from cost alone.',
    },
    {
      id: 'bfinal-3',
      pathwayId: 'entrepreneurship',
      prompt:
        'Which discovery tactic produces the most honest evidence before writing full software?',
      options: [
        'Asking friends if they like your logo',
        'Interviewing target customers about recent real workarounds and testing a small Concierge MVP',
        'Writing a 60-page plan without talking to any customer',
        'Launching nationwide paid ads before building checkout',
      ],
      correctIndex: 1,
      conceptTag: 'Customer Research & Idea Validation',
      explanation: 'Real past behavior plus a small functional MVP validates genuine demand at minimal cost.',
    },
    {
      id: 'bfinal-4',
      pathwayId: 'entrepreneurship',
      prompt:
        'A small business shows $8,000 in monthly sales on paper, yet cannot pay its $3,000 supplier bill because clients pay 60 days later. What is the root cause?',
      options: [
        'Lack of customers',
        'Working-capital / cash-flow timing gap',
        'Excessive profit margins',
        'Too many investors',
      ],
      correctIndex: 1,
      conceptTag: 'Small Business Operations',
      explanation: 'Cash timing—when outflows occur before customer invoices settle—can break even profitable businesses.',
    },
    {
      id: 'bfinal-5',
      pathwayId: 'tech_digital',
      prompt:
        'A SaaS app has 250 subscribers paying $12/month. What is its ARR (Annual Recurring Revenue)?',
      options: ['$3,000', '$12,000', '$36,000', '$48,000'],
      correctIndex: 2,
      conceptTag: 'Software & SaaS Economics',
      explanation: 'MRR = 250 × $12 = $3,000. ARR = $3,000 × 12 = $36,000.',
    },
    {
      id: 'bfinal-6',
      pathwayId: 'tech_digital',
      prompt:
        'Why must AI-powered software products monitor per-user API/compute usage much more closely than traditional static apps?',
      options: [
        'Every AI generation incurs variable inference COGS that can turn flat-rate pricing into negative gross margins.',
        'AI apps have zero hosting costs.',
        'Users never run multiple queries.',
        'API costs are fixed regardless of user volume.',
      ],
      correctIndex: 0,
      conceptTag: 'AI-Powered Products',
      explanation: 'Variable model inference costs scale with usage, so pricing and model routing must protect gross margin.',
    },
    {
      id: 'bfinal-7',
      pathwayId: 'finance_strategy',
      prompt:
        'A startup has $12,000 cash in the bank, monthly cash outflows of $3,200, and monthly cash inflows of $1,200. What is its cash runway?',
      options: ['3.75 months', '6 months', '10 months', '12 months'],
      correctIndex: 1,
      conceptTag: 'Budgeting & Financial Statements',
      explanation: 'Monthly net burn = $3,200 − $1,200 = $2,000. Runway = $12,000 ÷ $2,000 = 6 months.',
    },
    {
      id: 'bfinal-8',
      pathwayId: 'finance_strategy',
      prompt:
        'Using the Rule of 72, approximately how long does an investment earning 9% compounded annually take to double?',
      options: ['6 years', '8 years', '12 years', '18 years'],
      correctIndex: 1,
      conceptTag: 'Investment Fundamentals',
      explanation: '72 ÷ 9 = 8 years approximately.',
    },
    {
      id: 'bfinal-9',
      pathwayId: 'opportunities_internships',
      prompt:
        'What is the key difference between a student innovation grant and an equity accelerator?',
      options: [
        'Grants are non-dilutive (0% equity taken); equity accelerators invest capital in exchange for partial company ownership.',
        'Grants always take 20% ownership.',
        'Accelerators never require applications.',
        'Both charge students upfront tuition to apply.',
      ],
      correctIndex: 0,
      conceptTag: 'Grants, Accelerators & Scam Protection',
      explanation: 'Grants require no ownership transfer; accelerators typically invest money in return for equity.',
    },
    {
      id: 'bfinal-10',
      pathwayId: 'opportunities_internships',
      prompt:
        'A recruiter emails an instant job offer with no real interview and sends a $2,400 check asking you to wire $1,600 to a software vendor. What is the right action?',
      options: [
        'Deposit the check and send the wire right away.',
        'Recognize it as a fake-check employment scam, refuse immediately, and never deposit the check.',
        'Keep $800 and wire the rest.',
        'Send your government ID and bank password to verify.',
      ],
      correctIndex: 1,
      conceptTag: 'Grants, Accelerators & Scam Protection',
      explanation: 'Fake-check equipment fraud is a widespread scam targeting students; legitimate employers never ask you to wire funds.',
    },
  ],
};

export function getBusinessPathwayById(id: BusinessPathwayId): BusinessPathway {
  return BUSINESS_PATHWAYS.find((p) => p.id === id) ?? BUSINESS_PATHWAYS[0];
}
