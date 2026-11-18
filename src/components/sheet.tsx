import { useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { OverlayHost } from "./overlay";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color } from "@/theme/tokens";
import { Txt } from "./ui";

/** Bottom sheet with a dimmed backdrop and a spring-in panel. */
export function Sheet({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(open);
  const y = useSharedValue(600);
  const o = useSharedValue(0);
  useEffect(() => {
    if (open) {
      // Mount the modal before animating it in; unmount after the exit animation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      y.value = withTiming(0, { duration: 340, easing: Easing.out(Easing.cubic) });
      o.value = withTiming(1, { duration: 260 });
    } else if (visible) {
      y.value = withTiming(700, { duration: 240, easing: Easing.in(Easing.cubic) });
      o.value = withTiming(0, { duration: 240 });
      const t = setTimeout(() => setVisible(false), 250);
      return () => clearTimeout(t);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <OverlayHost visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, dim]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Fermer" />
        </Animated.View>
        <Animated.View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 18) }, panel]}>
          <View style={styles.grab} />
          <Txt variant="title" style={{ fontSize: 22 }}>{title}</Txt>
          {!!subtitle && <Txt variant="small" style={{ marginTop: 4 }}>{subtitle}</Txt>}
          <ScrollView style={{ marginTop: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </OverlayHost>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(2,12,13,0.55)" },
  panel: { backgroundColor: color.paper, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10, maxHeight: "88%" },
  grab: { alignSelf: "center", width: 42, height: 5, borderRadius: 3, backgroundColor: "#cfdcd8", marginBottom: 14 },
});
