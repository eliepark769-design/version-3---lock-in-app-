/**
 * Onboarding step 3: stat sheets. One sheet per arena (physical, academic,
 * screen, mind), then an optional bigback bonus sheet. Real numbers, not
 * opinions. Swipe left / right or use the buttons to move between sheets.
 */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { LOCK_TYPES, TYPE_ORDER, type TypeId, type Units } from '../../config/quiz';
import { StatRow } from '../components/inputs';
import { SubjectFile } from '../components/report';
import { Label, Screen, TerminalButton } from '../components/ui';
import { haptic } from '../lib/haptics';
import { addToHistory } from '../lib/history';
import { computeResult, defaultValue, statsFor } from '../lib/scoring';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

type Sheet = TypeId | 'bigback';
const SHEETS: Sheet[] = [...TYPE_ORDER, 'bigback'];
const ALL_STATS = SHEETS.flatMap((s) => statsFor(s));

export default function Quiz() {
  const { answers, setAnswer, setResult, focus, units, setUnits } = useQuiz();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const sheet = SHEETS[index];
  const isBonus = sheet === 'bigback';
  const stats = statsFor(sheet);
  const missing = stats.filter((s) => s.required && answers[s.id] === undefined && defaultValue(s) === undefined);
  const canNext = missing.length === 0;

  const finish = async (withBonus: boolean) => {
    const final = { ...answers };
    // steppers count their starting value if left untouched
    for (const s of ALL_STATS) {
      if (final[s.id] === undefined && defaultValue(s) !== undefined) final[s.id] = defaultValue(s)!;
    }
    if (!withBonus) for (const s of statsFor('bigback')) delete final[s.id];
    const result = computeResult(final, focus, units);
    setResult(result);
    await addToHistory(result);
    router.replace('/reveal');
  };

  const next = () => {
    if (!canNext) return;
    // save the starting value of steppers on this sheet so the subject file shows them
    for (const s of stats) if (answers[s.id] === undefined && defaultValue(s) !== undefined) setAnswer(s.id, defaultValue(s));
    if (index === SHEETS.length - 1) return void finish(true);
    setDir(1);
    setIndex((i) => i + 1);
  };
  const back = () => {
    if (index === 0) return router.back();
    setDir(-1);
    setIndex((i) => i - 1);
  };

  // swipe left = next, swipe right = back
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

  const progress = (index + 1) / SHEETS.length;
  const counter = isBonus ? 'BONUS SHEET' : `SHEET ${index + 1} / ${TYPE_ORDER.length}`;
  const right = isBonus ? 'not scored' : focus.includes(sheet) ? 'your arena · 2×' : 'step 3 of 3';
  const entering = (dir === 1 ? FadeInRight : FadeInLeft).duration(220);
  const title = isBonus ? 'Bigback stats' : LOCK_TYPES[sheet].sheet;

  return (
    <Screen>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }} {...swipe.panHandlers}>
          <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Label>{counter}</Label>
              <Label>{right}</Label>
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

          <ScrollView
            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xl }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <Animated.View key={sheet} entering={entering}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space.md }}>
                <Text style={{ flexShrink: 1, fontFamily: fonts.serifItalic, fontSize: 40, lineHeight: 44, color: colors.ink }} accessibilityRole="header">
                  {title}
                </Text>
                {sheet === 'physical' ? <UnitToggle units={units} onChange={setUnits} /> : null}
              </View>
              <Text style={{ marginTop: space.sm, marginBottom: space.md, fontFamily: fonts.mono, fontSize: 12, lineHeight: 18, color: colors.inkSoft }}>
                {isBonus
                  ? 'Bonus round for your bigback level. Just for fun: it never changes your score.'
                  : `${LOCK_TYPES[sheet].blurb} Real numbers only. Blank optional stats are skipped, not counted as zero.`}
              </Text>
              {stats.map((s) => (
                <StatRow
                  key={s.id}
                  stat={s}
                  units={units}
                  value={answers[s.id] ?? defaultValue(s)}
                  onChange={(v) => setAnswer(s.id, v)}
                />
              ))}
            </Animated.View>
          </ScrollView>

          <View style={{ paddingHorizontal: space.xl, paddingBottom: space.md, paddingTop: space.sm, gap: space.md }}>
            {!canNext ? (
              <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted }} accessibilityLiveRegion="polite">
                {`Still needed: ${missing.map((s) => s.label.toLowerCase()).join(', ')}`}
              </Text>
            ) : null}
            <SubjectFile stats={ALL_STATS} answers={answers} units={units} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <TerminalButton variant="ghost" label="back" onPress={back} />
              {isBonus ? <TerminalButton variant="ghost" label="skip bonus" onPress={() => void finish(false)} /> : null}
              <TerminalButton
                label={isBonus ? 'Reveal →' : index === TYPE_ORDER.length - 1 ? 'Bonus →' : 'Next sheet →'}
                onPress={next}
                disabled={!canNext}
                accessibilityHint={canNext ? undefined : 'Fill in the required stats first'}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function UnitToggle({ units, onChange }: { units: Units; onChange: (u: Units) => void }) {
  return (
    <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: colors.ink, marginBottom: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Units">
      {(['imperial', 'metric'] as const).map((u) => {
        const on = units === u;
        return (
          <Pressable
            key={u}
            onPress={() => {
              haptic.tick();
              onChange(u);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={u === 'imperial' ? 'Pounds and feet' : 'Kilograms and centimetres'}
            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: on ? colors.ink : 'transparent' }}
          >
            <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: on ? colors.paper : colors.ink }}>{u === 'imperial' ? 'lb·ft' : 'kg·cm'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
