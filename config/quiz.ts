/**
 * LOCK-IN METER — onboarding stats configuration
 * ==============================================
 * Everything about scoring lives in this one file: the four lock types
 * (arenas), every stat we ask for and how each number turns into points, the
 * tiers, the bigback bonus, tips, and the consent-screen demographics.
 *
 * Change things here; the screens and the scoring code read from it.
 *
 * HOW SCORING WORKS
 * - Onboarding asks for real numbers (screen time, lifts, GPA, sleep…), not
 *   opinions. Each scored stat becomes 0–10 points using its bands.
 * - Optional stats you skip are left out, not counted as zero.
 * - A type's sub-score (0–100) = average points of the stats you gave × 10.
 * - The arenas you pick at the start count double in the LOCK-IN SCORE
 *   (FOCUS_WEIGHT). Pick none and all four count the same.
 * - Lifts are scored relative to bodyweight, with separate standards for men
 *   and women; if sex is skipped we average the two.
 * - Bigback stats never touch the Lock-In Score; they make a separate
 *   "BIGBACK LEVEL" (1–10) just for fun.
 */

// ---------------------------------------------------------------------------
// Types (you shouldn't need to edit these)
// ---------------------------------------------------------------------------

export type TypeId = 'physical' | 'academic' | 'screen' | 'spiritual';
export type Units = 'imperial' | 'metric';

/** A number gets the points of the first band whose `upTo` it does not exceed. */
export type Band = { upTo: number; points: number };

export type ChoiceOption = { label: string; short: string; points: number };

export type StatInput =
  /** Typed number. `metricUnit` is shown instead of `unit` in metric mode. `time` accepts 7:30 style entries (stored as minutes). */
  | { kind: 'number'; unit: string; metricUnit?: string; min: number; max: number; decimals?: boolean; time?: boolean; placeholder?: string }
  /** − value + for small whole numbers. */
  | { kind: 'stepper'; min: number; max: number; step: number; default: number; unit: string; maxLabel?: string }
  | { kind: 'choice'; options: ChoiceOption[] }
  /** ft + in (imperial, stored as total inches) or cm (metric). */
  | { kind: 'height' };

export type Stat = {
  id: string;
  /** Which lock type it belongs to, or 'bigback' for the unscored bonus. */
  type: TypeId | 'bigback';
  /** Row label on the stat sheet. */
  label: string;
  /** Short label for the subject file, data stream and report. */
  fileLabel: string;
  /** Where to find the number, e.g. which settings screen. */
  where?: string;
  /** Required stats must be filled to continue. Everything else can be skipped. */
  required?: boolean;
  /** false = recorded on your file but never scored (height, weight, sex). */
  scored?: boolean;
  input: StatInput;
  /** Points bands. */
  bands?: Band[];
  /** Bands for women when they differ (lifts, run times). */
  femaleBands?: Band[];
  /** Score value ÷ bodyweight instead of the raw value (lifts). */
  perBodyweight?: boolean;
};

// ---------------------------------------------------------------------------
// Lock types (arenas) and weights
// ---------------------------------------------------------------------------

export const LOCK_TYPES: Record<
  TypeId,
  { label: string; sheet: string; blurb: string; lockType: string; weight: number; strengthLine: string; tips: string[] }
> = {
  physical: {
    label: 'Physical',
    sheet: 'Body stats',
    blurb: 'Lifts, cardio, steps and sleep.',
    lockType: 'PHYSICALLY LOCKED',
    weight: 1,
    strengthLine: 'You train, you recover, and the numbers show it.',
    tips: [
      'Add one lifting or cardio day this week and write the numbers down.',
      'Get to 7,000 steps: a 20-minute walk after one meal does most of it.',
    ],
  },
  academic: {
    label: 'Academic / Career',
    sheet: 'Academic stats',
    blurb: 'GPA, deep work hours, deadlines and career moves.',
    lockType: 'ACADEMICALLY LOCKED',
    weight: 1,
    strengthLine: 'You put in the hours and you hit your deadlines.',
    tips: [
      'Do one 45-minute session a day with your phone in another room.',
      'Send one application or message one person in your field this week.',
    ],
  },
  screen: {
    label: 'Screen / Social',
    sheet: 'Screen stats',
    blurb: 'Screen time, pickups and social media hours.',
    lockType: 'OFFLINE LOCKED',
    weight: 1,
    strengthLine: 'Your phone works for you, not the other way round.',
    tips: [
      'Set a 30-minute daily limit on your most-used social app.',
      'Charge your phone outside your bedroom so the first hour is yours.',
    ],
  },
  spiritual: {
    label: 'Spiritual / Mind',
    sheet: 'Mind stats',
    blurb: 'Meditation or prayer, reading, reflection and real-life time.',
    lockType: 'SPIRITUALLY LOCKED',
    weight: 1,
    strengthLine: 'You make room for what matters, offline.',
    tips: [
      'Try 5 quiet minutes a day: prayer, meditation, journaling or a walk.',
      'Read 10 pages before bed instead of scrolling.',
    ],
  },
};

export const TYPE_ORDER: TypeId[] = ['physical', 'academic', 'screen', 'spiritual'];

/** Weight multiplier for the arenas a user picks during onboarding. */
export const FOCUS_WEIGHT = 2;

/** If all four sub-scores are within this many points, the lock type is "FULLY LOCKED". */
export const FULLY_LOCKED_SPREAD = 10;
export const FULLY_LOCKED_LABEL = 'FULLY LOCKED';

/** Sex option index → which strength standards to use. */
export const SEX_OPTIONS: ChoiceOption[] = [
  { label: 'Male', short: 'male', points: 0 },
  { label: 'Female', short: 'female', points: 0 },
  { label: 'Skip', short: 'skipped', points: 0 },
];

const SCREEN_WHERE = 'iPhone: Settings → Screen Time → See All Activity. Android: Settings → Digital Wellbeing. Use the daily average.';

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export const STATS: Stat[] = [
  // ---------------- PHYSICAL ----------------
  {
    id: 'sex',
    type: 'physical',
    label: 'Sex',
    fileLabel: 'SEX',
    where: 'Only used to pick strength and run standards.',
    scored: false,
    input: { kind: 'choice', options: SEX_OPTIONS },
  },
  { id: 'height', type: 'physical', label: 'Height', fileLabel: 'HEIGHT', scored: false, input: { kind: 'height' } },
  {
    id: 'weight',
    type: 'physical',
    label: 'Bodyweight',
    fileLabel: 'WEIGHT',
    where: 'Never scored. Used to score your lifts.',
    scored: false,
    input: { kind: 'number', unit: 'lb', metricUnit: 'kg', min: 60, max: 600, decimals: true },
  },
  {
    id: 'bench',
    type: 'physical',
    label: 'Bench press max',
    fileLabel: 'BENCH',
    where: 'Best single rep. Skip if you don’t lift.',
    perBodyweight: true,
    input: { kind: 'number', unit: 'lb', metricUnit: 'kg', min: 0, max: 1000, decimals: true },
    bands: [
      { upTo: 0.5, points: 1 },
      { upTo: 0.75, points: 3 },
      { upTo: 1, points: 5 },
      { upTo: 1.25, points: 7 },
      { upTo: 1.5, points: 9 },
      { upTo: 99, points: 10 },
    ],
    femaleBands: [
      { upTo: 0.3, points: 1 },
      { upTo: 0.5, points: 3 },
      { upTo: 0.65, points: 5 },
      { upTo: 0.8, points: 7 },
      { upTo: 1, points: 9 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'squat',
    type: 'physical',
    label: 'Squat max',
    fileLabel: 'SQUAT',
    where: 'Best single rep. Skip if you don’t lift.',
    perBodyweight: true,
    input: { kind: 'number', unit: 'lb', metricUnit: 'kg', min: 0, max: 1500, decimals: true },
    bands: [
      { upTo: 0.75, points: 1 },
      { upTo: 1, points: 3 },
      { upTo: 1.25, points: 5 },
      { upTo: 1.5, points: 7 },
      { upTo: 2, points: 9 },
      { upTo: 99, points: 10 },
    ],
    femaleBands: [
      { upTo: 0.5, points: 1 },
      { upTo: 0.75, points: 3 },
      { upTo: 1, points: 5 },
      { upTo: 1.25, points: 7 },
      { upTo: 1.5, points: 9 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'mile',
    type: 'physical',
    label: '1-mile run time',
    fileLabel: 'MILE',
    where: 'Type minutes:seconds, like 8:30. 1 mile = 1.6 km.',
    input: { kind: 'number', unit: 'min', min: 3, max: 30, time: true, placeholder: '8:30' },
    bands: [
      { upTo: 6, points: 10 },
      { upTo: 7, points: 9 },
      { upTo: 8, points: 7 },
      { upTo: 9, points: 5 },
      { upTo: 10.5, points: 4 },
      { upTo: 12, points: 2 },
      { upTo: 99, points: 1 },
    ],
    femaleBands: [
      { upTo: 7, points: 10 },
      { upTo: 8, points: 9 },
      { upTo: 9, points: 7 },
      { upTo: 10, points: 5 },
      { upTo: 11.5, points: 4 },
      { upTo: 13, points: 2 },
      { upTo: 99, points: 1 },
    ],
  },
  {
    id: 'workout_days',
    type: 'physical',
    label: 'Workouts per week',
    fileLabel: 'WORKOUTS',
    required: true,
    input: { kind: 'stepper', min: 0, max: 7, step: 1, default: 2, unit: '/wk' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 1, points: 3 },
      { upTo: 2, points: 5 },
      { upTo: 3, points: 7 },
      { upTo: 4, points: 9 },
      { upTo: 7, points: 10 },
    ],
  },
  {
    id: 'steps',
    type: 'physical',
    label: 'Daily steps',
    fileLabel: 'STEPS',
    where: 'iPhone: Health → Steps. Android: Google Fit. Use the weekly average.',
    required: true,
    input: { kind: 'number', unit: 'steps', min: 0, max: 60000, placeholder: '6500' },
    bands: [
      { upTo: 2000, points: 1 },
      { upTo: 4000, points: 3 },
      { upTo: 6000, points: 5 },
      { upTo: 8000, points: 7 },
      { upTo: 10000, points: 9 },
      { upTo: 999999, points: 10 },
    ],
  },
  {
    id: 'sleep',
    type: 'physical',
    label: 'Sleep per night',
    fileLabel: 'SLEEP',
    where: 'Your average. A watch or Health → Sleep has it.',
    required: true,
    input: { kind: 'number', unit: 'h', min: 0, max: 16, decimals: true, placeholder: '7' },
    bands: [
      { upTo: 4.5, points: 0 },
      { upTo: 5.5, points: 3 },
      { upTo: 6.5, points: 6 },
      { upTo: 6.9, points: 8 },
      { upTo: 9, points: 10 },
      { upTo: 10, points: 7 },
      { upTo: 99, points: 4 },
    ],
  },

  // ---------------- ACADEMIC / CAREER ----------------
  {
    id: 'gpa',
    type: 'academic',
    label: 'GPA',
    fileLabel: 'GPA',
    where: 'On a 4.0 scale. Skip if you’ve graduated.',
    input: { kind: 'number', unit: '/ 4.0', min: 0, max: 5, decimals: true, placeholder: '3.4' },
    bands: [
      { upTo: 2, points: 2 },
      { upTo: 2.5, points: 4 },
      { upTo: 3, points: 6 },
      { upTo: 3.3, points: 7 },
      { upTo: 3.6, points: 8 },
      { upTo: 3.8, points: 9 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'iq',
    type: 'academic',
    label: 'IQ',
    fileLabel: 'IQ',
    where: 'Only if you’ve taken a real test. Skip otherwise.',
    input: { kind: 'number', unit: '', min: 50, max: 200, placeholder: '115' },
    bands: [
      { upTo: 89, points: 3 },
      { upTo: 109, points: 5 },
      { upTo: 119, points: 7 },
      { upTo: 129, points: 9 },
      { upTo: 999, points: 10 },
    ],
  },
  {
    id: 'deep_work',
    type: 'academic',
    label: 'Deep work per day',
    fileLabel: 'DEEP WORK',
    where: 'Hours of focused study or work, phone away.',
    required: true,
    input: { kind: 'number', unit: 'h', min: 0, max: 16, decimals: true, placeholder: '2.5' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 0.5, points: 1 },
      { upTo: 1.5, points: 3 },
      { upTo: 2.5, points: 5 },
      { upTo: 3.5, points: 7 },
      { upTo: 5.5, points: 9 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'late',
    type: 'academic',
    label: 'Late or missed deadlines',
    fileLabel: 'LATE',
    where: 'In the last 30 days. Classes and work.',
    required: true,
    input: { kind: 'stepper', min: 0, max: 10, step: 1, default: 0, unit: '/30d', maxLabel: '10+' },
    bands: [
      { upTo: 0, points: 10 },
      { upTo: 1, points: 7 },
      { upTo: 2, points: 5 },
      { upTo: 4, points: 3 },
      { upTo: 99, points: 0 },
    ],
  },
  {
    id: 'career',
    type: 'academic',
    label: 'Career moves',
    fileLabel: 'CAREER MOVES',
    where: 'Last 90 days: applications, coffee chats, projects shipped, certificates.',
    input: { kind: 'number', unit: '/90d', min: 0, max: 500, placeholder: '4' },
    bands: [
      { upTo: 0, points: 1 },
      { upTo: 2, points: 4 },
      { upTo: 5, points: 6 },
      { upTo: 10, points: 8 },
      { upTo: 99999, points: 10 },
    ],
  },

  // ---------------- SCREEN / SOCIAL ----------------
  {
    id: 'screen_time',
    type: 'screen',
    label: 'Daily screen time',
    fileLabel: 'SCREEN TIME',
    where: SCREEN_WHERE,
    required: true,
    input: { kind: 'number', unit: 'h', min: 0, max: 24, decimals: true, placeholder: '4.5' },
    bands: [
      { upTo: 2, points: 10 },
      { upTo: 3, points: 8 },
      { upTo: 4, points: 6 },
      { upTo: 5, points: 4 },
      { upTo: 6, points: 3 },
      { upTo: 8, points: 1 },
      { upTo: 99, points: 0 },
    ],
  },
  {
    id: 'social',
    type: 'screen',
    label: 'Social media per day',
    fileLabel: 'SOCIAL',
    where: 'Same screen: add up TikTok, Instagram, X, Snapchat, YouTube…',
    required: true,
    input: { kind: 'number', unit: 'h', min: 0, max: 24, decimals: true, placeholder: '2' },
    bands: [
      { upTo: 0.5, points: 10 },
      { upTo: 1, points: 8 },
      { upTo: 2, points: 6 },
      { upTo: 3, points: 4 },
      { upTo: 4, points: 2 },
      { upTo: 99, points: 0 },
    ],
  },
  {
    id: 'pickups',
    type: 'screen',
    label: 'Phone pickups per day',
    fileLabel: 'PICKUPS',
    where: 'Screen Time → Pickups, or Digital Wellbeing → Unlocks.',
    required: true,
    input: { kind: 'number', unit: '/day', min: 0, max: 1000, placeholder: '90' },
    bands: [
      { upTo: 30, points: 10 },
      { upTo: 50, points: 8 },
      { upTo: 80, points: 6 },
      { upTo: 110, points: 4 },
      { upTo: 150, points: 2 },
      { upTo: 99999, points: 0 },
    ],
  },
  {
    id: 'notifications',
    type: 'screen',
    label: 'Notifications per day',
    fileLabel: 'NOTIFS',
    where: 'Screen Time → Notifications.',
    input: { kind: 'number', unit: '/day', min: 0, max: 2000, placeholder: '120' },
    bands: [
      { upTo: 30, points: 10 },
      { upTo: 75, points: 7 },
      { upTo: 150, points: 4 },
      { upTo: 250, points: 2 },
      { upTo: 99999, points: 0 },
    ],
  },
  {
    id: 'first_check',
    type: 'screen',
    label: 'Minutes awake before first check',
    fileLabel: 'FIRST CHECK',
    where: 'How long after waking until you look at your phone.',
    input: { kind: 'number', unit: 'min', min: 0, max: 600, placeholder: '5' },
    bands: [
      { upTo: 1, points: 0 },
      { upTo: 5, points: 2 },
      { upTo: 15, points: 4 },
      { upTo: 30, points: 6 },
      { upTo: 59, points: 8 },
      { upTo: 9999, points: 10 },
    ],
  },

  // ---------------- SPIRITUAL / MIND ----------------
  {
    id: 'stillness',
    type: 'spiritual',
    label: 'Prayer or meditation per day',
    fileLabel: 'STILLNESS',
    where: 'Minutes, on an average day.',
    required: true,
    input: { kind: 'number', unit: 'min', min: 0, max: 600, placeholder: '10' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 5, points: 3 },
      { upTo: 10, points: 5 },
      { upTo: 20, points: 7 },
      { upTo: 30, points: 9 },
      { upTo: 9999, points: 10 },
    ],
  },
  {
    id: 'journal',
    type: 'spiritual',
    label: 'Journaling or reflection days',
    fileLabel: 'REFLECTION',
    required: true,
    input: { kind: 'stepper', min: 0, max: 7, step: 1, default: 0, unit: '/wk' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 1, points: 3 },
      { upTo: 2, points: 5 },
      { upTo: 3, points: 6 },
      { upTo: 4, points: 8 },
      { upTo: 7, points: 10 },
    ],
  },
  {
    id: 'books',
    type: 'spiritual',
    label: 'Books finished',
    fileLabel: 'BOOKS',
    where: 'In the last 3 months, not for class.',
    input: { kind: 'stepper', min: 0, max: 20, step: 1, default: 0, unit: '/3mo', maxLabel: '20+' },
    bands: [
      { upTo: 0, points: 1 },
      { upTo: 1, points: 4 },
      { upTo: 2, points: 6 },
      { upTo: 4, points: 8 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'irl',
    type: 'spiritual',
    label: 'In-person time with people',
    fileLabel: 'IRL TIME',
    where: 'Hours a week with friends or family, phones down.',
    required: true,
    input: { kind: 'number', unit: 'h/wk', min: 0, max: 168, decimals: true, placeholder: '6' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 2, points: 3 },
      { upTo: 5, points: 5 },
      { upTo: 10, points: 8 },
      { upTo: 999, points: 10 },
    ],
  },
  {
    id: 'community',
    type: 'spiritual',
    label: 'Community gatherings',
    fileLabel: 'COMMUNITY',
    where: 'Per month: service, club, team, volunteering.',
    input: { kind: 'stepper', min: 0, max: 30, step: 1, default: 0, unit: '/mo', maxLabel: '30+' },
    bands: [
      { upTo: 0, points: 2 },
      { upTo: 1, points: 5 },
      { upTo: 3, points: 7 },
      { upTo: 99, points: 10 },
    ],
  },

  // ---------------- BIGBACK (bonus, not scored) ----------------
  {
    id: 'meals',
    type: 'bigback',
    label: 'Meals a day (snacks count)',
    fileLabel: 'MEALS',
    input: { kind: 'stepper', min: 1, max: 8, step: 1, default: 3, unit: '/day', maxLabel: '8+' },
    bands: [
      { upTo: 2, points: 2 },
      { upTo: 3, points: 4 },
      { upTo: 4, points: 6 },
      { upTo: 5, points: 8 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'late_night',
    type: 'bigback',
    label: 'Late-night food runs',
    fileLabel: 'LATE-NIGHT RUNS',
    input: { kind: 'stepper', min: 0, max: 7, step: 1, default: 1, unit: '/wk' },
    bands: [
      { upTo: 0, points: 1 },
      { upTo: 1, points: 4 },
      { upTo: 2, points: 6 },
      { upTo: 4, points: 8 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'biggest_meal',
    type: 'bigback',
    label: 'Biggest meal this week',
    fileLabel: 'BIGGEST MEAL',
    input: {
      kind: 'choice',
      options: [
        { label: 'Snack', short: 'snack', points: 2 },
        { label: 'Plate', short: 'plate', points: 5 },
        { label: 'Feast', short: 'feast', points: 8 },
        { label: 'BIGBACK', short: 'BIGBACK', points: 10 },
      ],
    },
  },
];

// ---------------------------------------------------------------------------
// Tiers
// ---------------------------------------------------------------------------

export type Tier = {
  name: string;
  min: number;
  max: number;
  /** One-liner shown on the reveal. */
  verdict: string;
  /** STATUS row on the report. */
  status: string;
  /** 0–1: how big the unlock celebration is (glow, particles, shackle swing). */
  intensity: number;
};

export const TIERS: Tier[] = [
  {
    name: 'LOCKED OUT',
    min: 0,
    max: 20,
    verdict: 'You are standing outside the building. The key is somewhere. Not here.',
    status: 'outside',
    intensity: 0.15,
  },
  {
    name: 'DILLY DALLYING',
    min: 21,
    max: 40,
    verdict: 'You know the door exists. You have not walked toward it.',
    status: 'wandering',
    intensity: 0.35,
  },
  {
    name: 'LOOKING FOR KEY',
    min: 41,
    max: 60,
    verdict: 'You are checking every pocket. Progress has been detected.',
    status: 'searching',
    intensity: 0.55,
  },
  {
    name: 'LOCKED',
    min: 61,
    max: 80,
    verdict: 'You are in the zone. Minor interference logged.',
    status: 'inside',
    intensity: 0.8,
  },
  {
    name: 'LOCKMAXXING',
    min: 81,
    max: 100,
    verdict: 'The door was never the problem. You were already inside.',
    status: 'sealed in',
    intensity: 1,
  },
];

// ---------------------------------------------------------------------------
// Bigback level labels (level 1–10)
// ---------------------------------------------------------------------------

export const BIGBACK_LABELS: { upTo: number; label: string }[] = [
  { upTo: 2, label: 'light snacker' },
  { upTo: 4, label: 'plate respecter' },
  { upTo: 6, label: 'seconds enjoyer' },
  { upTo: 8, label: 'certified feaster' },
  { upTo: 10, label: 'bigback royalty' },
];

// ---------------------------------------------------------------------------
// Consent screen: optional demographics (no names, emails or identifying info)
// ---------------------------------------------------------------------------

export const DEMOGRAPHICS = {
  ageRange: { label: 'Age range', options: ['17–18', '19–20', '21–22', '23–25', '26+'] },
  year: {
    label: 'Year',
    options: ['HS senior', '1st year', '2nd year', '3rd year', '4th year+', 'Grad student', 'Recent grad'],
  },
  field: {
    label: 'Field of study',
    options: ['STEM', 'Business', 'Humanities', 'Social sciences', 'Arts', 'Health / Med', 'Undecided', 'Other'],
  },
} as const;

export type DemographicKey = keyof typeof DEMOGRAPHICS;
