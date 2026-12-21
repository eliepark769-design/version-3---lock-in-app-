/** B. Subject agreement + optional, skippable demographics. */
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DEMOGRAPHICS, type DemographicKey } from '../../config/quiz';
import { Label, Panel, Screen, TerminalButton } from '../components/ui';
import { haptic } from '../lib/haptics';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

export default function Consent() {
  const { consented, setConsented, demographics, setDemographic } = useQuiz();

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxxl, gap: space.xl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TerminalButton variant="ghost" label="back" onPress={() => router.back()} />
          <Label style={{ alignSelf: 'center' }}>step 1 of 3</Label>
        </View>

        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 40, lineHeight: 44, color: colors.ink }} accessibilityRole="header">
          Before we read you.
        </Text>

        <Panel title="SUBJECT AGREEMENT" brackets>
          <View style={{ gap: space.sm }}>
            {[
              'Your answers are anonymous. We never ask for your name, email or anything that identifies you.',
              'Anonymous answers may be used for informal academic research on student focus and discipline.',
              'Body stats, GPA and IQ are optional. Skip anything you don’t want to share.',
              'In this prototype, nothing leaves your device. Past scans are saved only on this device.',
              'You can stop at any time.',
            ].map((t) => (
              <Text key={t} style={{ fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.inkSoft }}>
                {`— ${t}`}
              </Text>
            ))}
          </View>

          <Pressable
            onPress={() => {
              haptic.tick();
              setConsented(!consented);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consented }}
            accessibilityLabel="I agree to the subject agreement"
            style={{ marginTop: space.lg, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderWidth: 1,
                borderColor: colors.ink,
                backgroundColor: consented ? colors.ink : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {consented ? <Text style={{ color: colors.paper, fontSize: 14, lineHeight: 16 }}>✓</Text> : null}
            </View>
            <Text style={{ flex: 1, fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>I agree</Text>
          </Pressable>
        </Panel>

        <View style={{ gap: space.lg }}>
          <View>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 24, color: colors.ink }}>A little about you</Text>
            <Label style={{ marginTop: 4 }}>optional · skip anything</Label>
          </View>
          {(Object.keys(DEMOGRAPHICS) as DemographicKey[]).map((key) => (
            <View key={key} style={{ gap: space.sm }}>
              <Label>{DEMOGRAPHICS[key].label.toUpperCase()}</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup" accessibilityLabel={DEMOGRAPHICS[key].label}>
                {DEMOGRAPHICS[key].options.map((opt) => {
                  const on = demographics[key] === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => {
                        haptic.tick();
                        setDemographic(key, on ? undefined : opt);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      style={{
                        minHeight: 40,
                        paddingHorizontal: 14,
                        justifyContent: 'center',
                        borderRadius: 999,
                        borderWidth: StyleSheet.hairlineWidth * 2,
                        borderColor: colors.ink,
                        backgroundColor: on ? colors.ink : 'transparent',
                      }}
                    >
                      <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: on ? colors.paper : colors.ink }}>{opt}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <TerminalButton
          label="Continue →"
          disabled={!consented}
          accessibilityHint={consented ? undefined : 'Agree to the subject agreement first'}
          onPress={() => router.push('/arenas')}
        />
      </ScrollView>
    </Screen>
  );
}
