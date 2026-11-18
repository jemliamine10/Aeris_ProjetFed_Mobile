import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { ArrowRight, ChevronLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react-native";
import { BrandMark, Halo, Particles, Wordmark } from "@/components/brand";
import { Button, Field, Glass, IconButton, Txt } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";
import { color, font } from "@/theme/tokens";

export default function Login() {
  const { status, user, signIn } = useSession();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (status === "signedIn" && user) return <Redirect href={user.role === "DOCTOR" ? "/doctor" : "/patient"} />;

  const submit = async () => {
    if (!email.trim() || !password) { setError("Saisissez votre e-mail et votre mot de passe."); return; }
    setBusy(true); setError("");
    try {
      await signIn(email, password);
      if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError(errorMessage(e));
      if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.night }}>
      <LinearGradient colors={["#020809", "#0b2a2b", "#123c3d"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      <Halo size={560} style={{ right: -240, top: -120 }} />
      <Halo size={380} style={{ left: -200, bottom: 40 }} delay={2000} />
      <Particles count={26} height={800} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 22, paddingBottom: insets.bottom + 28, paddingHorizontal: 24, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(600)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconButton dark label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} icon={<ChevronLeft size={20} color={color.onDark} />} />
            <Wordmark size={19} />
            <View style={{ width: 42 }} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120).duration(700)} style={{ marginTop: 40 }}>
            <View style={styles.eyebrowRow}><View style={styles.eyebrowLine} /><Txt variant="eyebrow" style={{ color: color.teal }}>Accès sécurisé</Txt></View>
            <Txt variant="hero" style={{ marginTop: 18 }}>Bon retour</Txt>
            <Txt variant="hero" style={{ color: color.teal }}>vers la clarté.</Txt>
            <Txt variant="body" style={{ color: color.onDarkMuted, marginTop: 14, maxWidth: 320 }}>
              Votre espace clinique et votre parcours de soins, protégés par un compte personnel.
            </Txt>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(260).duration(700)} style={{ marginTop: 34 }}>
            <Glass style={{ padding: 20, borderRadius: 26 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <View style={styles.lockIcon}><LockKeyhole size={18} color={color.teal} /></View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: font.bodyBold, fontSize: 18, color: "#fff" }}>Connexion à AERIS</Txt>
                  <Txt variant="caption" style={{ color: color.onDarkMuted }}>Médecins et patients</Txt>
                </View>
              </View>
              <View style={{ gap: 14 }}>
                <Field dark label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="vous@exemple.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" />
                <View>
                  <Field dark label="Mot de passe" value={password} onChangeText={setPassword} placeholder="Votre mot de passe" secureTextEntry={!show} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
                  <Pressable onPress={() => setShow(s => !s)} style={styles.eye} accessibilityLabel={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                    {show ? <EyeOff size={18} color={color.onDarkMuted} /> : <Eye size={18} color={color.onDarkMuted} />}
                  </Pressable>
                </View>
                {!!error && <Animated.View entering={FadeInDown.duration(250)} style={styles.error}><Txt variant="small" style={{ color: "#ffd2c4" }}>{error}</Txt></Animated.View>}
                <Button title="Se connecter" kind="light" busy={busy} onPress={submit} icon={busy ? undefined : <ArrowRight size={18} color={color.deepSea} />} style={{ marginTop: 4 }} />
              </View>
            </Glass>
          </Animated.View>

          <View style={{ flex: 1 }} />
          <Animated.View entering={FadeInUp.delay(500).duration(700)} style={styles.footer}>
            <ShieldCheck size={15} color={color.teal} />
            <Txt variant="caption" style={{ color: color.onDarkMuted, flex: 1 }}>
              Prototype de recherche · dossiers de démonstration synthétiques. Pas un dispositif médical.
            </Txt>
          </Animated.View>
          <View style={{ alignItems: "center", marginTop: 18, opacity: 0.35 }}><BrandMark size={22} spin /></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  eyebrowLine: { width: 26, height: 1, backgroundColor: color.teal },
  lockIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(112,211,197,0.12)", borderWidth: 1, borderColor: "rgba(112,211,197,0.25)" },
  eye: { position: "absolute", right: 14, bottom: 15 },
  error: { backgroundColor: "rgba(240,120,90,0.14)", borderWidth: 1, borderColor: "rgba(240,120,90,0.35)", borderRadius: 12, padding: 12 },
  footer: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 30, padding: 14, borderRadius: 16, backgroundColor: "rgba(112,211,197,0.06)", borderWidth: 1, borderColor: "rgba(112,211,197,0.14)" },
});
