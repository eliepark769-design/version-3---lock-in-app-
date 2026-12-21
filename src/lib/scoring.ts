import {
  BIGBACK_LABELS,
  FOCUS_WEIGHT,
  FULLY_LOCKED_LABEL,
  FULLY_LOCKED_SPREAD,
  LOCK_TYPES,
  STATS,
  TIERS,
  TYPE_ORDER,
  type Band,
  type Stat,
  type Tier,
  type TypeId,
  type Units,
} from '../../config/quiz';

/** Stat values: numbers as entered (height in inches or cm), choice = option index. Missing = skipped. */
export type Answers = Record<string, number>;

export type Result = {
  id: string;
  date: string; // ISO
  score: number;
  tier: string;
  lockType: string;
  typeScores: Record<TypeId, number>;
  focus: TypeId[];
  bigback: { level: number; label: string } | null;
  /** Snapshot of the stats entered, for the report: [label, value] per type. */
  stats?: Partial<Record<TypeId, [string, string][]>>;
};

export const SCORED_STATS = STATS.filter((s) => s.type !== 'bigback');
export const BONUS_STATS = STATS.filter((s) => s.type === 'bigback');
export const statsFor = (t: TypeId | 'bigback') => STATS.filter((s) => s.type === t);

const SEX_MALE = 0;
const SEX_FEMALE = 1;

const bandPoints = (bands: Band[], v: number) => (bands.find((b) => v <= b.upTo) ?? bands[bands.length - 1]).points;

/** Points 0–10 for one stat, or undefined when it can't be scored (skipped, not scored, or lift without bodyweight). */
export function pointsFor(s: Stat, answers: Answers): number | undefined {
  const raw = answers[s.id];
  if (raw === undefined || s.scored === false) return undefined;
  if (s.input.kind === 'choice') return s.input.options[raw]?.points;
  if (!s.bands) return undefined;
  let v = raw;
  if (s.perBodyweight) {
    const w = answers.weight;
    if (!w) return undefined;
    v = raw / w;
  }
  if (!s.femaleBands) return bandPoints(s.bands, v);
  const sex = answers.sex;
  if (sex === SEX_MALE) return bandPoints(s.bands, v);
  if (sex === SEX_FEMALE) return bandPoints(s.femaleBands, v);
  return (bandPoints(s.bands, v) + bandPoints(s.femaleBands, v)) / 2;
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

export const weightFor = (t: TypeId, focus: TypeId[]) => LOCK_TYPES[t].weight * (focus.includes(t) ? FOCUS_WEIGHT : 1);

export function makeId() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l = letters[Math.floor(Math.random() * letters.length)];
  return `${l}-${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
}

export function computeResult(answers: Answers, focus: TypeId[], units: Units): Result {
  const typeScores = {} as Record<TypeId, number>;
  const stats: Result['stats'] = {};
  for (const t of TYPE_ORDER) {
    const pts = statsFor(t)
      .map((s) => pointsFor(s, answers))
      .filter((p): p is number => p !== undefined);
    typeScores[t] = pts.length ? Math.round((pts.reduce((a, b) => a + b, 0) / pts.length) * 10) : 0;
    stats[t] = statsFor(t)
      .filter((s) => answers[s.id] !== undefined)
      .map((s) => [s.fileLabel, formatAnswer(s, answers[s.id], units, answers)]);
  }
  const totalWeight = TYPE_ORDER.reduce((a, t) => a + weightFor(t, focus), 0);
  const score = Math.round(TYPE_ORDER.reduce((a, t) => a + typeScores[t] * weightFor(t, focus), 0) / totalWeight);

  const bonus = BONUS_STATS.map((s) => pointsFor(s, answers)).filter((p): p is number => p !== undefined);
  const bigback: Result['bigback'] = bonus.length
    ? (() => {
        const level = Math.min(10, Math.max(1, Math.round(bonus.reduce((a, b) => a + b, 0) / bonus.length)));
        return { level, label: bigbackLabel(level) };
      })()
    : null;

  return {
    id: makeId(),
    date: new Date().toISOString(),
    score,
    tier: tierFor(score).name,
    lockType: lockTypeFor(typeScores),
    typeScores,
    focus,
    bigback,
    stats,
  };
}

/** Fake result for previewing the reveal at a given score. */
export function demoResult(score: number): Result {
  const offsets: Record<TypeId, number> = { physical: -3, academic: 9, screen: -6, spiritual: -1 };
  const typeScores = {} as Record<TypeId, number>;
  for (const t of TYPE_ORDER) typeScores[t] = Math.max(0, Math.min(100, score + offsets[t]));
  return {
    id: makeId(),
    date: new Date().toISOString(),
    score,
    tier: tierFor(score).name,
    lockType: lockTypeFor(typeScores),
    typeScores,
    focus: [],
    bigback: { level: 8, label: bigbackLabel(8) },
  };
}

/** Stepper stats start at their default, so they count as filled in. */
export function defaultValue(s: Stat): number | undefined {
  return s.input.kind === 'stepper' ? s.input.default : undefined;
}

export const unitLabel = (s: Stat, units: Units) =>
  s.input.kind === 'number' ? (units === 'metric' && s.input.metricUnit ? s.input.metricUnit : s.input.unit) : s.input.kind === 'stepper' ? s.input.unit : '';

export function formatTime(minutes: number) {
  const m = Math.floor(minutes);
  const sec = Math.round((minutes - m) * 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function formatHeight(v: number, units: Units) {
  if (units === 'metric') return `${Math.round(v)} cm`;
  return `${Math.floor(v / 12)}′${Math.round(v % 12)}″`;
}

const trim = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** Text for the subject file, data stream and report. */
export function formatAnswer(s: Stat, value: number, units: Units, answers?: Answers): string {
  const input = s.input;
  switch (input.kind) {
    case 'choice':
      return input.options[value]?.short ?? '—';
    case 'height':
      return formatHeight(value, units);
    case 'stepper':
      return input.maxLabel && value >= input.max ? `${input.maxLabel} ${input.unit}` : `${value} ${input.unit}`;
    case 'number': {
      if (input.time) return `${formatTime(value)}`;
      const base = `${trim(value)} ${unitLabel(s, units)}`.trim();
      if (s.perBodyweight && answers?.weight) return `${base} · ${(value / answers.weight).toFixed(2)}×BW`;
      return base;
    }
  }
}

/** Plain-language summary of how a stat is scored (for "How we score"). */
export function scoringSummary(s: Stat): string {
  if (s.scored === false) return 'recorded, not scored';
  if (s.input.kind === 'choice') return s.input.options.map((o) => `${o.short} → ${o.points}`).join(' · ');
  const fmtV = (v: number) => (s.input.kind === 'number' && s.input.time ? formatTime(v) : trim(v));
  const unit = s.perBodyweight ? '×BW' : '';
  const line = (bands: Band[]) =>
    bands
      .map((b, i) => (i === bands.length - 1 ? `more → ${b.points}` : `≤${fmtV(b.upTo)}${unit} → ${b.points}`))
      .join(' · ');
  const main = line(s.bands ?? []);
  return s.femaleBands ? `men: ${main}\nwomen: ${line(s.femaleBands)}` : main;
}

export function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}
