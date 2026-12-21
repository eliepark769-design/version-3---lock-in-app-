/** F. How we score: the method, generated from config/quiz.ts so it never drifts. */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FOCUS_WEIGHT, FULLY_LOCKED_SPREAD, LOCK_TYPES, TIERS, TYPE_ORDER } from '../../config/quiz';
import { DataRow, Label, Panel, Screen, TerminalButton } from '../components/ui';
import { BONUS_STATS, SCORED_STATS, scoringSummary } from '../lib/scoring';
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
          {`You log real numbers, not opinions. Each stat becomes 0–10 points using the bands below. Each arena averages the stats you gave into a 0–100 sub-score; optional stats you skip are left out, not counted as zero. Your Lock-In Score is the weighted average of the four arenas, and the arenas you pick count ${FOCUS_WEIGHT}×. Lifts are scored against your bodyweight (×BW), with separate standards for men and women; if you skip sex we average the two. If all four arenas are within ${FULLY_LOCKED_SPREAD} points of each other you are Fully Locked; otherwise your lock type is your strongest arena.`}
        </Text>

        <Panel title="BASE WEIGHTS">
          <View style={{ gap: 6 }}>
            {TYPE_ORDER.map((t) => (
              <DataRow key={t} label={LOCK_TYPES[t].label.toUpperCase()} value={`${Math.round((LOCK_TYPES[t].weight / totalWeight) * 100)}%`} />
            ))}
            <Text style={styles.small}>{`Your picked arenas count ${FOCUS_WEIGHT}× on top of these.`}</Text>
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
            {SCORED_STATS.filter((q) => q.type === t).map((q) => (
              <View key={q.id} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.sm }}>
                <Text style={{ fontFamily: fonts.serif, fontSize: 19, lineHeight: 23, color: colors.ink }}>{q.label}</Text>
                <Text style={[styles.small, { marginTop: 4 }]}>{scoringSummary(q)}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={{ gap: space.sm }}>
          <Label>BIGBACK (BONUS)</Label>
          <Text style={styles.body}>
            {`${BONUS_STATS.length} optional food stats make a separate bigback level (1–10). It is just for fun and never changes your Lock-In Score.`}
          </Text>
        </View>

        <View style={{ gap: space.sm }}>
          <Label>RESEARCH</Label>
          <Text style={styles.body}>
            Answers are anonymous and may be used for informal academic research on student focus and discipline. We never ask for names, emails or anything identifying. Stats are self-reported and optional where marked. This is not a medical or psychological assessment.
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
