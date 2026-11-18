import { useEffect, type ReactNode } from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Ellipse, G, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { color, gradient } from "@/theme/tokens";
import { Txt } from "./ui";

/** The AERIS mark: three orbital ellipses rotated -30° (same geometry as the web .brand-mark). */
export function BrandMark({ size = 28, stroke = color.onDark, spin = false }: { size?: number; stroke?: string; spin?: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (spin) r.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1, false);
  }, [spin, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="-20 -20 40 40">
        <G rotation={-30}>
          {[0, 60, 120].map(a => (
            <Ellipse key={a} cx={0} cy={0} rx={12} ry={7} fill="none" stroke={stroke} strokeWidth={1.3} opacity={0.92} rotation={a} />
          ))}
        </G>
      </Svg>
    </Animated.View>
  );
}

export function Wordmark({ dark = true, size = 22 }: { dark?: boolean; size?: number }) {
  const c = dark ? color.onDark : color.inkSoft;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: size * 0.45 }}>
      <BrandMark size={size * 1.2} stroke={c} />
      <Txt variant="display" style={{ fontSize: size, letterSpacing: size * 0.08, color: c }}>
        AERIS<Txt variant="display" style={{ fontSize: size, color: color.mint }}>.</Txt>
      </Txt>
    </View>
  );
}

/** Soft breathing teal halo (the landing-page atmosphere), drawn with an SVG radial gradient. */
export function Halo({ size = 420, style, delay = 0 }: { size?: number; style?: ViewStyle; delay?: number }) {
  const s = useSharedValue(0.92);
  const o = useSharedValue(0.55);
  useEffect(() => {
    s.value = withDelay(delay, withRepeat(withSequence(withTiming(1.06, { duration: 4200, easing: Easing.inOut(Easing.sin) }), withTiming(0.92, { duration: 4200, easing: Easing.inOut(Easing.sin) })), -1));
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(0.9, { duration: 4200 }), withTiming(0.55, { duration: 4200 })), -1));
  }, [s, o, delay]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size, height: size }, style, anim]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#8ff0e0" stopOpacity={0.42} />
            <Stop offset="0.45" stopColor="#3fb3a4" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#0d2a2e" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={size} height={size} fill="url(#halo)" />
      </Svg>
    </Animated.View>
  );
}

/** Slow drifting particles, deterministic positions. */
export function Particles({ count = 18, height = 300 }: { count?: number; height?: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => <Particle key={i} i={i} height={height} />)}
    </View>
  );
}
function Particle({ i, height }: { i: number; height: number }) {
  const seed = (n: number) => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  const y = useSharedValue(0);
  const o = useSharedValue(0);
  useEffect(() => {
    const d = 5000 + seed(3) * 6000;
    y.value = withDelay(seed(4) * 3000, withRepeat(withTiming(-40 - seed(5) * 40, { duration: d, easing: Easing.inOut(Easing.sin) }), -1, true));
    o.value = withDelay(seed(4) * 3000, withRepeat(withTiming(0.25 + seed(6) * 0.6, { duration: d / 2 }), -1, true));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  const size = 2 + seed(2) * 3;
  return <Animated.View style={[{ position: "absolute", left: `${seed(0) * 100}%`, top: seed(1) * height, width: size, height: size, borderRadius: size, backgroundColor: color.tealSoft }, st]} />;
}

/** Dark gradient hero used at the top of each home screen, with a rounded bottom edge. */
export function DarkHero({ children, style, compact = false }: { children: ReactNode; style?: ViewStyle; compact?: boolean }) {
  return (
    <View style={[styles.hero, compact && { paddingBottom: 26 }, style]}>
      <LinearGradient colors={[...gradient.hero]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Halo size={460} style={{ right: -170, top: -150 }} />
      <Halo size={300} style={{ left: -140, bottom: -160 }} delay={1800} />
      <Particles count={14} height={260} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: "hidden",
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    paddingHorizontal: 22,
    paddingBottom: 34,
    ...(Platform.OS === "web" ? {} : {}),
  },
});
