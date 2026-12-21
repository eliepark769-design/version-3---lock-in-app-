import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { DemographicKey, TypeId, Units } from '../../config/quiz';
import type { Answers, Result } from './scoring';

type Demographics = Partial<Record<DemographicKey, string>>;

type QuizState = {
  consented: boolean;
  setConsented: (v: boolean) => void;
  demographics: Demographics;
  setDemographic: (k: DemographicKey, v: string | undefined) => void;
  answers: Answers;
  /** undefined clears the stat (skipped). */
  setAnswer: (id: string, v: number | undefined) => void;
  focus: TypeId[];
  toggleFocus: (t: TypeId) => void;
  units: Units;
  /** Switches units and converts any weights and height already entered. */
  setUnits: (u: Units) => void;
  result: Result | null;
  setResult: (r: Result | null) => void;
  reset: () => void;
};

const Ctx = createContext<QuizState | null>(null);

export function QuizProvider({ children }: { children: ReactNode }) {
  const [consented, setConsented] = useState(false);
  const [demographics, setDemographics] = useState<Demographics>({});
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<Result | null>(null);
  const [focus, setFocus] = useState<TypeId[]>([]);
  const [units, setUnitsState] = useState<Units>('imperial');

  const value = useMemo<QuizState>(
    () => ({
      consented,
      setConsented,
      demographics,
      setDemographic: (k, v) => setDemographics((d) => ({ ...d, [k]: v })),
      answers,
      setAnswer: (id, v) =>
        setAnswers((a) => {
          const next = { ...a };
          if (v === undefined) delete next[id];
          else next[id] = v;
          return next;
        }),
      focus,
      toggleFocus: (t) => setFocus((f) => (f.includes(t) ? f.filter((x) => x !== t) : [...f, t])),
      units,
      setUnits: (u) => {
        if (u === units) return;
        const toMetric = u === 'metric';
        setAnswers((a) => {
          const next = { ...a };
          for (const k of ['weight', 'bench', 'squat']) {
            if (next[k] !== undefined) next[k] = Math.round((toMetric ? next[k] * 0.4536 : next[k] / 0.4536) * 10) / 10;
          }
          if (next.height !== undefined) next.height = Math.round(toMetric ? next.height * 2.54 : next.height / 2.54);
          return next;
        });
        setUnitsState(u);
      },
      result,
      setResult,
      reset: () => {
        setAnswers({});
        setResult(null);
        setFocus([]);
      },
    }),
    [consented, demographics, answers, result, focus, units],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuiz() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useQuiz must be used inside QuizProvider');
  return v;
}
