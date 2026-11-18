import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { Fingerprint } from "lucide-react-native";
import { BrandMark, Halo, Particles } from "@/components/brand";
import { Button, Txt } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color } from "@/theme/tokens";

/** Biometric unlock: the refresh token is only used after Face ID / fingerprint succeeds. */
export default function Lock() {
  const { status, user, unlock, signOut } = useSession();
  const [failed, setFailed] = useState(false);
  useEffect(() => { void unlock().then(ok => setFailed(!ok)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (status === "signedIn" && user) return <Redirect href={user.role === "DOCTOR" ? "/doctor" : "/patient"} />;
  if (status === "signedOut") return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28 }}>
      <LinearGradient colors={["#020809", "#0b2a2b", "#123c3d"]} style={StyleSheet.absoluteFill} />
      <Halo size={520} />
      <Particles count={20} height={800} />
      <Animated.View entering={FadeIn.duration(500)} style={{ alignItems: "center", gap: 16, width: "100%" }}>
        <BrandMark size={58} spin />
        <Txt variant="hero" style={{ fontSize: 32, textAlign: "center", marginTop: 8 }}>Session verrouillée</Txt>
        <Txt variant="body" style={{ color: color.onDarkMuted, textAlign: "center" }}>Déverrouillez avec Face ID ou votre empreinte pour reprendre.</Txt>
        <Button title="Déverrouiller" kind="light" icon={<Fingerprint size={18} color={color.deepSea} />} style={{ alignSelf: "stretch", marginTop: 20 }}
          onPress={() => { void unlock().then(ok => setFailed(!ok)); }} />
        {failed && <Txt variant="small" style={{ color: "#ffd2c4" }}>Déverrouillage annulé ou refusé.</Txt>}
        <Button title="Se déconnecter" kind="ghost" onDark onPress={() => void signOut()} style={{ alignSelf: "stretch" }} />
      </Animated.View>
    </View>
  );
}
