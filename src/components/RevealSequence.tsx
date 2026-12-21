/**
 * The result reveal:
 *   1. PROCESSING SUBJECT DATA… with a data stream and a ~2s loading bar
 *   2. Line-art padlock: key slides in, turns, lock shakes, shackle pops
 *      (glow burst, pixel particles, haptic thud, optional click)
 *   3. NOTIFICATION // RESULT_READY panel slides in with a bounce
 *   4. Score counts up from 0
 * Tap anywhere to skip. With Reduce Motion on, it shows the final state.
 * The celebration scales with the tier (`intensity` in config/quiz.ts).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { haptic } from '../lib/haptics';
import { tierFor, titleCase, type Result } from '../lib/scoring';
import { colors, fonts, glow, space } from '../theme';
import { Label, Panel } from './ui';

const BASE_W = 200;
const BASE_H = 240;
const INK = colors.nightText;

type Props = {
  result: Result;
  streamLines: string[];
  onDone?: () => void;
  playClick: () => void;
};

export function RevealSequence({ result, streamLines, onDone, playClick }: Props) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const k = Math.max(0.75, Math.min(1.1, (height - 520) / BASE_H));
  const W = BASE_W * k;
  const H = BASE_H * k;

  const tier = tierFor(result.score);
  const intensity = tier.intensity;
  const lift = (10 + 22 * intensity) * k;
  const swing = 16 * intensity;
  const shakes = intensity >= 0.8 ? 2 : intensity >= 0.5 ? 3 : 5;
  const particleCount = Math.round(4 + 14 * intensity);

  // ---- shared values -------------------------------------------------------
  const progress = useSharedValue(0);
  const stream = useSharedValue(0);
  const processO = useSharedValue(1);
  const lockIn = useSharedValue(0);
  const keyX = useSharedValue(-120 * k);
  const keyO = useSharedValue(0);
  const keyScale = useSharedValue(1.15);
  const keyRot = useSharedValue(0);
  const groupX = useSharedValue(0);
  const shackleY = useSharedValue(0);
  const shackleRot = useSharedValue(0);
  const burstS = useSharedValue(0.3);
  const burstO = useSharedValue(0);
  const sparks = useSharedValue(0);
  const notifO = useSharedValue(0);
  const notifY = useSharedValue(-36);
  const scoreV = useSharedValue(0);

  const [shown, setShown] = useState(0);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useAnimatedReaction(
    () => Math.round(scoreV.value),
    (cur, prev) => {
      if (cur !== prev) scheduleOnRN(setShown, cur);
    },
  );
  useAnimatedReaction(
    () => Math.round(progress.value * 100),
    (cur, prev) => {
      if (cur !== prev && cur % 4 === 0) scheduleOnRN(setPct, cur);
    },
  );

  const all = [progress, stream, processO, lockIn, keyX, keyO, keyScale, keyRot, groupX, shackleY, shackleRot, burstS, burstO, sparks, notifO, notifY, scoreV];

  const finish = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    all.forEach((v) => cancelAnimation(v));
    progress.set(1);
    processO.set(0);
    lockIn.set(1);
    keyX.set(0);
    keyO.set(1);
    keyScale.set(1);
    keyRot.set(90);
    groupX.set(0);
    shackleY.set(-lift);
    shackleRot.set(-swing);
    burstO.set(0);
    sparks.set(1);
    notifO.set(1);
    notifY.set(0);
    scoreV.set(result.score);
    setShown(result.score);
    setPct(100);
    setDone(true);
    onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.score, lift, swing]);

  useEffect(() => {
    if (reduced) {
      haptic.thud();
      const t = setTimeout(finish, 0);
      return () => clearTimeout(t);
    }
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    const out = Easing.out(Easing.cubic);

    // 1. processing (bar speeds up toward the end, never stalls at 99%)
    progress.set(withTiming(1, { duration: 2000, easing: Easing.in(Easing.quad) }));
    stream.set(withTiming(1, { duration: 2000, easing: Easing.linear }));

    // 2. padlock
    at(2000, () => {
      processO.set(withTiming(0, { duration: 250 }));
      lockIn.set(withTiming(1, { duration: 350, easing: out }));
    });
    at(2350, () => {
      keyO.set(withTiming(1, { duration: 150 }));
      keyX.set(withTiming(0, { duration: 350, easing: out }));
      keyScale.set(withTiming(1, { duration: 350, easing: out }));
    });
    at(2720, () => {
      haptic.light();
      keyRot.set(withTiming(90, { duration: 260, easing: Easing.inOut(Easing.quad) }));
    });
    const shakeAt = 3020;
    const step = 45;
    at(shakeAt, () => {
      haptic.light();
      const seq = [];
      for (let i = 0; i < shakes; i++) seq.push(withTiming(-6 * k, { duration: step }), withTiming(6 * k, { duration: step }));
      seq.push(withTiming(0, { duration: step }));
      groupX.set(withSequence(...seq));
    });
    const popAt = shakeAt + shakes * step * 2 + step + 40;
    at(popAt, () => {
      haptic.thud();
      playClick();
      shackleY.set(withSpring(-lift, { damping: 9, stiffness: 240 }));
      shackleRot.set(withDelay(80, withSpring(-swing, { damping: 7, stiffness: 120 })));
      burstS.set(0.3);
      burstS.set(withTiming(1.6 + intensity, { duration: 700, easing: out }));
      burstO.set(withSequence(withTiming(0.25 + 0.6 * intensity, { duration: 70 }), withTiming(0, { duration: 650 })));
      sparks.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    });

    // 3. notification
    at(popAt + 250, () => {
      notifO.set(withTiming(1, { duration: 200 }));
      notifY.set(withSpring(0, { damping: 11, stiffness: 160 }));
    });

    // 4. score count-up
    at(popAt + 550, () => {
      scoreV.set(withTiming(result.score, { duration: 1100, easing: out }));
    });
    at(popAt + 1700, () => {
      haptic.tick();
      setDone(true);
      onDone?.();
    });

    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // ---- animated styles -------------------------------------------------------
  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const streamStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -stream.value * 180 }] }));
  const processStyle = useAnimatedStyle(() => ({ opacity: processO.value }));
  const groupStyle = useAnimatedStyle(() => ({
    opacity: lockIn.value,
    transform: [{ translateX: groupX.value }, { scale: 0.92 + 0.08 * lockIn.value }],
  }));
  const shackleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: shackleY.value }, { rotate: `${shackleRot.value}deg` }],
  }));
  const keyStyle = useAnimatedStyle(() => ({
    opacity: keyO.value,
    transform: [{ translateX: keyX.value }, { scale: keyScale.value }, { rotate: `${keyRot.value}deg` }],
  }));
  const burstStyle = useAnimatedStyle(() => ({ opacity: burstO.value, transform: [{ scale: burstS.value }] }));
  const notifStyle = useAnimatedStyle(() => ({ opacity: notifO.value, transform: [{ translateY: notifY.value }] }));

  const particles = useMemo(
    () =>
      Array.from({ length: particleCount }, (_, i) => {
        const angle = -Math.PI / 2 + ((i / particleCount) * 2 - 1) * (Math.PI * 0.75) + (i % 2 ? 0.12 : -0.08);
        return { angle, dist: (50 + ((i * 37) % 45)) * k, size: i % 3 === 0 ? 5 : 3 };
      }),
    [particleCount, k],
  );

  const stream2 = useMemo(() => [...streamLines, ...streamLines, ...streamLines], [streamLines]);

  return (
    <Pressable
      style={{ flex: 1 }}
      disabled={done}
      onPress={finish}
      accessibilityRole="button"
      accessibilityLabel={done ? undefined : 'Skip animation'}
      accessibilityHint={done ? undefined : 'Shows your result right away'}
    >
      {/* ---- stage: processing + padlock ---- */}
      <View style={{ height: H + 70, alignItems: 'center', justifyContent: 'center' }}>
        {/* 1. processing */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingHorizontal: space.xl }, processStyle]}>
          <Text style={[styles.mono, { color: INK, fontSize: 12, letterSpacing: 1.5 }, glow.text]}>PROCESSING SUBJECT DATA...</Text>
          <View style={{ height: 150, overflow: 'hidden', marginTop: space.lg }}>
            <Animated.View style={streamStyle}>
              {stream2.map((l, i) => (
                <Text key={i} style={[styles.mono, { color: colors.nightMuted, fontSize: 11, lineHeight: 18 }]}>
                  {l}
                </Text>
              ))}
            </Animated.View>
          </View>
          <View style={{ marginTop: space.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label surface="night">DECRYPTING</Label>
            <Label surface="night">{pct}%</Label>
          </View>
          <View style={{ marginTop: 8, height: 3, backgroundColor: colors.nightLine }}>
            <Animated.View style={[{ height: 3, backgroundColor: INK }, barStyle]} />
          </View>
        </Animated.View>

        {/* glow burst */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              width: 150 * k,
              height: 150 * k,
              borderRadius: 75 * k,
              borderWidth: 1.5,
              borderColor: INK,
              // a thin ring that expands like a shockwave, centred on the shackle: stage padding (35) + shackle centre (≈70) − radius
              top: 35 + 70 * k - 75 * k,
              left: '50%',
              marginLeft: -75 * k,
            },
            burstStyle,
          ]}
        />

        {/* 2. padlock */}
        <Animated.View style={[{ width: W, height: H }, glow.soft, groupStyle]}>
          {/* shackle (behind the body) */}
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [138 * k, 104 * k, 0] }, shackleStyle]}>
            <Svg width={W} height={H} viewBox={`0 0 ${BASE_W} ${BASE_H}`}>
              <GlowPath d="M62 112 V62 a38 38 0 0 1 76 0 V150" />
            </Svg>
          </Animated.View>
          {/* body */}
          <View style={StyleSheet.absoluteFill}>
            <Svg width={W} height={H} viewBox={`0 0 ${BASE_W} ${BASE_H}`}>
              <Rect x={36} y={104} width={128} height={104} rx={4} fill={colors.night} stroke={INK} strokeOpacity={0.08} strokeWidth={9} />
              <Rect x={36} y={104} width={128} height={104} rx={4} fill={colors.night} stroke={INK} strokeWidth={1.6} />
              <Circle cx={100} cy={150} r={8} fill="none" stroke={INK} strokeWidth={1.4} />
              <Line x1={100} y1={158} x2={100} y2={178} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
            </Svg>
          </View>
          {/* key (rotates around the keyhole) */}
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [100 * k, 150 * k, 0] }, keyStyle]}>
            <Svg width={W} height={H} viewBox={`0 0 ${BASE_W} ${BASE_H}`}>
              <GlowPath d="M100 150 V126" />
              <GlowCircle cx={100} cy={113} r={13} />
              <Circle cx={100} cy={113} r={4} fill="none" stroke={INK} strokeWidth={1.2} />
            </Svg>
          </Animated.View>
          {/* pixel particles */}
          {particles.map((p, i) => (
            <Particle key={i} progress={sparks} angle={p.angle} dist={p.dist} size={p.size} x={100 * k} y={60 * k} />
          ))}
        </Animated.View>
      </View>

      {/* ---- 3 + 4. notification with verdict and score ---- */}
      <Animated.View style={[{ paddingHorizontal: space.xl }, notifStyle]}>
        <Panel title="NOTIFICATION // RESULT_READY" surface="night" brackets style={glow.soft}>
          <Label surface="night">{`SUBJECT #${result.id}`}</Label>
          <Text style={{ marginTop: space.md, fontFamily: fonts.serifItalic, fontSize: 18, color: colors.nightMuted }}>You are</Text>
          <Text
            style={[{ fontFamily: fonts.serif, fontSize: 40, lineHeight: 44, color: INK }, glow.text]}
            accessibilityRole="header"
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {titleCase(tier.name)}.
          </Text>
          <Text style={{ marginTop: 6, fontFamily: fonts.serifItalic, fontSize: 16, lineHeight: 21, color: colors.nightMuted }}>{tier.verdict}</Text>
          <View style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <Text
              style={[{ fontFamily: fonts.serif, fontSize: 84, lineHeight: 84, color: INK, fontVariant: ['tabular-nums'] }, glow.text]}
              accessibilityLabel={`Score ${result.score} out of 100`}
            >
              {shown}
            </Text>
            <View style={{ paddingBottom: 12 }}>
              <Label surface="night">/ 100</Label>
              <Label surface="night">{result.lockType.toLowerCase()}</Label>
            </View>
          </View>
        </Panel>
      </Animated.View>

      {!done ? (
        <Text style={[styles.mono, { textAlign: 'center', marginTop: space.lg, color: colors.nightMuted, fontSize: 11 }]}>tap to skip</Text>
      ) : null}
    </Pressable>
  );
}

function GlowPath({ d }: { d: string }) {
  return (
    <>
      <Path d={d} fill="none" stroke={INK} strokeOpacity={0.07} strokeWidth={10} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={INK} strokeOpacity={0.14} strokeWidth={5} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </>
  );
}

function GlowCircle({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <>
      <Circle cx={cx} cy={cy} r={r} fill={colors.night} stroke={INK} strokeOpacity={0.12} strokeWidth={6} />
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={1.6} />
    </>
  );
}

function Particle({
  progress,
  angle,
  dist,
  size,
  x,
  y,
}: {
  progress: SharedValue<number>;
  angle: number;
  dist: number;
  size: number;
  x: number;
  y: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p <= 0 || p >= 1 ? 0 : 1 - p,
      transform: [{ translateX: Math.cos(angle) * dist * p }, { translateY: Math.sin(angle) * dist * p + 30 * p * p }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, backgroundColor: INK }, style]}
    />
  );
}

const styles = StyleSheet.create({
  mono: { fontFamily: fonts.mono },
});
