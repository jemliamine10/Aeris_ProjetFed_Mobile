import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { BrandMark, Halo } from "@/components/brand";
import { Txt } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color, gradient } from "@/theme/tokens";

/** Entry: routes to the right space once the session is known; otherwise shows the brand splash. */
export default function Index() {
  const { status, user } = useSession();
  if (status === "signedOut") return <Redirect href="/welcome" />;
  if (status === "locked") return <Redirect href="/lock" />;
  if (status === "signedIn" && user) return <Redirect href={user.role === "DOCTOR" ? "/doctor" : "/patient"} />;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.night }}>
      <LinearGradient colors={[...gradient.night]} style={StyleSheet.absoluteFill} />
      <Halo size={520} />
      <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: "center", gap: 18 }}>
        <BrandMark size={64} spin />
        <Txt variant="display" style={{ color: color.onDark, letterSpacing: 6, fontSize: 30 }}>AERIS<Txt variant="display" style={{ color: color.mint, fontSize: 30 }}>.</Txt></Txt>
      </Animated.View>
    </View>
  );
}
