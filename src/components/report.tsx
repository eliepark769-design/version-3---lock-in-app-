/** Report pieces: RadarChart, SubjectFile, ShareCard, MuteButton, BigbackBadge. */
import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { LOCK_TYPES, TYPE_ORDER, type Stat, type TypeId, type Units } from '../../config/quiz';
import { formatAnswer, tierFor, titleCase, type Answers, type Result } from '../lib/scoring';
import { colors, fonts, space, surfaceColors, type Surface } from '../theme';
import { DataRow, Label, Meter } from './ui';

// ---------------------------------------------------------------------------
// RadarChart: four axes (physical, academic, screen, spiritual)
// ---------------------------------------------------------------------------
export function RadarChart({ scores, size = 340 }: { scores: Record<TypeId, number>; size?: number }) {
  const c = size / 2;
  // leave room at the sides for the axis labels
  const r = size / 2 - 94;
  const n = TYPE_ORDER.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v] as const;
  };
  const ring = (v: number) => TYPE_ORDER.map((_, i) => pt(i, v).join(',')).join(' ');
  const shape = TYPE_ORDER.map((t, i) => pt(i, scores[t] / 100).join(',')).join(' ');
  const desc = TYPE_ORDER.map((t) => `${LOCK_TYPES[t].label} ${scores[t]}`).join(', ');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Radar chart. ${desc}`} style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        {[0.25, 0.5, 0.75, 1].map((v) => (
          <Polygon key={v} points={ring(v)} fill="none" stroke={colors.line} strokeWidth={1} />
        ))}
        {TYPE_ORDER.map((_, i) => {
          const [x, y] = pt(i, 1);
          return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke={colors.line} strokeWidth={1} />;
        })}
        <Polygon points={shape} fill={colors.ink} fillOpacity={0.08} stroke={colors.ink} strokeWidth={1.5} />
        {TYPE_ORDER.map((t, i) => {
          const [x, y] = pt(i, scores[t] / 100);
          return <Circle key={t} cx={x} cy={y} r={3} fill={colors.ink} />;
        })}
        {TYPE_ORDER.map((t, i) => {
          const [x, y] = pt(i, 1.12);
          const anchor = Math.abs(x - c) < 1 ? 'middle' : x > c ? 'start' : 'end';
          return (
            <SvgText key={t} x={x} y={y + 4} fontFamily={fonts.mono} fontSize={11} fill={colors.muted} textAnchor={anchor}>
              {`${t} ${scores[t]}`}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

// ---------------------------------------------------------------------------
// SubjectFile: collapsible live list of answers during the quiz
// ---------------------------------------------------------------------------
export function SubjectFile({ stats, answers, units }: { stats: Stat[]; answers: Answers; units: Units }) {
  const [open, setOpen] = useState(false);
  const answered = stats.filter((q) => answers[q.id] !== undefined);
  return (
    <View style={{ borderWidth: StyleSheet.hairlineWidth, borderColor: colors.ink }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Subject file, ${answered.length} entries`}
        accessibilityHint={open ? 'Collapses the list of your stats' : 'Shows your stats so far'}
        style={{ minHeight: 44, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Label>{`SUBJECT FILE // ${answered.length} ${answered.length === 1 ? 'ENTRY' : 'ENTRIES'}`}</Label>
        <Label>{open ? 'hide' : 'show'}</Label>
      </Pressable>
      {open ? (
        <ScrollView style={{ maxHeight: 200 }} contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.md, gap: 4 }}>
          {answered.length === 0 ? <Label>not.found</Label> : null}
          {answered.map((q) => (
            <DataRow key={q.id} label={q.fileLabel} value={formatAnswer(q, answers[q.id], units, answers)} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// BigbackBadge
// ---------------------------------------------------------------------------
export function BigbackBadge({ level, label, surface = 'paper' }: { level: number; label: string; surface?: Surface }) {
  const c = surfaceColors(surface);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
      accessible
      accessibilityLabel={`Bigback level ${level}, ${label}. Bonus, not part of your score.`}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: c.fg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: c.fg }}>{level}</Text>
      </View>
      <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: c.fg }}>{`bigback level · ${label}`}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// ShareCard: drawn at 360×450 and captured at 1080×1350 (4:5)
// ---------------------------------------------------------------------------
export const SHARE_W = 360;
export const SHARE_H = 450;

export const ShareCard = forwardRef<ComponentRef<typeof View>, { result: Result }>(function ShareCard({ result }, ref) {
  const tier = tierFor(result.score);
  return (
    <View ref={ref} collapsable={false} style={{ width: SHARE_W, height: SHARE_H, backgroundColor: colors.paper, padding: 28 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={card.mono}>LOCK-IN METER</Text>
        <Text style={card.mono}>{`subject ${result.id}`}</Text>
      </View>
      <View style={{ marginTop: 14, height: StyleSheet.hairlineWidth, backgroundColor: colors.ink }} />
      <Text style={{ marginTop: 26, fontFamily: fonts.serifItalic, fontSize: 16, color: colors.muted }}>I am</Text>
      <Text style={{ fontFamily: fonts.serif, fontSize: 46, lineHeight: 48, color: colors.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {titleCase(tier.name)}.
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 82, lineHeight: 82, color: colors.ink }}>{result.score}</Text>
        <View style={{ paddingBottom: 10 }}>
          <Text style={card.mono}>/ 100</Text>
          <Text style={card.mono}>{result.lockType.toLowerCase()}</Text>
        </View>
      </View>
      <View style={{ marginTop: 18, gap: 9 }}>
        {TYPE_ORDER.map((t) => (
          <Meter key={t} label={LOCK_TYPES[t].label} value={result.typeScores[t]} />
        ))}
      </View>
      <View style={{ marginTop: 'auto', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {result.bigback ? <BigbackBadge level={result.bigback.level} label={result.bigback.label} /> : <View />}
      </View>
      <Text style={[card.mono, { marginTop: 12, color: colors.muted }]}>how locked in are you?</Text>
    </View>
  );
});

const card = StyleSheet.create({
  mono: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.ink },
});

// ---------------------------------------------------------------------------
// MuteButton: speaker icon, saved preference
// ---------------------------------------------------------------------------
export function MuteButton({ muted, onPress, surface = 'night' }: { muted: boolean; onPress: () => void; surface?: Surface }) {
  const c = surfaceColors(surface);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: !muted }}
      accessibilityLabel="Click sound"
      hitSlop={8}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.fg} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 9v6h4l5 4V5L8 9z" />
        {muted ? <Path d="M17 9l5 6M22 9l-5 6" /> : <Path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
      </Svg>
    </Pressable>
  );
}
