/**
 * Design system components: Panel, DataRow, GridBackground, Scanlines,
 * TerminalButton, Label, Screen.
 * All take a `surface` ('paper' | 'night') so they work on both backgrounds.
 */
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { haptic } from '../lib/haptics';
import { colors, fonts, space, surfaceColors, type Surface } from '../theme';

// ---------------------------------------------------------------------------
// Screen: safe-area aware page shell (notch + home indicator)
// ---------------------------------------------------------------------------
export function Screen({
  children,
  surface = 'paper',
  edges = ['top', 'bottom', 'left', 'right'],
  style,
}: {
  children: ReactNode;
  surface?: Surface;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: surfaceColors(surface).bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Label: small mono caption
// ---------------------------------------------------------------------------
export function Label({ children, surface = 'paper', style }: { children: ReactNode; surface?: Surface; style?: object }) {
  return (
    <Text style={[{ fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: surfaceColors(surface).muted }, style]}>
      {children}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Panel: hairline box with a title bar (label left, small circles right)
// and optional corner brackets, like a focus frame.
// ---------------------------------------------------------------------------
export function Panel({
  title,
  children,
  surface = 'paper',
  brackets = false,
  style,
}: {
  title?: string;
  children: ReactNode;
  surface?: Surface;
  brackets?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = surfaceColors(surface);
  return (
    <View style={[{ borderWidth: StyleSheet.hairlineWidth, borderColor: c.fg, backgroundColor: c.bg }, style]}>
      {title ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: space.md,
            paddingVertical: 8,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: c.fg,
          }}
        >
          <Text style={{ fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1.2, color: c.fg }}>{title}</Text>
          <View style={{ flexDirection: 'row', gap: 5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.dot, { borderColor: c.fg }]} />
            <View style={[styles.dot, { borderColor: c.fg }]} />
            <View style={[styles.dot, { borderColor: c.fg, backgroundColor: c.fg }]} />
          </View>
        </View>
      ) : null}
      <View style={{ padding: space.lg }}>{children}</View>
      {brackets ? <Brackets color={c.fg} /> : null}
    </View>
  );
}

function Brackets({ color }: { color: string }) {
  const s = 12;
  const w = 1.5;
  const o = -5;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: o, top: o, width: s, height: s, borderLeftWidth: w, borderTopWidth: w, borderColor: color }} />
      <View style={{ position: 'absolute', right: o, top: o, width: s, height: s, borderRightWidth: w, borderTopWidth: w, borderColor: color }} />
      <View style={{ position: 'absolute', left: o, bottom: o, width: s, height: s, borderLeftWidth: w, borderBottomWidth: w, borderColor: color }} />
      <View style={{ position: 'absolute', right: o, bottom: o, width: s, height: s, borderRightWidth: w, borderBottomWidth: w, borderColor: color }} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// DataRow: "LABEL .......... VALUE"
// ---------------------------------------------------------------------------
export function DataRow({
  label,
  value,
  surface = 'paper',
  highlight = false,
}: {
  label: string;
  value: string;
  surface?: Surface;
  highlight?: boolean;
}) {
  const c = surfaceColors(surface);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.mono, { color: c.muted }]}>{label}</Text>
      <Text style={[styles.mono, { flex: 1, color: c.muted }]} numberOfLines={1} ellipsizeMode="clip">
        {'.'.repeat(80)}
      </Text>
      <Text style={[styles.mono, { color: highlight ? colors.ember : c.fg }]}>{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// GridBackground: faint spec-sheet grid with nodes at intersections
// ---------------------------------------------------------------------------
export function GridBackground({ surface = 'paper', size = 36, opacity = 0.5 }: { surface?: Surface; size?: number; opacity?: number }) {
  const c = surfaceColors(surface);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" opacity={opacity}>
        <Defs>
          <Pattern id="grid" width={size} height={size} patternUnits="userSpaceOnUse">
            <Line x1="0" y1="0" x2={size} y2="0" stroke={c.line} strokeWidth={0.5} />
            <Line x1="0" y1="0" x2="0" y2={size} stroke={c.line} strokeWidth={0.5} />
            <Rect x={-1} y={-1} width={2} height={2} fill={c.line} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grid)" />
      </Svg>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Scanlines: very faint horizontal lines (reads as paper grain on paper,
// CRT texture on night). Purely decorative.
// ---------------------------------------------------------------------------
export function Scanlines({ surface = 'night', opacity = 0.06 }: { surface?: Surface; opacity?: number }) {
  const color = surface === 'night' ? '#ffffff' : '#000000';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="scan" width={4} height={3} patternUnits="userSpaceOnUse">
            <Rect x={0} y={0} width={4} height={1} fill={color} opacity={opacity} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#scan)" />
      </Svg>
    </View>
  );
}

// ---------------------------------------------------------------------------
// TerminalButton
//   primary: ink pill with italic serif ("Continue →")
//   outline: hairline pill
//   ghost:   quiet mono text button
// ---------------------------------------------------------------------------
export function TerminalButton({
  label,
  onPress,
  variant = 'primary',
  surface = 'paper',
  disabled = false,
  accessibilityHint,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  surface?: Surface;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = surfaceColors(surface);
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        haptic.tick();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: 48,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: variant === 'ghost' ? 4 : 22,
          borderRadius: 999,
          backgroundColor: isPrimary ? c.fg : 'transparent',
          borderWidth: variant === 'outline' ? StyleSheet.hairlineWidth * 2 : 0,
          borderColor: c.fg,
          opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Text
        style={
          variant === 'ghost'
            ? { fontFamily: fonts.mono, fontSize: 13, color: c.muted, textDecorationLine: 'underline' }
            : { fontFamily: fonts.serifItalic, fontSize: 22, color: isPrimary ? c.bg : c.fg }
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Meter: thin line meter used on the report and share card
// ---------------------------------------------------------------------------
export function Meter({ label, value, surface = 'paper', bold = false }: { label: string; value: number; surface?: Surface; bold?: boolean }) {
  const c = surfaceColors(surface);
  return (
    <View accessible accessibilityLabel={`${label}: ${value} out of 100`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[styles.mono, { color: c.fg }]}>{label.toLowerCase()}</Text>
        <Text style={[styles.mono, { color: c.fg }]}>{value}</Text>
      </View>
      <View style={{ marginTop: 6, height: 2, justifyContent: 'center' }}>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
        <View style={{ position: 'absolute', left: 0, width: `${value}%`, height: bold ? 2 : 1, backgroundColor: c.fg }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1 },
  mono: { fontFamily: fonts.mono, fontSize: 12 },
});
