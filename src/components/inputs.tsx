/**
 * Quiz inputs: Slider, Stepper, ScaleInput, ChoiceList.
 * Every value change gives a light haptic tick, and each input works with
 * screen readers (adjustable / radio roles).
 */
import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { ChoiceOption } from '../../config/quiz';
import { haptic } from '../lib/haptics';
import { colors, fonts, space } from '../theme';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number, step: number, min: number) => Math.round((v - min) / step) * step + min;
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

// ---------------------------------------------------------------------------
// Big value readout shared by slider and stepper
// ---------------------------------------------------------------------------
export function ValueReadout({ value, unit, maxLabel, max }: { value: number; unit: string; maxLabel?: string; max: number }) {
  const text = maxLabel && value >= max ? maxLabel : fmt(value);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={{ fontFamily: fonts.serif, fontSize: 88, lineHeight: 92, color: colors.ink, fontVariant: ['tabular-nums'] }}>{text}</Text>
      <Text style={{ fontFamily: fonts.serifItalic, fontSize: 26, color: colors.ink }}>{unit}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Slider (thin line + ink dot), drag or tap anywhere on the track
// ---------------------------------------------------------------------------
export function Slider({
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
  const track = useRef<ComponentRef<typeof View>>(null);
  const geo = useRef({ x: 0, w: 1 });
  const last = useRef(value);
  const cb = useRef(onChange);
  useEffect(() => {
    last.current = value;
    cb.current = onChange;
  });

  const responder = useMemo(() => {
    const setFromPageX = (pageX: number) => {
    const ratio = clamp((pageX - geo.current.x) / geo.current.w, 0, 1);
    const v = clamp(snap(min + ratio * (max - min), step, min), min, max);
    const rounded = Math.round(v * 100) / 100;
    if (rounded !== last.current) {
      last.current = rounded;
      haptic.tick();
      cb.current(rounded);
    }
    };
    // refs are only read inside the touch handlers, never during render
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const pageX = e.nativeEvent.pageX;
        track.current?.measureInWindow((x, _y, w) => {
          geo.current = { x, w: Math.max(w, 1) };
          setFromPageX(pageX);
        });
      },
      onPanResponderMove: (_e, g) => setFromPageX(g.moveX),
    });
  }, [min, max, step]);

  const ratio = (value - min) / (max - min);
  const stepBy = (dir: 1 | -1) => {
    const v = clamp(Math.round((value + dir * step) * 100) / 100, min, max);
    if (v !== value) {
      haptic.tick();
      onChange(v);
    }
  };

  return (
    <View>
      <View
        ref={track}
        onLayout={(e: LayoutChangeEvent) => (geo.current.w = e.nativeEvent.layout.width)}
        {...responder.panHandlers}
        style={{ height: 48, justifyContent: 'center' }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: `${maxLabel && value >= max ? maxLabel : fmt(value)} ${unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => stepBy(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.ink }} />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${ratio * 100}%`,
            marginLeft: -11,
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: colors.ink,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.tick}>{fmt(min)}</Text>
        <Text style={styles.tick}>{maxLabel ?? fmt(max)}</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Stepper: − value +
// ---------------------------------------------------------------------------
export function Stepper({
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
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: `${maxLabel && value >= max ? maxLabel : value} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => change(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <RoundButton symbol="−" onPress={() => change(-1)} disabled={value <= min} />
      <ValueReadout value={value} unit={unit} maxLabel={maxLabel} max={max} />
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
      style={({ pressed }) => ({
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.25 : pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.ink }}>{symbol}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// ScaleInput: 1–5 circles with end labels
// ---------------------------------------------------------------------------
export function ScaleInput({
  value,
  onChange,
  lowLabel,
  highLabel,
}: {
  value: number;
  onChange: (v: number) => void;
  lowLabel: string;
  highLabel: string;
}) {
  return (
    <View accessibilityRole="radiogroup">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n === value;
          return (
            <Pressable
              key={n}
              onPress={() => {
                haptic.tick();
                onChange(n);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${n} of 5${n === 1 ? `, ${lowLabel}` : n === 5 ? `, ${highLabel}` : ''}`}
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                borderWidth: 1,
                borderColor: colors.ink,
                backgroundColor: on ? colors.ink : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: on ? colors.paper : colors.ink }}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ marginTop: space.md, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.tick}>{lowLabel}</Text>
        <Text style={styles.tick}>{highLabel}</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// ChoiceList: single choice, hairline-separated rows
// ---------------------------------------------------------------------------
export function ChoiceList({
  options,
  value,
  onChange,
}: {
  options: ChoiceOption[];
  value: number | undefined;
  onChange: (index: number) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }}>
      {options.map((o, i) => {
        const on = value === i;
        return (
          <Pressable
            key={o.label}
            onPress={() => {
              haptic.tick();
              onChange(i);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            style={({ pressed }) => ({
              minHeight: 56,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.line,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                borderWidth: 1,
                borderColor: colors.ink,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink }} /> : null}
            </View>
            <Text style={{ flex: 1, fontFamily: on ? fonts.serifItalic : fonts.serif, fontSize: 22, color: on ? colors.ink : colors.inkSoft }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted },
});
