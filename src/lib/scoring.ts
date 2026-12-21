import {
  BIGBACK_LABELS,
  FULLY_LOCKED_LABEL,
  FULLY_LOCKED_SPREAD,
  LOCK_TYPES,
  QUESTIONS,
  SCALE_POINTS,
  TIERS,
  TYPE_ORDER,
  type Question,
  type Tier,
  type TypeId,
} from '../../config/quiz';

/** Answer values: slider/stepper/scale = the number picked; choice = option index. */
export type Answers = Record<string, number>;

export type Result = {
  id: string;
  date: string; // ISO
  score: number;
  tier: string;
  lockType: string;
  typeScores: Record<TypeId, number>;
  bigback: { level: number; label: string } | null;
};

export const SCORED_QUESTIONS = QUESTIONS.filter((q) => q.type !== 'bigback');
export const BONUS_QUESTIONS = QUESTIONS.filter((q) => q.type === 'bigback');

export function pointsFor(q: Question, value: number): number {
  const input = q.input;
  if (input.kind === 'choice') return input.options[value]?.points ?? 0;
  if (input.kind === 'scale') return SCALE_POINTS[Math.round(value) - 1] ?? 0;
  const band = q.bands?.find((b) => value <= b.upTo);
  return band ? band.points : q.bands?.[q.bands.length - 1]?.points ?? 0;
}

export function tierFor(score: number): Tier {
  return TIERS.find((t) => score >= t.min && score <= t.max) ?? TIERS[0];
}

export function bigbackLabel(level: number) {
  return BIGBACK_LABELS.find((b) => level <= b.upTo)?.label ?? BIGBACK_LABELS[BIGBACK_LABELS.length - 1].label;
}

export function lockTypeFor(typeScores: Record<TypeId, number>): string {
  const values = TYPE_ORDER.map((t) => typeScores[t]);
  if (Math.max(...values) - Math.min(...values) <= FULLY_LOCKED_SPREAD) return FULLY_LOCKED_LABEL;
  const best = TYPE_ORDER.reduce((a, b) => (typeScores[b] > typeScores[a] ? b : a));
  return LOCK_TYPES[best].lockType;
}

export function makeId() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l = letters[Math.floor(Math.random() * letters.length)];
  return `${l}-${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
}

export function computeResult(answers: Answers): Result {
  const typeScores = {} as Record<TypeId, number>;
  for (const t of TYPE_ORDER) {
    const qs = SCORED_QUESTIONS.filter((q) => q.type === t);
    const pts = qs.map((q) => pointsFor(q, answers[q.id] ?? defaultValue(q) ?? 0));
    typeScores[t] = Math.round((pts.reduce((a, b) => a + b, 0) / Math.max(pts.length, 1)) * 10);
  }
  const totalWeight = TYPE_ORDER.reduce((a, t) => a + LOCK_TYPES[t].weight, 0);
  const score = Math.round(TYPE_ORDER.reduce((a, t) => a + typeScores[t] * LOCK_TYPES[t].weight, 0) / totalWeight);

  const answeredBonus = BONUS_QUESTIONS.filter((q) => answers[q.id] !== undefined);
  let bigback: Result['bigback'] = null;
  if (answeredBonus.length > 0) {
    const avg = answeredBonus.reduce((a, q) => a + pointsFor(q, answers[q.id]), 0) / answeredBonus.length;
    const level = Math.min(10, Math.max(1, Math.round(avg)));
    bigback = { level, label: bigbackLabel(level) };
  }

  return {
    id: makeId(),
    date: new Date().toISOString(),
    score,
    tier: tierFor(score).name,
    lockType: lockTypeFor(typeScores),
    typeScores,
    bigback,
  };
}

/** Fake result for previewing the reveal at a given score. */
export function demoResult(score: number): Result {
  const offsets: Record<TypeId, number> = { physical: -3, health: -1, academic: 9, spiritual: -5 };
  const typeScores = {} as Record<TypeId, number>;
  for (const t of TYPE_ORDER) typeScores[t] = Math.max(0, Math.min(100, score + offsets[t]));
  return {
    id: makeId(),
    date: new Date().toISOString(),
    score,
    tier: tierFor(score).name,
    lockType: lockTypeFor(typeScores),
    typeScores,
    bigback: { level: 8, label: bigbackLabel(8) },
  };
}

export function defaultValue(q: Question): number | undefined {
  return q.input.kind === 'choice' ? undefined : q.input.default;
}

/** Text for the live subject file and the report. */
export function formatAnswer(q: Question, value: number): string {
  const input = q.input;
  if (input.kind === 'choice') return input.options[value]?.short ?? '—';
  if (input.kind === 'scale') return `${value}/5`;
  if (input.maxLabel && value >= input.max) return `${input.maxLabel} ${input.unit}`;
  return `${value} ${input.unit}`;
}

/** Plain-language summary of how a question is scored (for "How we score"). */
export function scoringSummary(q: Question): string {
  const input = q.input;
  if (input.kind === 'choice') return input.options.map((o) => `${o.short} → ${o.points}`).join(' · ');
  if (input.kind === 'scale') return SCALE_POINTS.map((p, i) => `${i + 1} → ${p}`).join(' · ');
  return (q.bands ?? [])
    .map((b) => `${b.upTo >= input.max ? `${input.maxLabel ?? `≤${input.max}`}` : `≤${b.upTo}`} → ${b.points}`)
    .join(' · ');
}

export function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}
