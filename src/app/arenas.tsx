/** Onboarding step 2: pick the arenas you're locking in on. Picks count double. */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FOCUS_WEIGHT, LOCK_TYPES, TYPE_ORDER } from '../../config/quiz';
import { Label, Screen, TerminalButton } from '../components/ui';
import { haptic } from '../lib/haptics';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

export default function Arenas() {
  const { focus, toggleFocus } = useQuiz();

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxxl, gap: space.xl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TerminalButton variant="ghost" label="back" onPress={() => router.back()} />
          <Label style={{ alignSelf: 'center' }}>step 2 of 3</Label>
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 40, lineHeight: 44, color: colors.ink }} accessibilityRole="header">
            Where are you locking in?
          </Text>
          <Text style={{ fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.inkSoft }}>
            {`Pick your arenas. You'll log stats for all four, but the ones you pick count ${FOCUS_WEIGHT}× in your score.`}
          </Text>
        </View>

        <View style={{ gap: space.md }}>
          {TYPE_ORDER.map((t, i) => {
            const on = focus.includes(t);
            return (
              <Pressable
                key={t}
                onPress={() => {
                  haptic.tick();
                  toggleFocus(t);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${LOCK_TYPES[t].label}. ${LOCK_TYPES[t].blurb}`}
                style={({ pressed }) => ({
                  borderWidth: 1,
                  borderColor: colors.ink,
                  backgroundColor: on ? colors.ink : 'transparent',
                  padding: space.lg,
                  gap: 6,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: on ? colors.nightMuted : colors.muted }}>
                    {`ARENA 0${i + 1}`}
                  </Text>
                  <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: on ? colors.paper : colors.muted }}>
                    {on ? `■ ${FOCUS_WEIGHT}× weight` : '□'}
                  </Text>
                </View>
                <Text style={{ fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: on ? colors.paper : colors.ink }}>
                  {LOCK_TYPES[t].label}
                </Text>
                <Text style={{ fontFamily: fonts.mono, fontSize: 12, lineHeight: 18, color: on ? colors.nightMuted : colors.inkSoft }}>
                  {LOCK_TYPES[t].blurb}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TerminalButton
          label={focus.length ? `Log my stats →` : 'Weigh all equally →'}
          onPress={() => router.push('/quiz')}
        />
      </ScrollView>
    </Screen>
  );
}
