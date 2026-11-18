import { useEffect, useState, type ReactNode } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaInsetsContext, SafeAreaFrameContext } from "react-native-safe-area-context";
import { BatteryFull, Signal, Wifi } from "lucide-react-native";
import { Halo } from "./brand";
import { Txt } from "./ui";
import { color, font } from "@/theme/tokens";

/**
 * Web preview only: renders the app inside a phone (iPhone-class, 393×852 points) so the
 * desktop browser shows it like a simulator. On iOS / Android this is a pass-through.
 * Sheets portal into #aeris-phone-overlay so they stay inside the screen.
 */
export const PHONE = { w: 393, h: 852, radius: 56, insetTop: 54, insetBottom: 30 };

export function PhoneFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== "web") return <>{children}</>;
  if (width < 520) {
    // Phone-sized browser window. With ?showcase=1 (screen recordings for the demo video),
    // apply real iPhone safe-area insets so the layout matches a device.
    if (!isShowcase()) return <>{children}</>;
    return (
      <SafeAreaInsetsContext.Provider value={{ top: PHONE.insetTop, bottom: PHONE.insetBottom, left: 0, right: 0 }}>
        <View style={{ flex: 1 }}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    );
  }
  const scale = Math.min(1, (height - 48) / (PHONE.h + 28));
  return (
    <View style={styles.desk}>
      <LinearGradient colors={["#020809", "#071d1f", "#0d2a2e"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Halo size={900} style={{ left: width / 2 - 450, top: height / 2 - 450 }} />
      <View style={[styles.device, { transform: [{ scale }] }]}>
        <View style={[styles.button, { left: -4, top: 170, height: 34 }]} />
        <View style={[styles.button, { left: -4, top: 224, height: 62 }]} />
        <View style={[styles.button, { left: -4, top: 298, height: 62 }]} />
        <View style={[styles.button, { right: -4, top: 250, height: 96 }]} />
        <View style={styles.screen}>
          <SafeAreaFrameContext.Provider value={{ x: 0, y: 0, width: PHONE.w, height: PHONE.h }}>
            <SafeAreaInsetsContext.Provider value={{ top: PHONE.insetTop, bottom: PHONE.insetBottom, left: 0, right: 0 }}>
              <View style={{ flex: 1 }}>{children}</View>
            </SafeAreaInsetsContext.Provider>
          </SafeAreaFrameContext.Provider>
          <View nativeID="aeris-phone-overlay" pointerEvents="box-none" style={StyleSheet.absoluteFill} />
          <StatusBarMock />
          <View pointerEvents="none" style={styles.island} />
          <View pointerEvents="none" style={styles.home} />
        </View>
      </View>
      <Txt variant="caption" style={styles.caption}>AERIS mobile · aperçu web dans un cadre de téléphone · iOS & Android via Expo</Txt>
    </View>
  );
}

function isShowcase(): boolean {
  try {
    if (globalThis.location?.search.includes("showcase=1")) globalThis.sessionStorage?.setItem("aeris.showcase", "1");
    return globalThis.sessionStorage?.getItem("aeris.showcase") === "1";
  } catch { return false; }
}

function StatusBarMock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);
  return (
    <View pointerEvents="none" style={styles.status}>
      <Txt style={{ fontFamily: font.bodyBold, fontSize: 16, color: "#fff", width: 80, textAlign: "center" }}>
        {now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
      </Txt>
      <View style={{ flexDirection: "row", gap: 6, alignItems: "center", width: 80, justifyContent: "center" }}>
        <Signal size={15} color="#fff" strokeWidth={2.4} /><Wifi size={15} color="#fff" strokeWidth={2.4} /><BatteryFull size={20} color="#fff" strokeWidth={2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desk: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: color.night },
  device: {
    width: PHONE.w + 28, height: PHONE.h + 28, borderRadius: PHONE.radius + 14, padding: 14, backgroundColor: "#0b0f10",
    borderWidth: 2, borderColor: "#2b3a3c",
    shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 60, shadowOffset: { width: 0, height: 40 },
  },
  button: { position: "absolute", width: 4, borderRadius: 2, backgroundColor: "#1d2729" },
  screen: { flex: 1, borderRadius: PHONE.radius, overflow: "hidden", backgroundColor: color.paper },
  island: { position: "absolute", top: 11, alignSelf: "center", width: 124, height: 36, borderRadius: 20, backgroundColor: "#000" },
  status: { position: "absolute", top: 0, left: 0, right: 0, height: PHONE.insetTop, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 28, paddingTop: 4, mixBlendMode: "difference" } as never,
  home: { position: "absolute", bottom: 8, alignSelf: "center", width: 134, height: 5, borderRadius: 3, backgroundColor: "rgba(16,29,36,0.55)" },
  caption: { position: "absolute", bottom: 18, color: "#5f8a82", letterSpacing: 0.3 },
});
