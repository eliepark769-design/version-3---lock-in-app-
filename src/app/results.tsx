/**
 * E. Classification report: tier, score, data rows, radar chart, strengths,
 * vulnerabilities with tips, bigback badge, past scans, and sharing.
 * Opened without a fresh result (e.g. "past scans" from the start screen),
 * it shows the latest saved scan.
 */
import * as MediaLibrary from 'expo-media-library';
import { router, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { LOCK_TYPES, TYPE_ORDER } from '../../config/quiz';
import { BigbackBadge, RadarChart, ShareCard, SHARE_H, SHARE_W } from '../components/report';
import { DataRow, Label, Meter, Panel, Screen, TerminalButton } from '../components/ui';
import { haptic } from '../lib/haptics';
import { clearHistory, loadHistory } from '../lib/history';
import { tierFor, titleCase, type Result } from '../lib/scoring';
import { useQuiz } from '../lib/store';
import { colors, fonts, space } from '../theme';

export default function Results() {
  const { result: fresh, reset } = useQuiz();
  const [history, setHistory] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setHistory);
    }, []),
  );

  const result = fresh ?? history[0] ?? null;

  if (!result) {
    return (
      <Screen>
        <View style={{ flex: 1, padding: space.xl, justifyContent: 'center', gap: space.lg }}>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 32, color: colors.ink }}>No scans yet.</Text>
          <TerminalButton label="Begin scan →" onPress={() => router.replace('/consent')} />
        </View>
      </Screen>
    );
  }

  const tier = tierFor(result.score);
  const ranked = [...TYPE_ORDER].sort((a, b) => result.typeScores[b] - result.typeScores[a]);
  const strengths = ranked.slice(0, 2);
  const weaknesses = ranked.slice(-2).reverse();
  const previous = history.find((h) => h.id !== result.id);
  const delta = previous ? result.score - previous.score : null;
  const date = new Date(result.date);
  const dateText = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

  const capture = () => captureRef(cardRef, { format: 'png', quality: 1, width: 1080, height: 1350, result: 'tmpfile' });

  const share = async () => {
    try {
      setBusy(true);
      const uri = await capture();
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Sharing isn’t available on this device.');
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your result', UTI: 'public.png' });
    } catch {
      Alert.alert('Couldn’t create the share card', 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    try {
      setBusy(true);
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert('Photos access needed', 'Allow LOCK-IN METER to add photos in Settings to save your card.');
        return;
      }
      await MediaLibrary.Asset.create(await capture());
      haptic.success();
      Alert.alert('Saved to Photos');
    } catch {
      Alert.alert('Couldn’t save to Photos', 'Saving may not work inside Expo Go on some phones. Use Share and pick “Save Image” instead.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxxl, gap: space.xxl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>CLASSIFICATION REPORT</Label>
          <Label>{dateText}</Label>
        </View>

        {/* header */}
        <View>
          <Label>{`SUBJECT #${result.id}`}</Label>
          <Text style={{ marginTop: space.lg, fontFamily: fonts.serifItalic, fontSize: 20, color: colors.muted }}>You are</Text>
          <Text style={{ fontFamily: fonts.serif, fontSize: 52, lineHeight: 54, color: colors.ink }} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1}>
            {titleCase(tier.name)}.
          </Text>
          <View style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 100, lineHeight: 100, color: colors.ink }}>{result.score}</Text>
            <View style={{ paddingBottom: 14 }}>
              <Label>/ 100</Label>
              <Label>{result.lockType.toLowerCase()}</Label>
            </View>
          </View>
          <Text style={{ marginTop: space.md, fontFamily: fonts.serifItalic, fontSize: 20, lineHeight: 26, color: colors.inkSoft }}>{tier.verdict}</Text>
        </View>

        <View style={{ gap: 6 }}>
          <DataRow label="TIER" value={tier.name} />
          <DataRow label="SCORE" value={`${result.score}/100`} />
          <DataRow label="SCAN DATE" value={dateText} />
          <DataRow label="STATUS" value={tier.status} />
          {delta !== null ? <DataRow label="SINCE LAST" value={`${delta >= 0 ? '+' : ''}${delta}`} highlight={delta < 0} /> : null}
        </View>

        {/* chart + meters */}
        <View style={{ gap: space.lg }}>
          <RadarChart scores={result.typeScores} />
          <View style={{ gap: space.md }}>
            {TYPE_ORDER.map((t) => (
              <Meter key={t} label={LOCK_TYPES[t].label} value={result.typeScores[t]} bold={t === ranked[0]} />
            ))}
          </View>
        </View>

        {/* the raw stats behind the score */}
        {result.stats ? (
          <Panel title="STAT SHEET">
            <View style={{ gap: space.lg }}>
              {TYPE_ORDER.map((t) =>
                result.stats?.[t]?.length ? (
                  <View key={t} style={{ gap: 4 }}>
                    <Label>{`${LOCK_TYPES[t].label.toUpperCase()}${result.focus?.includes(t) ? ' · YOUR ARENA' : ''}`}</Label>
                    {result.stats[t]!.map(([label, value]) => (
                      <DataRow key={label} label={label} value={value} />
                    ))}
                  </View>
                ) : null,
              )}
            </View>
          </Panel>
        ) : null}

        {/* strengths */}
        <Panel title="STRENGTHS">
          <View style={{ gap: space.lg }}>
            {strengths.map((t) => (
              <View key={t}>
                <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.ink }}>{`${LOCK_TYPES[t].label} · ${result.typeScores[t]}`}</Text>
                <Text style={styles.body}>{LOCK_TYPES[t].strengthLine}</Text>
              </View>
            ))}
          </View>
        </Panel>

        {/* vulnerabilities */}
        <Panel title="VULNERABILITIES" brackets>
          <View style={{ gap: space.lg }}>
            {weaknesses.map((t) => (
              <View key={t}>
                <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.ink }}>{`${LOCK_TYPES[t].label} · ${result.typeScores[t]}`}</Text>
                {LOCK_TYPES[t].tips.map((tip) => (
                  <Text key={tip} style={styles.body}>{`— ${tip}`}</Text>
                ))}
              </View>
            ))}
          </View>
        </Panel>

        {result.bigback ? (
          <View style={{ gap: 6 }}>
            <BigbackBadge level={result.bigback.level} label={result.bigback.label} />
            <Label>bonus stat · not part of your score</Label>
          </View>
        ) : null}

        {/* share */}
        <View style={{ gap: space.sm }}>
          <TerminalButton label={busy ? 'Working…' : 'Share result'} onPress={share} disabled={busy} accessibilityHint="Opens the share sheet with an image of your result" />
          <TerminalButton variant="outline" label="Save to Photos" onPress={save} disabled={busy} />
        </View>

        {/* history */}
        <View style={{ gap: space.md }}>
          <Label>PAST SCANS // ON THIS DEVICE</Label>
          {history.length === 0 ? <Label>not.found</Label> : null}
          {history.slice(0, 10).map((h) => {
            const d = new Date(h.date);
            return (
              <DataRow
                key={h.id}
                label={`${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} #${h.id}`}
                value={`${h.score} · ${h.tier.toLowerCase()}`}
              />
            );
          })}
          {history.length > 0 ? (
            <TerminalButton
              variant="ghost"
              label="clear past scans"
              onPress={() =>
                Alert.alert('Clear past scans?', 'This removes every saved scan from this phone.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: () => clearHistory().then(() => setHistory([])) },
                ])
              }
              style={{ alignSelf: 'flex-start' }}
            />
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TerminalButton
            variant="ghost"
            label="retake scan"
            onPress={() => {
              reset();
              router.replace('/quiz');
            }}
          />
          <TerminalButton variant="ghost" label="how we score" onPress={() => router.push('/how')} />
          <TerminalButton variant="ghost" label="home" onPress={() => router.replace('/')} />
        </View>
      </ScrollView>

      {/* off-screen share card, captured at 1080×1350 */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -SHARE_W * 3, top: 0, width: SHARE_W, height: SHARE_H }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ShareCard ref={cardRef} result={result} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 6, fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.inkSoft },
});
