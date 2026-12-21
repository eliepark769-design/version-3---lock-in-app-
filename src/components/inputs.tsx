/**
 * Stat sheet inputs: typed numbers, height, chips and compact steppers.
 * Each stat is one row: label + where-to-find-it hint on the left, the value
 * on the right. Blank optional stats count as skipped.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ChoiceOption, Stat, Units } from '../../config/quiz';
import { haptic } from '../lib/haptics';
import { formatTime, unitLabel } from '../lib/scoring';
import { colors, fonts, space } from '../theme';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** "7:30" → 7.5 minutes; "7.5" → 7.5. NaN when it can't be read. */
export function parseEntry(text: string, time?: boolean): number {
  const t = text.trim().replace(',', '.');
  if (!t) return NaN;
  if (time && t.includes(':')) {
    const [m, s] = t.split(':');
    const mm = Number(m);
    const ss = Number(s || 0);
    if (!Number.isFinite(mm) || !Number.isFinite(ss) || ss >= 60) return NaN;
    return mm + ss / 60;
  }
  return Number(t);
}

// ---------------------------------------------------------------------------
// One stat row
// ---------------------------------------------------------------------------
export function StatRow({
  stat,
  value,
  units,
  onChange,
}: {
  stat: Stat;
  value: number | undefined;
  units: Units;
  onChange: (v: number | undefined) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const input = stat.input;
  const stacked = input.kind === 'choice' || input.kind === 'height';

  let control: ReactNode = null;
  switch (input.kind) {
    case 'number':
      control = (
        <NumberField
          // remount when units flip so the converted value shows
          key={units}
          stat={stat}
          value={value}
          unit={unitLabel(stat, units)}
          onChange={onChange}
          onError={setError}
        />
      );
      break;
    case 'stepper':
      control = <MiniStepper {...input} value={value ?? input.default} onChange={onChange} label={stat.label} />;
      break;
    case 'choice':
      control = <Chips options={input.options} value={value} onChange={onChange} label={stat.label} />;
      break;
    case 'height':
      control = <HeightField key={units} value={value} units={units} onChange={onChange} />;
      break;
  }

  return (
    <View style={styles.row}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'stretch' : 'center', gap: stacked ? space.sm : space.md }}>
        <View style={{ flex: stacked ? undefined : 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={styles.label}>{stat.label.toUpperCase()}</Text>
            <Text style={styles.tag}>{stat.required ? 'required' : stat.scored === false ? 'not scored' : 'optional'}</Text>
          </View>
          {stat.where ? <Text style={styles.where}>{stat.where}</Text> : null}
        </View>
        {control}
      </View>
      {error ? (
        <Text style={[styles.where, { color: colors.ember, marginTop: 4 }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Typed number
// ---------------------------------------------------------------------------
function NumberField({
  stat,
  value,
  unit,
  onChange,
  onError,
}: {
  stat: Stat;
  value: number | undefined;
  unit: string;
  onChange: (v: number | undefined) => void;
  onError: (e: string | null) => void;
}) {
  const input = stat.input as Extract<Stat['input'], { kind: 'number' }>;
  const initial = value === undefined ? '' : input.time ? formatTime(value) : String(value);
  const [text, setText] = useState(initial);

  const commit = (t: string) => {
    setText(t);
    if (!t.trim()) {
      onError(null);
      return onChange(undefined);
    }
    const v = parseEntry(t, input.time);
    if (!Number.isFinite(v)) {
      onError(input.time ? 'Use minutes:seconds, like 8:30.' : 'Numbers only.');
      return onChange(undefined);
    }
    if (v < input.min || v > input.max) {
      onError(`Between ${input.min} and ${input.max}${unit ? ` ${unit}` : ''}.`);
      return onChange(undefined);
    }
    onError(null);
    onChange(input.decimals || input.time ? v : Math.round(v));
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      <TextInput
        value={text}
        onChangeText={commit}
        placeholder={input.placeholder ?? '—'}
        placeholderTextColor={colors.line}
        keyboardType={input.time ? 'numbers-and-punctuation' : input.decimals ? 'decimal-pad' : 'number-pad'}
        returnKeyType="done"
        maxLength={7}
        accessibilityLabel={`${stat.label}${unit ? `, in ${unit}` : ''}`}
        style={styles.field}
      />
      {unit ? <Text style={styles.unit}>{unit}</Text> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Height: ft + in, or cm
// ---------------------------------------------------------------------------
function HeightField({ value, units, onChange }: { value: number | undefined; units: Units; onChange: (v: number | undefined) => void }) {
  const [ft, setFt] = useState(value !== undefined && units === 'imperial' ? String(Math.floor(value / 12)) : '');
  const [inch, setInch] = useState(value !== undefined && units === 'imperial' ? String(Math.round(value % 12)) : '');
  const [cm, setCm] = useState(value !== undefined && units === 'metric' ? String(Math.round(value)) : '');

  if (units === 'metric') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <TextInput
          value={cm}
          onChangeText={(t) => {
            setCm(t);
            const v = Number(t);
            onChange(t.trim() && v >= 100 && v <= 250 ? v : undefined);
          }}
          placeholder="175"
          placeholderTextColor={colors.line}
          keyboardType="number-pad"
          maxLength={3}
          accessibilityLabel="Height in centimetres"
          style={styles.field}
        />
        <Text style={styles.unit}>cm</Text>
      </View>
    );
  }
  const update = (f: string, i: string) => {
    const fv = Number(f);
    const iv = i.trim() ? Number(i) : 0;
    onChange(f.trim() && fv >= 3 && fv <= 8 && iv >= 0 && iv < 12 ? fv * 12 + iv : undefined);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      <TextInput
        value={ft}
        onChangeText={(t) => {
          setFt(t);
          update(t, inch);
        }}
        placeholder="5"
        placeholderTextColor={colors.line}
        keyboardType="number-pad"
        maxLength={1}
        accessibilityLabel="Height, feet"
        style={[styles.field, { width: 48 }]}
      />
      <Text style={styles.unit}>ft</Text>
      <TextInput
        value={inch}
        onChangeText={(t) => {
          setInch(t);
          update(ft, t);
        }}
        placeholder="9"
        placeholderTextColor={colors.line}
        keyboardType="number-pad"
        maxLength={2}
        accessibilityLabel="Height, inches"
        style={[styles.field, { width: 56 }]}
      />
      <Text style={styles.unit}>in</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Compact stepper: − value +
// ---------------------------------------------------------------------------
function MiniStepper({
  min,
  max,
  step,
  value,
  onChange,
  label,
  unit,
  maxLabel,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  label: string;
  unit: string;
  maxLabel?: string;
}) {
  const change = (dir: 1 | -1) => {
    const v = clamp(value + dir * step, min, max);
    if (v !== value) {
      haptic.tick();
      onChange(v);
    }
  };
  const shown = maxLabel && value >= max ? maxLabel : String(value);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: `${shown} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => change(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <RoundButton symbol="−" onPress={() => change(-1)} disabled={value <= min} />
      <View style={{ minWidth: 44, alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.ink, fontVariant: ['tabular-nums'] }}>{shown}</Text>
        <Text style={styles.unitSmall}>{unit}</Text>
      </View>
      <RoundButton symbol="+" onPress={() => change(1)} disabled={value >= max} />
    </View>
  );
}

function RoundButton({ symbol, onPress, disabled }: { symbol: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      importantForAccessibility="no"
      accessibilityElementsHidden
      hitSlop={6}
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 1,
        borderColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.25 : pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ fontFamily: fonts.serif, fontSize: 22, lineHeight: 26, color: colors.ink }}>{symbol}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Chips: single choice; tap the selected chip again to clear it
// ---------------------------------------------------------------------------
export function Chips({
  options,
  value,
  onChange,
  label,
}: {
  options: ChoiceOption[];
  value: number | undefined;
  onChange: (index: number | undefined) => void;
  label: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o, i) => {
        const on = value === i;
        return (
          <Pressable
            key={o.label}
            onPress={() => {
              haptic.tick();
              onChange(on ? undefined : i);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            style={({ pressed }) => ({
              minHeight: 40,
              paddingHorizontal: 16,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.ink,
              backgroundColor: on ? colors.ink : 'transparent',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: on ? colors.paper : colors.ink }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  label: { fontFamily: fonts.monoMedium, fontSize: 12, letterSpacing: 0.6, color: colors.ink },
  tag: { fontFamily: fonts.mono, fontSize: 10, color: colors.muted },
  where: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 15, color: colors.muted },
  field: {
    width: 84,
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.ink,
    textAlign: 'right',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  unit: { fontFamily: fonts.serifItalic, fontSize: 18, color: colors.ink, minWidth: 20 },
  unitSmall: { fontFamily: fonts.mono, fontSize: 10, color: colors.muted },
});
