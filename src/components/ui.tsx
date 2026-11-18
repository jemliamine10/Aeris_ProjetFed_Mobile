import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming, interpolateColor } from "react-native-reanimated";
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, RefreshCw } from "lucide-react-native";
import { color, font, gradient, radius, shadow } from "@/theme/tokens";
import type { Tone } from "@/lib/format";
import { initials as toInitials } from "@/lib/format";

/* ------------------------------------------------------------------ text */

type Variant = "display" | "hero" | "title" | "heading" | "body" | "bodyStrong" | "small" | "caption" | "eyebrow" | "mono" | "number";
const V: Record<Variant, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 34, letterSpacing: -0.8, color: color.ink },
  hero: { fontFamily: font.display, fontSize: 40, lineHeight: 44, letterSpacing: -1.4, color: color.onDark },
  title: { fontFamily: font.display, fontSize: 26, lineHeight: 31, letterSpacing: -0.7, color: color.ink },
  heading: { fontFamily: font.bodyBold, fontSize: 17, color: color.ink },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22, color: color.body },
  bodyStrong: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 21, color: color.inkSoft },
  small: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 18, color: color.muted },
  caption: { fontFamily: font.body, fontSize: 12, lineHeight: 16, color: color.faint },
  eyebrow: { fontFamily: font.monoMedium, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: "#497e74" },
  mono: { fontFamily: font.mono, fontSize: 12, letterSpacing: 0.4, color: color.muted },
  number: { fontFamily: font.display, fontSize: 30, letterSpacing: -1, color: color.ink, fontVariant: ["tabular-nums"] },
};
export function Txt({ variant = "body", style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text {...rest} style={[V[variant], style]} />;
}

/* --------------------------------------------------------------- motion */

/** Layout keys belong to the Pressable (so width/flex/% sizes work); visuals scale with the inner view. */
const OUTER = new Set(["flex", "flexGrow", "flexShrink", "flexBasis", "alignSelf", "width", "minWidth", "maxWidth", "height", "minHeight", "maxHeight",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical", "position", "top", "left", "right", "bottom", "zIndex"]);
function splitStyle(style: StyleProp<ViewStyle>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {}, inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (OUTER.has(k) ? outer : inner)[k] = v;
  if (Object.keys(outer).some(k => k !== "position" && k !== "zIndex" && !k.startsWith("margin") && !["top", "left", "right", "bottom"].includes(k))) inner.flexGrow = 1;
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/** Pressable that scales down on press, with a light haptic tap. */
export function Tap({ onPress, children, style, disabled, haptic = true, scaleTo = 0.97, accessibilityLabel }: {
  onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; disabled?: boolean; haptic?: boolean; scaleTo?: number; accessibilityLabel?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const { outer, inner } = splitStyle(style);
  return (
    <Pressable
      style={outer}
      accessibilityRole="button" accessibilityLabel={accessibilityLabel} disabled={disabled}
      onPressIn={() => { s.set(withSpring(scaleTo, { damping: 18, stiffness: 320 })); }}
      onPressOut={() => { s.set(withSpring(1, { damping: 14, stiffness: 260 })); }}
      onPress={() => { if (haptic && Platform.OS !== "web") void Haptics.selectionAsync(); onPress?.(); }}
    >
      <Animated.View style={[inner, anim, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Staggered entrance for list items and cards. */
export function Enter({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Animated.View entering={FadeInDown.delay(Math.min(i, 10) * 55).duration(420).springify().damping(18)} style={style}>{children}</Animated.View>;
}

/* -------------------------------------------------------------- buttons */

type BtnKind = "primary" | "secondary" | "ghost" | "light" | "danger";
export function Button({ title, onPress, kind = "primary", icon, busy, disabled, style, small, onDark }: {
  title: string; onPress?: () => void; kind?: BtnKind; icon?: ReactNode; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean; onDark?: boolean;
}) {
  const fg = kind === "primary" || kind === "danger" ? "#fff" : kind === "light" ? color.deepSea : onDark ? color.tealSoft : color.tealInk;
  const inner = (
    <View style={[styles.btnInner, small && { minHeight: 40, paddingHorizontal: 14 }]}>
      {busy ? <ActivityIndicator color={fg} size="small" /> : icon}
      <Txt style={{ fontFamily: font.bodyBold, fontSize: small ? 13.5 : 15, color: fg }}>{title}</Txt>
    </View>
  );
  return (
    <Tap onPress={onPress} disabled={disabled || busy} style={[styles.btn, kind === "secondary" && styles.btnSecondary, kind === "ghost" && styles.btnGhost, kind === "light" && styles.btnLight, kind === "danger" && styles.btnDanger, kind === "primary" && shadow.card, style]}>
      {kind === "primary" ? <LinearGradient colors={[...gradient.tealButton]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btnFill}>{inner}</LinearGradient> : inner}
    </Tap>
  );
}

export function IconButton({ icon, onPress, dark, label, badge }: { icon: ReactNode; onPress?: () => void; dark?: boolean; label: string; badge?: number }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={[styles.iconBtn, dark ? styles.iconBtnDark : styles.iconBtnLight]}>
      {icon}
      {!!badge && <View style={styles.dotBadge}><Txt style={{ color: "#fff", fontSize: 10, fontFamily: font.bodyBold }}>{badge > 9 ? "9+" : badge}</Txt></View>}
    </Tap>
  );
}

/* ---------------------------------------------------------------- cards */

export function Card({ children, style, onPress, i }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; i?: number }) {
  const body = <View style={[styles.card, style]}>{children}</View>;
  const wrapped = onPress ? <Tap onPress={onPress} scaleTo={0.985}>{body}</Tap> : body;
  return i === undefined ? wrapped : <Enter i={i}>{wrapped}</Enter>;
}

/** Translucent card for dark backgrounds. */
export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

const TONE: Record<Tone, { bg: string; fg: string; dot: string }> = {
  amber: { bg: color.amberBg, fg: color.amberInk, dot: color.amber },
  coral: { bg: color.coralBg, fg: color.coralInk, dot: color.coral },
  green: { bg: color.greenBg, fg: color.greenInk, dot: color.green },
  sky: { bg: color.skyBg, fg: color.skyInk, dot: color.sky },
  teal: { bg: "#e3f4f0", fg: color.tealDeep, dot: color.teal },
  neutral: { bg: "#eef2f1", fg: "#5b6d67", dot: "#9aaba6" },
};
export function Badge({ label, tone = "neutral", style }: { label: string; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const t = TONE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]}>
      <View style={[styles.badgeDot, { backgroundColor: t.dot }]} />
      <Txt style={{ fontFamily: font.bodySemi, fontSize: 12, color: t.fg }}>{label}</Txt>
    </View>
  );
}

export function Avatar({ name, size = 44, dark }: { name: string | null | undefined; size?: number; dark?: boolean }) {
  return (
    <LinearGradient colors={dark ? ["#1e5a57", "#123c3d"] : ["#e4f2ec", "#d3e9e1"]} style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: "center", justifyContent: "center" }}>
      <Txt style={{ fontFamily: font.bodyBold, fontSize: size * 0.34, color: dark ? color.tealSoft : "#36786e" }}>{toInitials(name)}</Txt>
    </LinearGradient>
  );
}

export function Row({ title, subtitle, left, right, onPress, i }: { title: string; subtitle?: string | null; left?: ReactNode; right?: ReactNode; onPress?: () => void; i?: number }) {
  return (
    <Card i={i} onPress={onPress} style={styles.row}>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong" numberOfLines={1}>{title}</Txt>
        {!!subtitle && <Txt variant="small" numberOfLines={2} style={{ marginTop: 2 }}>{subtitle}</Txt>}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={color.faint} /> : null)}
    </Card>
  );
}

export function Section({ eyebrow, title, action, onAction, children, style }: { eyebrow?: string; title?: string; action?: string; onAction?: () => void; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 26 }, style]}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 12, paddingHorizontal: 2 }}>
        <View style={{ flex: 1 }}>
          {!!eyebrow && <Txt variant="eyebrow">{eyebrow}</Txt>}
          {!!title && <Txt variant="title" style={{ fontSize: 22, marginTop: 4 }}>{title}</Txt>}
        </View>
        {!!action && <Tap onPress={onAction}><Txt style={{ fontFamily: font.bodyBold, fontSize: 13, color: color.tealDeep }}>{action}</Txt></Tap>}
      </View>
      {children}
    </View>
  );
}

export function Stat({ label, value, unit, hint, tone }: { label: string; value: string; unit?: string; hint?: string; tone?: Tone }) {
  return (
    <View style={styles.stat}>
      <Txt variant="caption" style={{ color: color.muted }}>{label}</Txt>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, marginTop: 6 }}>
        <Txt variant="number" style={{ fontSize: 26 }}>{value}</Txt>
        {!!unit && <Txt variant="small" style={{ marginBottom: 4 }}>{unit}</Txt>}
      </View>
      {!!hint && <Badge label={hint} tone={tone ?? "neutral"} style={{ marginTop: 8, alignSelf: "flex-start" }} />}
    </View>
  );
}

/* ---------------------------------------------------------------- input */

export function Field({ label, dark, style, ...props }: TextInputProps & { label?: string; dark?: boolean }) {
  const [focus, setFocus] = useState(false);
  const f = useSharedValue(0);
  useEffect(() => { f.value = withTiming(focus ? 1 : 0, { duration: 180 }); }, [focus, f]);
  const ring = useAnimatedStyle(() => ({
    borderColor: interpolateColor(f.value, [0, 1], dark ? ["rgba(255,255,255,0.14)", color.teal] : [color.line, color.tealDeep]),
  }));
  return (
    <View style={{ gap: 7 }}>
      {!!label && <Txt variant="small" style={{ color: dark ? color.onDarkMuted : color.body, fontFamily: font.bodySemi }}>{label}</Txt>}
      <Animated.View style={[styles.field, dark ? styles.fieldDark : styles.fieldLight, ring]}>
        <TextInput
          placeholderTextColor={dark ? "#7fa69e" : "#93a39e"}
          {...props}
          onFocus={e => { setFocus(true); props.onFocus?.(e); }}
          onBlur={e => { setFocus(false); props.onBlur?.(e); }}
          style={[{ flex: 1, fontFamily: font.body, fontSize: 16, color: dark ? "#fff" : color.ink, paddingVertical: Platform.OS === "web" ? 12 : 13, ...(Platform.OS === "web" ? { outlineStyle: "none" } : {}) } as unknown as TextStyle, style as TextStyle]}
        />
      </Animated.View>
    </View>
  );
}

/** Segmented control with a sliding pill. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex(o => o.value === value));
  const x = useSharedValue(0);
  const seg = w / options.length;
  useEffect(() => { x.value = withSpring(idx * seg, { damping: 20, stiffness: 220 }); }, [idx, seg, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={styles.seg} onLayout={e => setW(e.nativeEvent.layout.width - 8)}>
      {w > 0 && <Animated.View style={[styles.segPill, { width: seg }, pill]} />}
      {options.map(o => (
        <Pressable key={o.value} style={styles.segItem} onPress={() => { if (Platform.OS !== "web") void Haptics.selectionAsync(); onChange(o.value); }}>
          <Txt style={{ fontFamily: font.bodySemi, fontSize: 13.5, color: o.value === value ? color.ink : color.muted }}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

/* -------------------------------------------------------- page scaffold */

/** Light page with pull-to-refresh. `header` scrolls with content (the dark hero). */
export function Page({ children, header, onRefresh, refreshing, padded = true, bottomInset = 110 }: {
  children: ReactNode; header?: ReactNode; onRefresh?: () => void; refreshing?: boolean; padded?: boolean; bottomInset?: number;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomInset }}
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.teal} colors={[color.tealDeep]} /> : undefined}
      >
        {header}
        <View style={padded ? { paddingHorizontal: 18 } : undefined}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** Header for pushed (detail) screens. */
export function StackHeader({ title, subtitle, right, dark }: { title: string; subtitle?: string; right?: ReactNode; dark?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.stackHeader, { paddingTop: insets.top + 8 }, dark && { backgroundColor: color.deepSea, borderBottomColor: "transparent" }]}>
      <IconButton label="Retour" dark={dark} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} icon={<ChevronLeft size={20} color={dark ? color.onDark : color.inkSoft} />} />
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <Txt variant="heading" numberOfLines={1} style={dark ? { color: "#fff" } : undefined}>{title}</Txt>
        {!!subtitle && <Txt variant="caption" numberOfLines={1} style={dark ? { color: color.onDarkMuted } : undefined}>{subtitle}</Txt>}
      </View>
      {right ?? <View style={{ width: 40 }} />}
    </View>
  );
}

export function SafeTop({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: dark ? color.night : color.paper }}>{children}</SafeAreaView>;
}

/* --------------------------------------------------------------- states */

export function Skeleton({ h = 74, style }: { h?: number; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(0.45);
  useEffect(() => { o.value = withRepeat(withTiming(1, { duration: 750 }), -1, true); }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height: h, borderRadius: radius.md, backgroundColor: "#e6eeeb", marginBottom: 10 }, a, style]} />;
}
export function Loading({ rows = 3 }: { rows?: number }) {
  return <View style={{ marginTop: 6 }}>{Array.from({ length: rows }, (_, i) => <Skeleton key={i} />)}</View>;
}

export function Empty({ title, text, icon }: { title: string; text?: string; icon?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>{icon ?? <Inbox size={22} color={color.tealDeep} />}</View>
      <Txt variant="bodyStrong" style={{ textAlign: "center" }}>{title}</Txt>
      {!!text && <Txt variant="small" style={{ textAlign: "center", marginTop: 4 }}>{text}</Txt>}
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.error}>
      <AlertTriangle size={18} color={color.coralInk} />
      <Txt variant="small" style={{ flex: 1, color: color.coralInk }}>{message}</Txt>
      {onRetry && <Tap onPress={onRetry} style={styles.retry}><RefreshCw size={14} color={color.coralInk} /></Tap>}
    </View>
  );
}

export function Notice({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <View style={[styles.notice, dark && { backgroundColor: "rgba(112,211,197,0.08)", borderColor: "rgba(112,211,197,0.2)" }]}>
      <View style={styles.noticeDot} />
      <Txt variant="caption" style={{ flex: 1, color: dark ? color.onDarkMuted : "#4c786b" }}>{text}</Txt>
    </View>
  );
}

export function useMounted() { const m = useRef(true); useEffect(() => () => { m.current = false; }, []); return m; }

const styles = StyleSheet.create({
  btn: { borderRadius: radius.md, overflow: "hidden" },
  btnFill: { borderRadius: radius.md },
  btnInner: { minHeight: 52, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  btnSecondary: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#d3e6df" },
  btnGhost: { backgroundColor: "transparent" },
  btnLight: { backgroundColor: color.teal },
  btnDanger: { backgroundColor: color.coral },
  iconBtn: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  iconBtnLight: { backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft },
  iconBtnDark: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  dotBadge: { position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: color.coral, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: color.deepSea },
  card: { backgroundColor: color.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: color.lineSoft, ...shadow.card },
  glass: { backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(160,235,220,0.16)", borderRadius: radius.lg, padding: 16 },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, alignSelf: "flex-start" },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10, paddingVertical: 14 },
  stat: { flex: 1, backgroundColor: "#fff", borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: color.lineSoft, ...shadow.card },
  field: { borderRadius: radius.sm, borderWidth: 1.2, paddingHorizontal: 14, flexDirection: "row", alignItems: "center" },
  fieldLight: { backgroundColor: "#fff" },
  fieldDark: { backgroundColor: "rgba(255,255,255,0.06)" },
  seg: { flexDirection: "row", backgroundColor: "#e7efec", borderRadius: radius.md, padding: 4 },
  segPill: { position: "absolute", top: 4, left: 4, bottom: 4, borderRadius: 12, backgroundColor: "#fff", ...shadow.card },
  segItem: { flex: 1, alignItems: "center", paddingVertical: 10 },
  stackHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, backgroundColor: color.paper, borderBottomWidth: 1, borderBottomColor: color.lineSoft },
  empty: { alignItems: "center", paddingVertical: 34, paddingHorizontal: 24, backgroundColor: "#fff", borderRadius: radius.lg, borderWidth: 1, borderColor: color.lineSoft, borderStyle: "dashed" },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: color.mist, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  error: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: color.coralBg, borderRadius: radius.md, padding: 14, marginVertical: 8 },
  retry: { padding: 6 },
  notice: { flexDirection: "row", gap: 9, alignItems: "center", backgroundColor: "#eaf4ef", borderWidth: 1, borderColor: "#dbe9e2", borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 9 },
  noticeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#268270" },
});
