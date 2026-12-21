/** F. How we score: the method, generated from config/quiz.ts so it never drifts. */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FULLY_LOCKED_SPREAD, LOCK_TYPES, TIERS, TYPE_ORDER } from '../../config/quiz';
import { DataRow, Label, Panel, Screen, TerminalButton } from '../components/ui';
import { BONUS_QUESTIONS, SCORED_QUESTIONS, scoringSummary } from '../lib/scoring';
import { colors, fonts, space } from '../theme';

export default function How() {
  const totalWeight = TYPE_ORDER.reduce((a, t) => a + LOCK_TYPES[t].weight, 0);
  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxxl, gap: space.xl }}>
        <TerminalButton variant="ghost" label="back" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 40, lineHeight: 44, color: colors.ink }} accessibilityRole="header">
          How we score
        </Text>
        <Text style={styles.body}>
          {`Every answer becomes 0–10 points. Each of the four lock types averages its questions into a 0–100 sub-score. Your Lock-In Score is the weighted average of the four. If all four are within ${FULLY_LOCKED_SPREAD} points of each other you are Fully Locked; otherwise your lock type is your strongest area.`}
        </Text>

        <Panel title="WEIGHTS">
          <View style={{ gap: 6 }}>
            {TYPE_ORDER.map((t) => (
              <DataRow key={t} label={LOCK_TYPES[t].label.toUpperCase()} value={`${Math.round((LOCK_TYPES[t].weight / totalWeight) * 100)}%`} />
            ))}
          </View>
        </Panel>

        <Panel title="TIERS">
          <View style={{ gap: 6 }}>
            {TIERS.map((t) => (
              <DataRow key={t.name} label={t.name} value={`${t.min}–${t.max}`} />
            ))}
          </View>
        </Panel>

        {TYPE_ORDER.map((t) => (
          <View key={t} style={{ gap: space.md }}>
            <Label>{LOCK_TYPES[t].label.toUpperCase()}</Label>
            {SCORED_QUESTIONS.filter((q) => q.type === t).map((q) => (
              <View key={q.id} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.sm }}>
                <Text style={{ fontFamily: fonts.serif, fontSize: 19, lineHeight: 23, color: colors.ink }}>{q.prompt}</Text>
                <Text style={[styles.small, { marginTop: 4 }]}>{scoringSummary(q)}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={{ gap: space.sm }}>
          <Label>BIGBACK (BONUS)</Label>
          <Text style={styles.body}>
            {`${BONUS_QUESTIONS.length} optional food questions make a separate bigback level (1–10). It is just for fun and never changes your Lock-In Score. We never ask about weight, calories or body size.`}
          </Text>
        </View>

        <View style={{ gap: space.sm }}>
          <Label>RESEARCH</Label>
          <Text style={styles.body}>
            Answers are anonymous and may be used for informal academic research on student focus and discipline. We never ask for names, emails or anything identifying. This is a self-report quiz, not a medical or psychological assessment.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.inkSoft },
  small: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 17, color: colors.muted },
});
