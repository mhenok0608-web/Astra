import type {
  ChineseCharBreakdown,
  HandwritingLanguage,
  HandwritingMode,
  HandwritingTargetItem,
} from '../types/handwriting';

/* ── Accurate stroke-order cell definitions (0..100 Tianzige space) ────────── */

const CHAR_HENG: ChineseCharBreakdown = {
  char: '一',
  pinyin: 'yī / héng',
  meaning: 'One / Horizontal stroke',
  strokeCount: 1,
  radical: '一',
  strokes: [
    {
      number: 1,
      name: '横 (Héng) — Horizontal',
      direction: 'Left → Right, slight upward tilt (2°–4°)',
      path: 'M 14 52 Q 50 49 86 48',
      startX: 14,
      startY: 52,
      labelX: 14,
      labelY: 38,
    },
  ],
};

const CHAR_SHU: ChineseCharBreakdown = {
  char: '丨',
  pinyin: 'shù',
  meaning: 'Vertical stroke',
  strokeCount: 1,
  radical: '丨',
  strokes: [
    {
      number: 1,
      name: '竖 (Shù) — Vertical',
      direction: 'Top → Bottom, straight centered spine',
      path: 'M 50 14 L 50 86',
      startX: 50,
      startY: 14,
      labelX: 62,
      labelY: 20,
    },
  ],
};

const CHAR_PIE: ChineseCharBreakdown = {
  char: '丿',
  pinyin: 'piě',
  meaning: 'Left-falling sweep stroke',
  strokeCount: 1,
  radical: '丿',
  strokes: [
    {
      number: 1,
      name: '撇 (Piě) — Left-falling',
      direction: 'Top-right → Bottom-left, gradually tapering',
      path: 'M 64 16 Q 55 56 20 85',
      startX: 64,
      startY: 16,
      labelX: 74,
      labelY: 22,
    },
  ],
};

const CHAR_DIAN: ChineseCharBreakdown = {
  char: '丶',
  pinyin: 'diǎn',
  meaning: 'Dot stroke',
  strokeCount: 1,
  radical: '丶',
  strokes: [
    {
      number: 1,
      name: '点 (Diǎn) — Dot',
      direction: 'Short press from upper-left → lower-right',
      path: 'M 38 34 Q 52 46 62 64',
      startX: 38,
      startY: 34,
      labelX: 30,
      labelY: 28,
    },
  ],
};

const CHAR_YI_ZHE: ChineseCharBreakdown = {
  char: '乙',
  pinyin: 'yǐ / zhé-gōu',
  meaning: 'Second / Turning-hook stroke',
  strokeCount: 1,
  radical: '乙',
  strokes: [
    {
      number: 1,
      name: '横折弯钩 (Héng-zhé-wān-gōu)',
      direction: 'Right → sweep down-left → curve flat right → small upward hook',
      path: 'M 22 22 L 66 20 Q 42 48 26 66 Q 22 76 38 78 L 72 78 L 76 62',
      startX: 22,
      startY: 22,
      labelX: 18,
      labelY: 15,
    },
  ],
};

const CHAR_XUE: ChineseCharBreakdown = {
  char: '学',
  pinyin: 'xué',
  meaning: 'To study / learn',
  strokeCount: 8,
  radical: '子 (child)',
  strokes: [
    { number: 1, name: '点 (Diǎn)', direction: 'Top-left short dot ↘', path: 'M 26 14 L 33 24', startX: 26, startY: 14, labelX: 20, labelY: 13 },
    { number: 2, name: '点 (Diǎn)', direction: 'Top-middle short dot ↘', path: 'M 46 11 L 52 21', startX: 46, startY: 11, labelX: 42, labelY: 9 },
    { number: 3, name: '撇 (Piě)', direction: 'Top-right short slash ↙', path: 'M 74 11 L 62 26', startX: 74, startY: 11, labelX: 80, labelY: 13 },
    { number: 4, name: '点 (Diǎn)', direction: 'Left roof drop ↓', path: 'M 19 31 L 16 44', startX: 19, startY: 31, labelX: 11, labelY: 34 },
    { number: 5, name: '横钩 (Héng-gōu)', direction: 'Crossbar → tiny downward hook', path: 'M 19 32 L 81 29 L 74 42', startX: 19, startY: 32, labelX: 85, labelY: 27 },
    { number: 6, name: '横撇 (Héng-piě)', direction: 'Short horizontal → angle down-left', path: 'M 32 46 L 66 44 L 50 58', startX: 32, startY: 46, labelX: 28, labelY: 44 },
    { number: 7, name: '弯钩 (Wān-gōu)', direction: 'Curved vertical belly → left hook', path: 'M 49 58 Q 56 76 49 89 L 40 81', startX: 49, startY: 58, labelX: 60, labelY: 79 },
    { number: 8, name: '横 (Héng)', direction: 'Wide horizontal crossbar through 子', path: 'M 18 66 L 82 64', startX: 18, startY: 66, labelX: 86, labelY: 67 },
  ],
};

const CHAR_XI: ChineseCharBreakdown = {
  char: '习',
  pinyin: 'xí',
  meaning: 'To practice / review',
  strokeCount: 3,
  radical: '乙 (second)',
  strokes: [
    { number: 1, name: '横折钩 (Héng-zhé-gōu)', direction: 'Right across top → down → left hook', path: 'M 22 22 L 78 20 L 74 84 L 60 74', startX: 22, startY: 22, labelX: 16, labelY: 16 },
    { number: 2, name: '点 (Diǎn)', direction: 'Inner upper-left dot ↘', path: 'M 32 38 L 46 48', startX: 32, startY: 38, labelX: 25, labelY: 36 },
    { number: 3, name: '提 (Tí)', direction: 'Rising upward stroke ↗', path: 'M 18 76 L 58 54', startX: 18, startY: 76, labelX: 13, labelY: 82 },
  ],
};

const CHAR_XIE: ChineseCharBreakdown = {
  char: '写',
  pinyin: 'xiě',
  meaning: 'To write',
  strokeCount: 5,
  radical: '冖 (cover)',
  strokes: [
    { number: 1, name: '点 (Diǎn)', direction: 'Left cover drop ↓', path: 'M 20 18 L 16 34', startX: 20, startY: 18, labelX: 12, labelY: 21 },
    { number: 2, name: '横钩 (Héng-gōu)', direction: 'Wide top cover → short hook', path: 'M 20 20 L 82 17 L 75 32', startX: 20, startY: 20, labelX: 85, labelY: 16 },
    { number: 3, name: '横 (Héng)', direction: 'Inner short horizontal', path: 'M 32 42 L 68 40', startX: 32, startY: 42, labelX: 26, labelY: 42 },
    { number: 4, name: '竖折折钩 (Shù-zhé-zhé-gōu)', direction: 'Down → right → down-right → upward hook', path: 'M 38 30 L 32 56 L 74 54 Q 72 78 64 87 L 52 79', startX: 38, startY: 30, labelX: 46, labelY: 30 },
    { number: 5, name: '横 (Héng)', direction: 'Final long horizontal baseline crossbar', path: 'M 14 70 L 86 68', startX: 14, startY: 70, labelX: 88, labelY: 72 },
  ],
};

const CHAR_ZHONG: ChineseCharBreakdown = {
  char: '中',
  pinyin: 'zhōng',
  meaning: 'Middle / Center',
  strokeCount: 4,
  radical: '丨 (line)',
  strokes: [
    { number: 1, name: '竖 (Shù)', direction: 'Left vertical wall of box ↓', path: 'M 22 32 L 26 62', startX: 22, startY: 32, labelX: 15, labelY: 40 },
    { number: 2, name: '横折 (Héng-zhé)', direction: 'Top horizontal → right vertical wall', path: 'M 22 33 L 78 30 L 74 60', startX: 22, startY: 33, labelX: 83, labelY: 33 },
    { number: 3, name: '横 (Héng)', direction: 'Close bottom of box left → right', path: 'M 26 60 L 74 58', startX: 26, startY: 60, labelX: 80, labelY: 63 },
    { number: 4, name: '竖 (Shù)', direction: 'Long straight center spine top → bottom', path: 'M 50 10 L 50 92', startX: 50, startY: 10, labelX: 58, labelY: 15 },
  ],
};

const CHAR_GUO: ChineseCharBreakdown = {
  char: '国',
  pinyin: 'guó',
  meaning: 'Country / Nation',
  strokeCount: 8,
  radical: '囗 (enclosure)',
  strokes: [
    { number: 1, name: '竖 (Shù)', direction: 'Outer left wall ↓', path: 'M 18 16 L 18 86', startX: 18, startY: 16, labelX: 11, labelY: 22 },
    { number: 2, name: '横折 (Héng-zhé)', direction: 'Outer top → outer right wall ↓', path: 'M 18 17 L 82 15 L 82 86', startX: 18, startY: 17, labelX: 87, labelY: 18 },
    { number: 3, name: '横 (Héng)', direction: 'Inner top stroke of 玉', path: 'M 32 33 L 68 31', startX: 32, startY: 33, labelX: 26, labelY: 33 },
    { number: 4, name: '横 (Héng)', direction: 'Inner middle stroke of 玉', path: 'M 34 50 L 66 49', startX: 34, startY: 50, labelX: 28, labelY: 50 },
    { number: 5, name: '竖 (Shù)', direction: 'Inner center vertical ↓', path: 'M 50 32 L 50 69', startX: 50, startY: 32, labelX: 55, labelY: 38 },
    { number: 6, name: '横 (Héng)', direction: 'Inner bottom stroke of 玉', path: 'M 29 69 L 71 67', startX: 29, startY: 69, labelX: 25, labelY: 71 },
    { number: 7, name: '点 (Diǎn)', direction: 'Small dot inside lower-right of 玉 ↘', path: 'M 60 55 L 66 63', startX: 60, startY: 55, labelX: 69, labelY: 58 },
    { number: 8, name: '横 (Héng)', direction: 'ALWAYS LAST: close outer bottom wall', path: 'M 18 84 L 82 83', startX: 18, startY: 84, labelX: 50, labelY: 94 },
  ],
};

/* ── Full Chinese HSK Curriculum ───────────────────────────────────────────── */

export const CHINESE_HANDWRITING_TARGETS: HandwritingTargetItem[] = [
  // Mode 1 — Basic Strokes & Radicals
  {
    id: 'zh-basic-heng',
    language: 'chinese',
    mode: 'basics',
    target: '一',
    label: '横 (Héng)',
    pinyin: 'yī / héng',
    meaning: 'Horizontal stroke · also means "one"',
    requiredStrokeCount: 1,
    cellCount: 1,
    chineseChars: [CHAR_HENG],
    howToDraw: [
      'Start firmly on the left-center of the Tianzige grid.',
      'Glide smoothly from left to right with a subtle upward tilt (about 2°–4°).',
      'Finish cleanly with a gentle press and stop — do not flick off the canvas.',
    ],
    commonMistakes: [
      'Tilting downward to the right makes characters look drooping.',
      'Curving like a rainbow instead of keeping a steady backbone.',
      'Drawing right-to-left (always horizontal left → right).',
    ],
  },
  {
    id: 'zh-basic-shu',
    language: 'chinese',
    mode: 'basics',
    target: '丨',
    label: '竖 (Shù)',
    pinyin: 'shù',
    meaning: 'Vertical stroke · backbone of characters',
    requiredStrokeCount: 1,
    cellCount: 1,
    chineseChars: [CHAR_SHU],
    howToDraw: [
      'Begin directly on the upper vertical center axis of the Tianzige.',
      'Pull straight downward with even steadiness toward the bottom center.',
      'Hold slightly at the bottom to anchor the stroke (or taper slightly for a needle vertical).',
    ],
    commonMistakes: [
      'Leaning diagonally left or right.',
      'Drawing bottom-to-top (always top → bottom).',
      'Starting too high or crowding the bottom edge.',
    ],
  },
  {
    id: 'zh-basic-pie',
    language: 'chinese',
    mode: 'basics',
    target: '丿',
    label: '丿 (Piě)',
    pinyin: 'piě',
    meaning: 'Left-falling sweep stroke',
    requiredStrokeCount: 1,
    cellCount: 1,
    chineseChars: [CHAR_PIE],
    howToDraw: [
      'Set down firmly upper-right of center.',
      'Sweep smoothly down and left in one continuous arc.',
      'Ease pressure toward the tip so the ending feels light and pointed.',
    ],
    commonMistakes: [
      'Making a stiff straight diagonal line with no gentle curve.',
      'Stopping bluntly instead of tapering.',
      'Starting from the bottom-left and drawing upward.',
    ],
  },
  {
    id: 'zh-basic-dian',
    language: 'chinese',
    mode: 'basics',
    target: '丶',
    label: '点 (Diǎn)',
    pinyin: 'diǎn',
    meaning: 'Dot stroke · compact teardrop',
    requiredStrokeCount: 1,
    cellCount: 1,
    chineseChars: [CHAR_DIAN],
    howToDraw: [
      'Touch lightly near the upper-left center.',
      'Move briefly down-right while gently increasing pressure.',
      'Stop cleanly to form a compact teardrop shape (not a flat dash or tiny speck).',
    ],
    commonMistakes: [
      'Drawing a microscopic dot that looks like an accidental tap.',
      'Stretching it too long so it looks like a full diagonal slash.',
    ],
  },
  {
    id: 'zh-basic-yi',
    language: 'chinese',
    mode: 'basics',
    target: '乙',
    label: '乙 (Zhé / Gōu)',
    pinyin: 'yǐ',
    meaning: 'Turning-hook stroke · radical "second"',
    requiredStrokeCount: 1,
    cellCount: 1,
    chineseChars: [CHAR_YI_ZHE],
    howToDraw: [
      'Complete the whole character in ONE unbroken stroke.',
      'Go across top (left → right), turn down-left along a smooth diagonal curve.',
      'Flatten across the bottom to the right, then flick a neat small hook straight upward.',
    ],
    commonMistakes: [
      'Breaking into 2 or 3 separate strokes (stroke count must be 1).',
      'Skipping the upward hook at the end.',
    ],
  },

  // Mode 2 — Whole Words & Characters
  {
    id: 'zh-word-xue',
    language: 'chinese',
    mode: 'words',
    target: '学',
    label: '学 (xué)',
    pinyin: 'xué',
    meaning: 'To study, to learn',
    requiredStrokeCount: 8,
    cellCount: 1,
    chineseChars: [CHAR_XUE],
    howToDraw: [
      'Write the 3 top dots/slash first: left dot → middle dot → right slash.',
      'Draw the cover 冖 (left dot, then wide horizontal-hook).',
      'Finish 子 inside: horizontal-left-fall, curved hook, and final wide crossbar through the middle.',
    ],
    commonMistakes: [
      'Missing one of the 3 top crown strokes (drawing 7 instead of 8 strokes).',
      'Writing the bottom horizontal crossbar BEFORE the curved vertical hook.',
      'Making the top crown wider than the cover 冖.',
    ],
  },
  {
    id: 'zh-word-xi',
    language: 'chinese',
    mode: 'words',
    target: '习',
    label: '习 (xí)',
    pinyin: 'xí',
    meaning: 'To practice, to review',
    requiredStrokeCount: 3,
    cellCount: 1,
    chineseChars: [CHAR_XI],
    howToDraw: [
      'Stroke 1: 横折钩 — across the top, straight down slightly inward, tiny hook left.',
      'Stroke 2: compact dot ↘ inside the upper-left area.',
      'Stroke 3: rising stroke 提 ↗ from lower-left up toward the center.',
    ],
    commonMistakes: [
      'Breaking the outer frame into two strokes instead of one continuous 横折钩.',
      'Making the bottom stroke fall downward instead of rising up-right.',
    ],
  },
  {
    id: 'zh-word-xie',
    language: 'chinese',
    mode: 'words',
    target: '写',
    label: '写 (xiě)',
    pinyin: 'xiě',
    meaning: 'To write',
    requiredStrokeCount: 5,
    cellCount: 1,
    chineseChars: [CHAR_XIE],
    howToDraw: [
      'Start with the 2-stroke roof cover 冖 (left drop, wide top with tiny hook).',
      'Add the short inner horizontal stroke.',
      'Draw the turning frame (竖折折钩) down → right → down-right → small hook.',
      'Finish with the wide horizontal crossbar across the lower portion.',
    ],
    commonMistakes: [
      'Confusing the 2-stroke cover 冖 with the 3-stroke roof 宀 (extra top dot).',
      'Drawing the bottom crossbar too short or before the turning frame.',
    ],
  },
  {
    id: 'zh-word-zhongguo',
    language: 'chinese',
    mode: 'words',
    target: '中国',
    label: '中国 (zhōng guó)',
    pinyin: 'zhōng guó',
    meaning: 'China',
    requiredStrokeCount: 12,
    cellCount: 2,
    chineseChars: [CHAR_ZHONG, CHAR_GUO],
    howToDraw: [
      'Left box (中, 4 strokes): left wall → top+right wall → close box → long center vertical spine LAST.',
      'Right box (国, 8 strokes): outer left wall → outer top+right wall → inner 玉 (top, middle, center vertical, bottom, dot) → close outer bottom wall LAST.',
      'Keep 中 slightly narrower and 国 well-proportioned inside its square.',
    ],
    commonMistakes: [
      'Closing the bottom of 国 BEFORE writing 玉 inside (classic stroke-order rule: close the box last!).',
      'Forgetting the small dot inside 玉 (writing 王 instead of 玉 — 11 strokes instead of 12).',
      'Running the center vertical of 中 off-center.',
    ],
  },

  // Mode 3 — Full Sentences
  {
    id: 'zh-sent-1',
    language: 'chinese',
    mode: 'sentences',
    target: '我学习中文。',
    label: 'Sentence 1 · Beginner',
    pinyin: 'Wǒ xué xí zhōng wén.',
    meaning: 'I study Chinese.',
    requiredStrokeCount: 26,
    cellCount: 6,
    howToDraw: [
      'Space each character evenly along the sentence boxes (1 character per square).',
      'Remember exact counts: 我(7) · 学(8) · 习(3) · 中(4) · 文(4) · 句号(。).',
      'Keep character centers aligned horizontally across the middle guideline.',
    ],
    commonMistakes: [
      'Missing the dot inside 玉 or mixing up stroke proportions between 学 and 习.',
      'Writing full stop as a solid dot (.) instead of Chinese hollow circle (。).',
    ],
    dictationText: '我学习中文。',
  },
  {
    id: 'zh-sent-2',
    language: 'chinese',
    mode: 'sentences',
    target: '每天练习写汉字。',
    label: 'Sentence 2 · Daily Practice',
    pinyin: 'Měi tiān liàn xí xiě hàn zì.',
    meaning: 'Practice writing Chinese characters every day.',
    requiredStrokeCount: 39,
    cellCount: 8,
    howToDraw: [
      'Keep compound left-right characters like 练 and 汉 balanced with narrow left radicals.',
      'Keep top-bottom characters like 写 and 字 aligned along the center spine.',
      'Maintain consistent character height from left to right.',
    ],
    commonMistakes: [
      'Drawing left-right radicals too wide so the character spills outside its box.',
      'Forgetting the dot in 练 or extra strokes inside 写.',
    ],
    dictationText: '每天练习写汉字。',
  },
  {
    id: 'zh-sent-3',
    language: 'chinese',
    mode: 'sentences',
    target: '我想去中国大学。',
    label: 'Sentence 3 · University Goal',
    pinyin: 'Wǒ xiǎng qù zhōng guó dà xué.',
    meaning: 'I want to go to a university in China.',
    requiredStrokeCount: 47,
    cellCount: 8,
    howToDraw: [
      'Watch balance in 想 (top 相, bottom heart radical 心 — spread the 3 dots evenly).',
      'Keep 国 inner 玉 neatly tucked inside the outer enclosure before closing the base.',
    ],
    commonMistakes: [
      'Skipping the dot inside 国 or crowding 想 into a tiny top half.',
      'Drawing 大 crookedly (keep horizontal slightly high and legs symmetric).',
    ],
    dictationText: '我想去中国大学。',
  },
  {
    id: 'zh-sent-4',
    language: 'chinese',
    mode: 'sentences',
    target: '你好，我很高兴认识你。',
    label: 'Sentence 4 · Natural Greeting',
    pinyin: 'Nǐ hǎo, wǒ hěn gāo xìng rèn shí nǐ.',
    meaning: 'Hello, I am very glad to meet you.',
    requiredStrokeCount: 68,
    cellCount: 11,
    howToDraw: [
      'Focus on clear radical spacing in 你, 好, 很, 认, 识.',
      'Give the speech radical 讠 in 认 and 识 a clean dot and turning stroke.',
    ],
    commonMistakes: [
      'Merging two-part characters too tightly or tilting baselines across a long sentence.',
      'Omitting the inner strokes of 高.',
    ],
    dictationText: '你好，我很高兴认识你。',
  },
];

/* ── Full German TestDaF / DSH Curriculum ──────────────────────────────────── */

export const GERMAN_HANDWRITING_TARGETS: HandwritingTargetItem[] = [
  // Mode 1 — Letters, Umlauts & Eszett
  {
    id: 'de-basic-ae-lower',
    language: 'german',
    mode: 'basics',
    target: 'ä',
    label: 'ä (a-Umlaut)',
    meaning: 'Lowercase a-Umlaut — changes pronunciation toward "eh/air"',
    germanFocus: ['umlaut'],
    howToDraw: [
      'Write a clean rounded lowercase "a" between the midline and baseline.',
      'Place two small, distinct, evenly spaced dots directly above the center of the letter — floating just below the ascender line.',
      'Never draw a straight bar or giant circles that look like accents.',
    ],
    cursiveTip: 'Finish the tail of "a" with a light upward connector, lift the pen, then place both umlaut dots cleanly above.',
    commonMistakes: [
      'Forgetting one or both dots (turns "käme" into "kame").',
      'Placing dots way off to the right or connected as a flat dash.',
    ],
  },
  {
    id: 'de-basic-oe-lower',
    language: 'german',
    mode: 'basics',
    target: 'ö',
    label: 'ö (o-Umlaut)',
    meaning: 'Lowercase o-Umlaut — rounded front vowel',
    germanFocus: ['umlaut'],
    howToDraw: [
      'Form a balanced closed oval "o" sitting firmly on the baseline.',
      'Add two crisp dots symmetrically above the top curve of the "o".',
    ],
    cursiveTip: 'In cursive, close the oval at the top and lead out rightward before dotting above.',
    commonMistakes: [
      'Leaving the top of "o" open so it resembles "u" or "ü".',
      'Placing the dots inside the oval instead of clearly above it.',
    ],
  },
  {
    id: 'de-basic-ue-lower',
    language: 'german',
    mode: 'basics',
    target: 'ü',
    label: 'ü (u-Umlaut)',
    meaning: 'Lowercase u-Umlaut — rounded high vowel',
    germanFocus: ['umlaut'],
    howToDraw: [
      'Write a steady lowercase "u" with a neat downstroke stem on the right.',
      'Add two distinct dots directly above the open bowl (distinct from a flat bar).',
    ],
    cursiveTip: 'Traditional German writers sometimes add a slight curve above "u" in fast script — here, practice two clear readable dots for exam legibility.',
    commonMistakes: [
      'Confusing "ü" with "u" (e.g., "schon" vs. "schön", "Bruder" vs. "Brüder").',
      'Dropping the right vertical stem so it looks like a wide "v".',
    ],
  },
  {
    id: 'de-basic-eszett',
    language: 'german',
    mode: 'basics',
    target: 'ß',
    label: 'ß (Eszett / Scharfes S)',
    meaning: 'Sharp S after long vowels or diphthongs (e.g., Straße, groß)',
    germanFocus: ['eszett'],
    howToDraw: [
      'Start below the baseline (descender zone) or straight from the baseline depending on style, rising smoothly up to the ascender line.',
      'Arch cleanly over the top like a lowercase "f" or tall "s".',
      'Form a small upper loop/bump at the midline, then curve back into a rounded lower loop stopping slightly open at the bottom.',
    ],
    cursiveTip: 'Keep the left vertical spine tall and straight; never write a closed uppercase "B" sitting flat on the baseline.',
    commonMistakes: [
      'Writing "B" instead of "ß" (a true "ß" stays open at the bottom left and rises tall).',
      'Drawing "ß" too short (same height as "a" instead of ascender height).',
    ],
  },
  {
    id: 'de-basic-ae-upper',
    language: 'german',
    mode: 'basics',
    target: 'Ä',
    label: 'Ä (Capital A-Umlaut)',
    meaning: 'Uppercase A-Umlaut — used at sentence starts and noun initials (Ärzte)',
    germanFocus: ['umlaut', 'capitalization'],
    howToDraw: [
      'Write a crisp tall capital "A" spanning baseline to ascender line.',
      'Center both umlaut dots cleanly above the apex — avoid crowding the tip.',
    ],
    cursiveTip: 'Keep the crossbar balanced at midline height and float both dots clearly above.',
    commonMistakes: [
      'Making capital "Ä" the same height as lowercase "ä".',
      'Omitting the dots at the start of capitalized nouns.',
    ],
  },
  {
    id: 'de-basic-oe-upper',
    language: 'german',
    mode: 'basics',
    target: 'Ö',
    label: 'Ö (Capital O-Umlaut)',
    meaning: 'Uppercase O-Umlaut (e.g., Österreich, Öffentlichkeit)',
    germanFocus: ['umlaut', 'capitalization'],
    howToDraw: [
      'Draw a generous tall oval "O" from baseline to ascender line.',
      'Add two crisp dots horizontally centered above the top rim.',
    ],
    cursiveTip: 'Slightly tilt the oval rightward in cursive for natural German rhythm.',
    commonMistakes: [
      'Writing a tiny lowercase "ö" where a capital noun initial is required.',
    ],
  },
  {
    id: 'de-basic-ue-upper',
    language: 'german',
    mode: 'basics',
    target: 'Ü',
    label: 'Ü (Capital U-Umlaut)',
    meaning: 'Uppercase U-Umlaut (e.g., Übung, Universität)',
    germanFocus: ['umlaut', 'capitalization'],
    howToDraw: [
      'Draw a tall capital "U" touching both the baseline and ascender line.',
      'Center two distinct dots directly above the open top.',
    ],
    cursiveTip: 'Add a subtle finishing downstroke/tail on the right side for natural German cursive flow.',
    commonMistakes: [
      'Writing lowercase "ü" at the start of "Übung".',
      'Squeezing the dots sideways off the letter.',
    ],
  },

  // Mode 2 — Complete German Words
  {
    id: 'de-word-strasse',
    language: 'german',
    mode: 'words',
    target: 'Straße',
    label: 'Straße',
    meaning: 'street (noun — capitalized + Eszett ß)',
    germanFocus: ['eszett', 'noun_cap', 'spelling'],
    grammarNote: 'Feminine noun: die Straße. Long "a" → requires ß (never "ss" in standard German).',
    howToDraw: [
      'Start with a tall capital "S" (German noun capitalization!).',
      'Keep "tr" and "a" resting evenly on the baseline.',
      'Write a tall, clear "ß" with an open lower curve, then finish with lowercase "e".',
    ],
    cursiveTip: 'Connect S-t-r-a smoothly, lift slightly before forming the tall spine of ß, then join out to "e".',
    commonMistakes: [
      'Writing lowercase "straße" (missing noun capitalization).',
      'Writing "Strasse" instead of "Straße" or shaping "ß" like "B".',
    ],
  },
  {
    id: 'de-word-universitaet',
    language: 'german',
    mode: 'words',
    target: 'Universität',
    label: 'Universität',
    meaning: 'university (academic noun — capital U + ä)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Feminine noun: die Universität. Essential TestDaF/DSH vocabulary.',
    howToDraw: [
      'Begin with a tall capital "U".',
      'Keep the dot on "i" small and centered above "i" — don’t drift into neighboring letters.',
      'Place TWO crisp umlaut dots above "ä" and cross the final "t" cleanly.',
    ],
    cursiveTip: 'Keep letter heights steady across the long word; slow down at "i-t-ä-t" so dots and crossbars don’t collide.',
    commonMistakes: [
      'Forgetting the umlaut on "ä" ("Universitat" is misspelled).',
      'Lowercase initial "u" on a noun.',
    ],
  },
  {
    id: 'de-word-uebung',
    language: 'german',
    mode: 'words',
    target: 'Übung',
    label: 'Übung',
    meaning: 'exercise / practice (noun — capital Ü)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Feminine noun: die Übung (plural: die Übungen).',
    howToDraw: [
      'Write a tall capital "Ü" with clear twin dots above.',
      'Lowercase "b" rises to the ascender; lowercase "g" descends cleanly below the baseline.',
    ],
    cursiveTip: 'Keep the descender loop of "g" balanced below the line without colliding with the line underneath.',
    commonMistakes: [
      'Missing the umlaut dots on initial "Ü".',
      'Writing "ubung" lowercase.',
    ],
  },
  {
    id: 'de-word-loesung',
    language: 'german',
    mode: 'words',
    target: 'Lösung',
    label: 'Lösung',
    meaning: 'solution (noun — capital L + ö)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Feminine noun: die Lösung (very frequent in TestDaF/DSH instructions).',
    howToDraw: [
      'Tall capital "L" anchoring the word.',
      'Rounded "ö" with two crisp dots placed directly above it.',
      'Finish cleanly with descending "g".',
    ],
    cursiveTip: 'Connect "L-ö-s-u-n-g" smoothly with a short upward exit from "ö".',
    commonMistakes: [
      'Forgetting the umlaut in "Lösung" → "Losung" (different meaning!).',
      'Forgetting to capitalize the noun.',
    ],
  },
  {
    id: 'de-word-gespraech',
    language: 'german',
    mode: 'words',
    target: 'Gespräch',
    label: 'Gespräch',
    meaning: 'conversation / interview (noun — capital G + ä)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Neuter noun: das Gespräch.',
    howToDraw: [
      'Tall capital "G", lowercase "e-s", descending "p", low "r".',
      'Clear "ä" with two distinct dots above, then "c" and tall "h".',
    ],
    cursiveTip: 'Give the ascender of "h" full height so it balances the descender of "p".',
    commonMistakes: [
      'Misspelling "ä" as "a" or "e".',
      'Forgetting noun capitalization.',
    ],
  },
  {
    id: 'de-word-groesse',
    language: 'german',
    mode: 'words',
    target: 'Größe',
    label: 'Größe',
    meaning: 'size / height (noun — capital G + ö + ß!)',
    germanFocus: ['umlaut', 'eszett', 'noun_cap', 'spelling'],
    grammarNote: 'Feminine noun: die Größe. Combines BOTH umlaut (ö) and Eszett (ß).',
    howToDraw: [
      'Capital "G", then lowercase "r" and rounded "ö" with clear twin dots.',
      'Tall open "ß" rising above the midline, finishing with lowercase "e".',
    ],
    cursiveTip: 'Separate the two special marks mentally: dot "ö" neatly after writing, keep "ß" tall and unmistakably distinct from "B".',
    commonMistakes: [
      'Missing the umlaut on "ö" OR writing "ss" instead of "ß".',
      'Making "ß" look like uppercase "B".',
    ],
  },
  {
    id: 'de-word-maedchen',
    language: 'german',
    mode: 'words',
    target: 'Mädchen',
    label: 'Mädchen',
    meaning: 'girl (neuter noun — capital M + ä)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Neuter noun: das Mädchen (diminutive -chen always makes nouns neuter).',
    howToDraw: [
      'Tall capital "M", rounded "ä" with clear dots, tall "d", low "c", tall "h", finish "en".',
    ],
    cursiveTip: 'Keep "M" peaks balanced at the top line and "d"/"h" stems parallel.',
    commonMistakes: [
      'Omitting umlaut on "ä".',
      'Lowercase "m" on a noun.',
    ],
  },
  {
    id: 'de-word-buero',
    language: 'german',
    mode: 'words',
    target: 'Büro',
    label: 'Büro',
    meaning: 'office (noun — capital B + ü)',
    germanFocus: ['umlaut', 'noun_cap', 'spelling'],
    grammarNote: 'Neuter noun: das Büro.',
    howToDraw: [
      'Tall closed capital "B" — compare its shape directly with "ß" so you never confuse them!',
      'Write "ü" with crisp twin dots, short "r", and rounded "o".',
    ],
    cursiveTip: 'Note how capital "B" sits squarely on the baseline with two rounded closed bellies, unlike open "ß".',
    commonMistakes: [
      'Forgetting the umlaut on "ü".',
      'Confusing "ü" and "u" dots/shape.',
    ],
  },

  // Mode 3 — Full German Sentences
  {
    id: 'de-sent-1',
    language: 'german',
    mode: 'sentences',
    target: 'Ich übe jeden Tag Deutsch für die Universität.',
    label: 'Sentence 1 · Study Habit',
    meaning: 'I practice German every day for university.',
    germanFocus: ['umlaut', 'noun_cap', 'spelling', 'grammar'],
    grammarNote: 'Capitalize ALL nouns: Tag, Deutsch, Universität. Keep umlauts crisp on "übe", "für", and "Universität".',
    howToDraw: [
      'Write steadily on the baseline with consistent spaces between words.',
      'Check every noun starts with a capital letter (Tag, Deutsch, Universität).',
      'Double-check all THREE umlauts: übe · für · Universität.',
    ],
    cursiveTip: 'Use a steady slight rightward slant (~5°–8°) across the full sentence for effortless rhythm.',
    commonMistakes: [
      'Missing noun capitals ("tag", "universität").',
      'Forgetting one of the three umlauts (ü, ü, ä).',
    ],
    dictationText: 'Ich übe jeden Tag Deutsch für die Universität.',
  },
  {
    id: 'de-sent-2',
    language: 'german',
    mode: 'sentences',
    target: 'Die Straße ist groß und sehr ruhig.',
    label: 'Sentence 2 · Eszett Focus',
    meaning: 'The street is large and very quiet.',
    germanFocus: ['eszett', 'noun_cap', 'spelling', 'grammar'],
    grammarNote: 'Both "Straße" and "groß" take ß after long vowels. "Straße" is a noun → capitalized; "groß" is an adjective → lowercase.',
    howToDraw: [
      'Keep both "ß" tall and clearly distinct from "B".',
      'Capitalize "Die" (sentence start) and "Straße" (noun), NOT "groß".',
    ],
    commonMistakes: [
      'Writing "Strasse" or "gross" instead of ß.',
      'Capitalizing adjectives like "Groß" when not used as a noun.',
    ],
    dictationText: 'Die Straße ist groß und sehr ruhig.',
  },
  {
    id: 'de-sent-3',
    language: 'german',
    mode: 'sentences',
    target: 'Können Sie mir die Lösung erklären?',
    label: 'Sentence 3 · Polite Question',
    meaning: 'Can you explain the solution to me?',
    germanFocus: ['umlaut', 'noun_cap', 'spelling', 'grammar'],
    grammarNote: 'Formal "Sie" is always capitalized. Three umlauts: Können, Lösung, erklären.',
    howToDraw: [
      'Watch capitals: "Können" (sentence start), formal "Sie", and noun "Lösung".',
      'Check all three umlauts carefully before submitting.',
    ],
    commonMistakes: [
      'Writing formal "sie" lowercase (changes meaning to "she/they").',
      'Omitting umlauts in "Können", "Lösung", or "erklären".',
    ],
    dictationText: 'Können Sie mir die Lösung erklären?',
  },
  {
    id: 'de-sent-4',
    language: 'german',
    mode: 'sentences',
    target: 'Überprüfen Sie bitte die Groß- und Kleinschreibung.',
    label: 'Sentence 4 · TestDaF Accuracy',
    meaning: 'Please check capitalization and spelling.',
    germanFocus: ['umlaut', 'eszett', 'noun_cap', 'spelling', 'grammar'],
    grammarNote: 'Combines capital Ü, lowercase ü, formal Sie, ß in Groß-, and hyphenated compound nouns.',
    howToDraw: [
      'Write a tall capital "Ü" with twin dots on "Überprüfen".',
      'Keep the hyphen neatly at midline height after "Groß-".',
    ],
    commonMistakes: [
      'Dropping the hyphen or Eszett in "Groß-".',
      'Missing umlauts on "Überprüfen" (both Ü and ü!).',
    ],
    dictationText: 'Überprüfen Sie bitte die Groß- und Kleinschreibung.',
  },
];

export function getHandwritingTargets(
  language: HandwritingLanguage,
  mode?: HandwritingMode
): HandwritingTargetItem[] {
  const pool =
    language === 'chinese' ? CHINESE_HANDWRITING_TARGETS : GERMAN_HANDWRITING_TARGETS;
  return mode ? pool.filter((item) => item.mode === mode) : pool;
}

export function findHandwritingTarget(
  language: HandwritingLanguage,
  targetId?: string
): HandwritingTargetItem | undefined {
  if (!targetId) return undefined;
  return getHandwritingTargets(language).find((t) => t.id === targetId);
}
