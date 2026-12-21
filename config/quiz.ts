/**
 * LOCK-IN METER — quiz configuration
 * ==================================
 * Everything about the quiz lives in this one file: the four lock types and
 * their weights, every question and how each answer turns into points, the
 * tiers, the bigback bonus round, tips, and the consent-screen demographics.
 *
 * Change things here; the screens and the scoring code read from it and need
 * no edits.
 *
 * HOW SCORING WORKS
 * - Every scored answer becomes 0–10 points.
 * - A type's sub-score (0–100) = average points of its questions × 10.
 * - The LOCK-IN SCORE (0–100) = weighted average of the four sub-scores.
 * - Bigback questions never touch the Lock-In Score; they make a separate
 *   "BIGBACK LEVEL" (1–10) just for fun.
 */

// ---------------------------------------------------------------------------
// Types (you shouldn't need to edit these)
// ---------------------------------------------------------------------------

export type TypeId = 'physical' | 'health' | 'academic' | 'spiritual';

/** A numeric answer gets the points of the first band whose `upTo` it does not exceed. */
export type Band = { upTo: number; points: number };

export type ChoiceOption = { label: string; short: string; points: number };

export type QuestionInput =
  | { kind: 'slider'; min: number; max: number; step: number; default: number; unit: string; maxLabel?: string }
  | { kind: 'stepper'; min: number; max: number; step: number; default: number; unit: string; maxLabel?: string }
  | { kind: 'scale'; lowLabel: string; highLabel: string; default: number }
  | { kind: 'choice'; options: ChoiceOption[] };

export type Question = {
  id: string;
  /** Which lock type it counts toward, or 'bigback' for the unscored bonus round. */
  type: TypeId | 'bigback';
  prompt: string;
  /** Small helper line under the question (optional). */
  hint?: string;
  /** Short label for the live "subject file" panel. */
  fileLabel: string;
  input: QuestionInput;
  /** Points for slider/stepper answers. Scale answers use SCALE_POINTS; choices carry their own points. */
  bands?: Band[];
};

// ---------------------------------------------------------------------------
// Lock types and weights
// ---------------------------------------------------------------------------

export const LOCK_TYPES: Record<
  TypeId,
  { label: string; lockType: string; weight: number; strengthLine: string; tips: string[] }
> = {
  physical: {
    label: 'Physical',
    lockType: 'PHYSICALLY LOCKED',
    weight: 1,
    strengthLine: 'You move, you train, you show up for your body.',
    tips: [
      'A 20-minute walk counts. Put it in your calendar like a class.',
      'Pick one movement you actually enjoy and do it twice this week.',
    ],
  },
  health: {
    label: 'Health',
    lockType: 'HEALTH LOCKED',
    weight: 1,
    strengthLine: 'Sleep, water and real food: your foundation is solid.',
    tips: [
      'Pick one fixed wake-up time, even on weekends. Bedtime follows.',
      'Keep a water bottle on your desk and refill it at every break.',
    ],
  },
  academic: {
    label: 'Academic / Career',
    lockType: 'ACADEMICALLY LOCKED',
    weight: 1,
    strengthLine: 'You protect your focus and you finish what you start.',
    tips: [
      'Do one 45-minute session a day with your phone in another room.',
      'Start any task for just 5 minutes. Starting is the hard part.',
    ],
  },
  spiritual: {
    label: 'Spiritual / Mind',
    lockType: 'SPIRITUALLY LOCKED',
    weight: 1,
    strengthLine: 'You know what matters to you, and you make room for it.',
    tips: [
      'Try 5 phone-free minutes a day: a walk, prayer, journaling or just quiet.',
      'Set a 30-minute daily limit on your most-used social app.',
    ],
  },
};

export const TYPE_ORDER: TypeId[] = ['physical', 'health', 'academic', 'spiritual'];

/** If all four sub-scores are within this many points, the lock type is "FULLY LOCKED". */
export const FULLY_LOCKED_SPREAD = 10;
export const FULLY_LOCKED_LABEL = 'FULLY LOCKED';

/** Points for 1–5 scale answers (index 0 = answer 1). */
export const SCALE_POINTS = [0, 3, 5, 8, 10];

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

export const QUESTIONS: Question[] = [
  // ---------------- PHYSICAL ----------------
  {
    id: 'exercise_days',
    type: 'physical',
    prompt: 'How many days a week do you exercise?',
    fileLabel: 'EXERCISE',
    input: { kind: 'stepper', min: 0, max: 7, step: 1, default: 2, unit: 'd/wk' },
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
    id: 'intensity',
    type: 'physical',
    prompt: 'How hard do your workouts usually go?',
    fileLabel: 'INTENSITY',
    input: {
      kind: 'choice',
      options: [
        { label: 'Mostly sitting, honestly', short: 'sitting', points: 0 },
        { label: 'Light: walks, stretching', short: 'light', points: 4 },
        { label: 'Moderate: heart rate up', short: 'moderate', points: 7 },
        { label: 'Hard: I leave drenched', short: 'hard', points: 10 },
      ],
    },
  },
  {
    id: 'active_minutes',
    type: 'physical',
    prompt: 'How many minutes are you actually moving on a normal day?',
    hint: 'Walking to class counts.',
    fileLabel: 'ACTIVE',
    input: { kind: 'slider', min: 0, max: 120, step: 10, default: 30, unit: 'min', maxLabel: '120+' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 10, points: 2 },
      { upTo: 20, points: 4 },
      { upTo: 30, points: 6 },
      { upTo: 50, points: 8 },
      { upTo: 999, points: 10 },
    ],
  },
  {
    id: 'enjoy_movement',
    type: 'physical',
    prompt: 'Do you have a sport or kind of movement you actually enjoy?',
    fileLabel: 'FAV MOVEMENT',
    input: {
      kind: 'choice',
      options: [
        { label: 'Yes, and I do it regularly', short: 'regular', points: 10 },
        { label: 'Yes, but only sometimes', short: 'sometimes', points: 5 },
        { label: 'Not really', short: 'none', points: 0 },
      ],
    },
  },
  {
    id: 'progress',
    type: 'physical',
    prompt: 'Are you getting stronger, faster or better at something physical?',
    fileLabel: 'PROGRESS',
    input: {
      kind: 'choice',
      options: [
        { label: 'Yes, and I track it', short: 'tracked', points: 10 },
        { label: 'Kind of', short: 'kind of', points: 5 },
        { label: 'No', short: 'no', points: 0 },
      ],
    },
  },

  // ---------------- HEALTH ----------------
  {
    id: 'sleep_hours',
    type: 'health',
    prompt: 'How long do you sleep, most nights?',
    fileLabel: 'SLEEP',
    input: { kind: 'slider', min: 3, max: 12, step: 0.5, default: 7, unit: 'h' },
    bands: [
      { upTo: 4.5, points: 0 },
      { upTo: 5.5, points: 3 },
      { upTo: 6.5, points: 6 },
      { upTo: 7, points: 9 },
      { upTo: 9, points: 10 },
      { upTo: 10, points: 7 },
      { upTo: 12, points: 4 },
    ],
  },
  {
    id: 'bedtime',
    type: 'health',
    prompt: 'Do you go to bed around the same time each night?',
    fileLabel: 'BEDTIME',
    input: {
      kind: 'choice',
      options: [
        { label: 'Yes, within about 30 minutes', short: 'consistent', points: 10 },
        { label: 'Mostly', short: 'mostly', points: 6 },
        { label: 'No, it’s chaos', short: 'chaos', points: 0 },
      ],
    },
  },
  {
    id: 'water',
    type: 'health',
    prompt: 'How much water do you drink a day?',
    fileLabel: 'WATER',
    input: {
      kind: 'choice',
      options: [
        { label: 'I run on coffee', short: 'coffee', points: 0 },
        { label: 'Under 1 litre', short: '<1 L', points: 2 },
        { label: '1–2 litres', short: '1–2 L', points: 6 },
        { label: 'More than 2 litres', short: '2 L+', points: 10 },
      ],
    },
  },
  {
    id: 'diet',
    type: 'health',
    prompt: 'How balanced is what you eat?',
    hint: 'Real meals, some fruit and veg. Not about how much.',
    fileLabel: 'DIET',
    input: { kind: 'scale', lowLabel: 'vending machine', highLabel: 'balanced', default: 3 },
  },
  {
    id: 'energy',
    type: 'health',
    prompt: 'How is your energy during the day?',
    fileLabel: 'ENERGY',
    input: { kind: 'scale', lowLabel: 'running on fumes', highLabel: 'steady all day', default: 3 },
  },

  // ---------------- ACADEMIC / CAREER ----------------
  {
    id: 'focus_hours',
    type: 'academic',
    prompt: 'How many hours of real, focused work do you get in a day?',
    fileLabel: 'FOCUS',
    input: { kind: 'slider', min: 0, max: 10, step: 0.5, default: 2, unit: 'h', maxLabel: '10+' },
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
    id: 'deep_sessions',
    type: 'academic',
    prompt: 'How many deep work sessions do you do a week?',
    hint: '45+ minutes, no phone.',
    fileLabel: 'DEEP WORK',
    input: { kind: 'stepper', min: 0, max: 20, step: 1, default: 3, unit: '/wk', maxLabel: '20+' },
    bands: [
      { upTo: 0, points: 0 },
      { upTo: 2, points: 3 },
      { upTo: 4, points: 5 },
      { upTo: 7, points: 7 },
      { upTo: 11, points: 9 },
      { upTo: 99, points: 10 },
    ],
  },
  {
    id: 'procrastination',
    type: 'academic',
    prompt: 'How much do you procrastinate?',
    hint: '1 = never, 10 = it’s my personality.',
    fileLabel: 'PROCRASTINATION',
    input: { kind: 'slider', min: 1, max: 10, step: 1, default: 5, unit: '/10' },
    // 1 → 10 points … 10 → 0 points
    bands: [
      { upTo: 1, points: 10 },
      { upTo: 2, points: 9 },
      { upTo: 3, points: 8 },
      { upTo: 4, points: 7 },
      { upTo: 5, points: 6 },
      { upTo: 6, points: 4 },
      { upTo: 7, points: 3 },
      { upTo: 8, points: 2 },
      { upTo: 9, points: 1 },
      { upTo: 10, points: 0 },
    ],
  },
  {
    id: 'deadlines',
    type: 'academic',
    prompt: 'How often do you meet your deadlines?',
    fileLabel: 'DEADLINES',
    input: {
      kind: 'choice',
      options: [
        { label: 'Always', short: 'always', points: 10 },
        { label: 'Usually', short: 'usually', points: 7 },
        { label: 'Sometimes', short: 'sometimes', points: 4 },
        { label: 'Rarely', short: 'rarely', points: 1 },
        { label: 'What deadline?', short: 'what deadline', points: 0 },
      ],
    },
  },
  {
    id: 'phone_setup',
    type: 'academic',
    prompt: 'Where is your phone while you study?',
    fileLabel: 'PHONE SETUP',
    input: {
      kind: 'choice',
      options: [
        { label: 'Another room, notifications off', short: 'another room', points: 10 },
        { label: 'Silent, face down', short: 'face down', points: 6 },
        { label: 'On the desk, notifications on', short: 'on desk', points: 2 },
        { label: 'In my hand', short: 'in hand', points: 0 },
      ],
    },
  },

  // ---------------- SPIRITUAL / MIND ----------------
  {
    id: 'social_hours',
    type: 'spiritual',
    prompt: 'How much time do you spend on social media a day?',
    fileLabel: 'SOCIAL',
    input: { kind: 'slider', min: 0, max: 8, step: 0.5, default: 2, unit: 'h', maxLabel: '8+' },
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
    id: 'reflection',
    type: 'spiritual',
    prompt: 'How many days a week do you take time to reflect?',
    hint: 'Prayer, meditation, journaling, a quiet walk: it all counts.',
    fileLabel: 'REFLECTION',
    input: { kind: 'stepper', min: 0, max: 7, step: 1, default: 1, unit: 'd/wk' },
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
    id: 'purpose',
    type: 'spiritual',
    prompt: 'How clear is your sense of purpose right now?',
    fileLabel: 'PURPOSE',
    input: { kind: 'scale', lowLabel: 'drifting', highLabel: 'crystal clear', default: 3 },
  },
  {
    id: 'peace',
    type: 'spiritual',
    prompt: 'How often do you feel at peace?',
    fileLabel: 'PEACE',
    input: {
      kind: 'choice',
      options: [
        { label: 'Most days', short: 'most days', points: 10 },
        { label: 'Some days', short: 'some days', points: 6 },
        { label: 'Rarely', short: 'rarely', points: 2 },
        { label: 'Never', short: 'never', points: 0 },
      ],
    },
  },
  {
    id: 'values',
    type: 'spiritual',
    prompt: 'Do your days match what actually matters to you?',
    fileLabel: 'VALUES',
    input: { kind: 'scale', lowLabel: 'not at all', highLabel: 'completely', default: 3 },
  },

  // ---------------- BIGBACK (bonus, not scored) ----------------
  // These never ask about weight, calories or body size, and never reward
  // eating less. Bigback level is just for fun.
  {
    id: 'meals',
    type: 'bigback',
    prompt: 'How many meals (snacks count) do you eat a day?',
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
    prompt: 'Late-night food runs per week?',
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
    prompt: 'Your biggest meal this week was…',
    fileLabel: 'BIGGEST MEAL',
    input: {
      kind: 'choice',
      options: [
        { label: 'A snack', short: 'snack', points: 2 },
        { label: 'A plate', short: 'plate', points: 5 },
        { label: 'A feast', short: 'feast', points: 8 },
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
