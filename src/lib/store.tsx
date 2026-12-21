import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { DemographicKey } from '../../config/quiz';
import type { Answers, Result } from './scoring';

type Demographics = Partial<Record<DemographicKey, string>>;

type QuizState = {
  consented: boolean;
  setConsented: (v: boolean) => void;
  demographics: Demographics;
  setDemographic: (k: DemographicKey, v: string | undefined) => void;
  answers: Answers;
  setAnswer: (id: string, v: number) => void;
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

  const value = useMemo<QuizState>(
    () => ({
      consented,
      setConsented,
      demographics,
      setDemographic: (k, v) => setDemographics((d) => ({ ...d, [k]: v })),
      answers,
      setAnswer: (id, v) => setAnswers((a) => ({ ...a, [id]: v })),
      result,
      setResult,
      reset: () => {
        setAnswers({});
        setResult(null);
      },
    }),
    [consented, demographics, answers, result],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuiz() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useQuiz must be used inside QuizProvider');
  return v;
}
