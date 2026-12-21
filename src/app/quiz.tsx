/** C. Quiz: one question per screen. Swipe left / right or tap to move. */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { LOCK_TYPES, type Question } from '../../config/quiz';
import { ChoiceList, ScaleInput, Slider, Stepper, ValueReadout } from '../components/inputs';
import { SubjectFile } from '../components/report';
import { Label, Screen, TerminalButton } from '../components/ui';
import { addToHistory } from '../lib/history';
import { BONUS_QUESTIONS, computeResult, defaultValue, SCORED_QUESTIONS } from '../lib/scoring';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

const ALL: Question[] = [...SCORED_QUESTIONS, ...BONUS_QUESTIONS];

export default function Quiz() {
  const { answers, setAnswer, setResult } = useQuiz();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const q = ALL[index];
  const isBonus = q.type === 'bigback';
  const value = answers[q.id] ?? defaultValue(q);
  const canNext = value !== undefined;

  const finish = async (withBonus: boolean) => {
    const finalAnswers = { ...answers };
    // sliders, steppers and scales count their default if left untouched
    for (const question of SCORED_QUESTIONS) {
      if (finalAnswers[question.id] === undefined && defaultValue(question) !== undefined) finalAnswers[question.id] = defaultValue(question)!;
    }
    if (!withBonus) for (const b of BONUS_QUESTIONS) delete finalAnswers[b.id];
    const result = computeResult(finalAnswers);
    setResult(result);
    await addToHistory(result);
    router.replace('/reveal');
  };

  const next = () => {
    if (!canNext) return;
    if (answers[q.id] === undefined && value !== undefined) setAnswer(q.id, value);
    if (index === ALL.length - 1) return void finish(true);
    setDir(1);
    setIndex((i) => i + 1);
  };
  const back = () => {
    if (index === 0) return router.back();
    setDir(-1);
    setIndex((i) => i - 1);
  };

  // swipe left = next, swipe right = back (inputs keep their own touches)
  const nav = useRef({ next, back });
  useEffect(() => {
    nav.current = { next, back };
  });
  const swipe = useMemo(
    () =>
      // refs are only read inside the touch handlers, never during render
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderRelease: (_e, g) => {
          if (g.dx < -60) nav.current.next();
          else if (g.dx > 60) nav.current.back();
        },
      }),
    [],
  );

  const scoredCount = SCORED_QUESTIONS.length;
  const progress = isBonus ? 1 : (index + 1) / scoredCount;
  const counter = isBonus
    ? `BONUS ${index - scoredCount + 1}/${BONUS_QUESTIONS.length}`
    : `${String(index + 1).padStart(2, '0')} / ${scoredCount}`;
  const typeLabel = isBonus ? 'bigback · not scored' : LOCK_TYPES[q.type as keyof typeof LOCK_TYPES].label.toLowerCase();
  const entering = (dir === 1 ? FadeInRight : FadeInLeft).duration(220);

  return (
    <Screen>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }} {...swipe.panHandlers}>
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>{counter}</Label>
            <Label>{typeLabel}</Label>
          </View>
          <View
            style={{ marginTop: space.md, height: 2, justifyContent: 'center' }}
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          >
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <View style={{ position: 'absolute', left: 0, height: 1, width: `${progress * 100}%`, backgroundColor: colors.ink }} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingTop: space.xxl }} keyboardShouldPersistTaps="handled">
          <Animated.View key={q.id} entering={entering} style={{ gap: space.xl }}>
            {isBonus && index === scoredCount ? (
              <Text style={{ fontFamily: fonts.mono, fontSize: 12, lineHeight: 18, color: colors.inkSoft }}>
                Bonus round: three quick food questions for your bigback level. Just for fun. It never changes your score.
              </Text>
            ) : null}
            <View>
              <Text style={{ fontFamily: fonts.serifItalic, fontSize: 36, lineHeight: 40, color: colors.ink }} accessibilityRole="header">
                {q.prompt}
              </Text>
              {q.hint ? <Text style={{ marginTop: space.sm, fontFamily: fonts.mono, fontSize: 12, color: colors.muted }}>{q.hint}</Text> : null}
            </View>
            <QuestionInput q={q} value={value} onChange={(v) => setAnswer(q.id, v)} />
          </Animated.View>
        </ScrollView>

        <View style={{ paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.md }}>
          <SubjectFile questions={ALL} answers={answers} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <TerminalButton variant="ghost" label="back" onPress={back} />
            {isBonus ? <TerminalButton variant="ghost" label="skip bonus" onPress={() => void finish(false)} /> : null}
            <TerminalButton
              label={index === ALL.length - 1 ? 'Reveal →' : 'Continue →'}
              onPress={next}
              disabled={!canNext}
              accessibilityHint={canNext ? undefined : 'Pick an answer first'}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}

function QuestionInput({ q, value, onChange }: { q: Question; value: number | undefined; onChange: (v: number) => void }) {
  const input = q.input;
  switch (input.kind) {
    case 'slider':
      return (
        <View style={{ gap: space.lg }}>
          <ValueReadout value={value ?? input.default} unit={input.unit} maxLabel={input.maxLabel} max={input.max} />
          <Slider {...input} value={value ?? input.default} onChange={onChange} label={q.prompt} />
        </View>
      );
    case 'stepper':
      return <Stepper {...input} value={value ?? input.default} onChange={onChange} label={q.prompt} />;
    case 'scale':
      return <ScaleInput value={value ?? input.default} onChange={onChange} lowLabel={input.lowLabel} highLabel={input.highLabel} />;
    case 'choice':
      return <ChoiceList options={input.options} value={value} onChange={onChange} />;
  }
}
