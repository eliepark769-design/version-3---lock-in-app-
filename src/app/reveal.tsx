/**
 * D. Result reveal. Uses the real result from the quiz, or a fake one when
 * opened with ?demo=1 (or when there is no result yet). In demo mode, buttons
 * replay the reveal at each tier.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { TIERS } from '../../config/quiz';
import { MuteButton } from '../components/report';
import { RevealSequence } from '../components/RevealSequence';
import { Label, Scanlines, Screen, TerminalButton } from '../components/ui';
import { demoResult, formatAnswer, SCORED_STATS, titleCase, type Result } from '../lib/scoring';
import { useClickSound } from '../lib/sound';
import { useQuiz } from '../lib/store';
import { space } from '../theme';

// a sample score inside each tier, for the replay buttons
const DEMO_SCORES = TIERS.map((t) => Math.round((t.min + t.max) / 2) + 3);

export default function Reveal() {
  const params = useLocalSearchParams<{ demo?: string }>();
  const { result: real, answers, units } = useQuiz();
  const demo = params.demo === '1' || !real;
  const sound = useClickSound();

  const [demoScore, setDemoScore] = useState(DEMO_SCORES[DEMO_SCORES.length - 1]);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);

  const result: Result = useMemo(() => (demo ? demoResult(demoScore) : real!), [demo, demoScore, real]);

  const streamLines = useMemo(() => {
    const answered = SCORED_STATS.filter((q) => answers[q.id] !== undefined);
    const lines = answered.map((q) => `${q.fileLabel.toLowerCase()} = ${formatAnswer(q, answers[q.id], units, answers)}`);
    return lines.length
      ? lines
      : ['screen time = 4.2 h', 'pickups = 96 /day', 'bench = 185 lb · 1.12×BW', 'squat = 245 lb', 'steps = 8400 steps', 'sleep = 7.5 h', 'gpa = 3.6 / 4.0', 'deep work = 3 h', 'stillness = 10 min'];
  }, [answers, units]);

  const replay = (score: number) => {
    setDemoScore(score);
    setDone(false);
    setRun((r) => r + 1);
  };

  return (
    <Screen surface="night">
      <StatusBar style="light" />
      <Scanlines />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.lg }}>
        <Label surface="night">{demo ? 'PREVIEW // FAKE SCORE' : 'CLASSIFICATION IN PROGRESS'}</Label>
        <MuteButton muted={sound.muted} onPress={sound.toggleMute} />
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: space.xl }} scrollEnabled={done}>
        <RevealSequence key={run} result={result} streamLines={streamLines} playClick={sound.play} onDone={() => setDone(true)} />

        {done ? (
          <View style={{ paddingHorizontal: space.xl, marginTop: space.xl, gap: space.md }}>
            {!demo ? (
              <TerminalButton surface="night" label="View your report →" onPress={() => router.replace('/results')} />
            ) : (
              <>
                <Label surface="night">REPLAY AS</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {TIERS.map((t, i) => (
                    <TerminalButton
                      key={t.name}
                      surface="night"
                      variant="outline"
                      label={`${titleCase(t.name)} ${DEMO_SCORES[i]}`}
                      onPress={() => replay(DEMO_SCORES[i])}
                      style={{ paddingHorizontal: 14 }}
                    />
                  ))}
                </View>
                <TerminalButton surface="night" variant="ghost" label="back to start" onPress={() => router.replace('/')} />
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
