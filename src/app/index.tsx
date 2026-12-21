/** A. Terminal boot: typed system lines, then the headline and [ Begin scan ]. */
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { GridBackground, Label, Screen, TerminalButton } from '../components/ui';
import { loadHistory } from '../lib/history';
import { titleCase, type Result } from '../lib/scoring';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

const BOOT = ['initializing lock-in diagnostic... ok', 'loading subject templates... ok', 'calibrating honesty sensors... ok'];
const FULL = BOOT.join('\n');

export default function Boot() {
  const reduced = useReducedMotion();
  const { reset } = useQuiz();
  const [typed, setTyped] = useState(0);
  const [last, setLast] = useState<Result | null>(null);
  const shownChars = reduced ? FULL.length : typed;
  const booted = shownChars >= FULL.length;

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setTyped((n) => (n >= FULL.length ? n : n + 2)), 22);
    return () => clearInterval(id);
  }, [reduced]);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then((h) => setLast(h[0] ?? null));
    }, []),
  );

  return (
    <Screen>
      <StatusBar style="dark" />
      <GridBackground opacity={0.35} />
      <View style={{ flex: 1, padding: space.xxl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>LOCK-IN METER</Label>
          <Label>v1.0 // subject_new.dat</Label>
        </View>

        <Text
          style={{ marginTop: space.xxl, fontFamily: fonts.mono, fontSize: 12, lineHeight: 20, color: colors.muted, minHeight: 60 }}
          accessibilityLabel="System ready"
        >
          {FULL.slice(0, shownChars)}
          {!booted ? <Text style={{ color: colors.ink }}>▍</Text> : null}
        </Text>

        {booted ? (
          <Animated.View entering={FadeIn.duration(500)} style={{ flex: 1 }}>
            <Text style={{ marginTop: 'auto', fontFamily: fonts.serifItalic, fontSize: 52, lineHeight: 54, color: colors.ink }} accessibilityRole="header">
              How locked in are you?
            </Text>
            <Text style={{ marginTop: space.lg, fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.muted }}>
              Submit your stats. Receive your classification.
            </Text>

            {last ? (
              <Text style={{ marginTop: space.xl, fontFamily: fonts.mono, fontSize: 12, color: colors.inkSoft }}>
                {`last scan: ${last.score} · ${titleCase(last.tier)}`}
              </Text>
            ) : null}

            <View style={{ marginTop: space.xxl, gap: space.sm }}>
              <TerminalButton
                label="Begin scan →"
                onPress={() => {
                  reset();
                  router.push('/consent');
                }}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.lg }}>
                <TerminalButton variant="ghost" label="how we score" onPress={() => router.push('/how')} />
                {last ? <TerminalButton variant="ghost" label="past scans" onPress={() => router.push('/results')} /> : null}
                {__DEV__ ? <TerminalButton variant="ghost" label="preview reveal" onPress={() => router.push('/reveal?demo=1')} /> : null}
              </View>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  );
}
