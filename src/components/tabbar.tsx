import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import type { BottomTabBarProps } from "expo-router/tabs";
import { color, font } from "@/theme/tokens";
import { Txt } from "./ui";

/** Floating glass tab bar with a sliding teal indicator. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const [w, setW] = useState(0);
  const count = state.routes.length;
  const seg = (w - 12) / count;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(state.index * seg, { damping: 19, stiffness: 210 }); }, [state.index, seg, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {Platform.OS === "ios" ? <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} /> : null}
        {w > 0 && <Animated.View style={[styles.pill, { width: seg }, pill]} />}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]!;
          const focused = index === state.index;
          const label = typeof options.title === "string" ? options.title : route.name;
          const badge = options.tabBarBadge;
          const onPress = () => {
            const ev = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (Platform.OS !== "web") void Haptics.selectionAsync();
            if (!focused && !ev.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label} onPress={onPress} style={styles.item}>
              <View>
                {options.tabBarIcon?.({ focused, color: focused ? color.deepSea : "#a9cbc3", size: 21 })}
                {badge !== undefined && badge !== null && badge !== 0 && (
                  <View style={styles.badge}><Txt style={{ fontSize: 9.5, color: "#fff", fontFamily: font.bodyBold }}>{String(badge)}</Txt></View>
                )}
              </View>
              <Txt numberOfLines={1} style={[styles.label, { color: focused ? color.deepSea : "#a9cbc3" }]}>{label}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 14, right: 14 },
  bar: {
    flexDirection: "row", padding: 6, borderRadius: 26, overflow: "hidden",
    backgroundColor: Platform.OS === "ios" ? "rgba(7,29,31,0.72)" : "rgba(7,29,31,0.95)",
    borderWidth: 1, borderColor: "rgba(143,240,224,0.16)",
    shadowColor: "#021012", shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 14,
  },
  pill: { position: "absolute", top: 6, bottom: 6, left: 6, borderRadius: 20, backgroundColor: color.teal,
    shadowColor: color.teal, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  item: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8, gap: 3 },
  label: { fontFamily: font.bodySemi, fontSize: 10.5 },
  badge: { position: "absolute", top: -5, right: -10, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: color.coral, alignItems: "center", justifyContent: "center" },
});
