import { useEffect, useRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing, FadeIn, FadeInDown, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming, type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, RadialGradient, Stop } from "react-native-svg";
import {
  ArrowRight, CalendarHeart, ChevronDown, FileHeart, Fingerprint, HeartPulse, MessagesSquare, NotebookPen, Pill, ShieldCheck, Stethoscope, UserRoundCheck,
} from "lucide-react-native";
import { Halo, Particles, Wordmark } from "@/components/brand";
import { Button, Tap, Txt } from "@/components/ui";
import { PHONE } from "@/components/phone-frame";
import { useSession } from "@/lib/session";
import { color, font } from "@/theme/tokens";

/** Pre-login landing, adapted from the web landing page (same copy, palette and motion language). */
export default function Welcome() {
  const { status, user } = useSession();
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const height = Math.min(winH, PHONE.h);
  const scrollY = useSharedValue(0);
  const scroller = useRef<Animated.ScrollView>(null);
  const onScroll = useAnimatedScrollHandler(e => { scrollY.value = e.contentOffset.y; });

  const heroText = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, height * 0.45], [1, 0], "clamp"),
    transform: [{ translateY: interpolate(scrollY.value, [0, height], [0, -90], "clamp") }],
  }));
  const heroOrb = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scrollY.value, [0, height], [0, 140], "clamp") }, { scale: interpolate(scrollY.value, [0, height], [1, 1.25], "clamp") }],
    opacity: interpolate(scrollY.value, [0, height * 0.8], [1, 0.2], "clamp"),
  }));

  if (status === "signedIn" && user) return <Redirect href={user.role === "DOCTOR" ? "/doctor" : "/patient"} />;

  return (
    <View style={{ flex: 1, backgroundColor: color.night }}>
      <Animated.ScrollView ref={scroller} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
        {/* ---------------------------------------------------------------- hero */}
        <View style={{ height, overflow: "hidden" }}>
          <LinearGradient colors={["#020809", "#071d1f", "#0d2a2e", "#123c3d"]} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
          <Halo size={620} style={{ right: -300, top: -60 }} />
          <Particles count={30} height={height} />
          <Animated.View style={[{ position: "absolute", right: -70, top: height * 0.14 }, heroOrb]}><BreathingOrb size={330} /></Animated.View>

          <Animated.View style={[{ flex: 1, paddingTop: insets.top + 14, paddingHorizontal: 24, paddingBottom: insets.bottom + 18 }, heroText]}>
            <Animated.View entering={FadeIn.duration(700)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Wordmark size={19} />
              <Tap onPress={() => router.push("/login")} style={styles.topCta}><Txt style={{ fontFamily: font.bodySemi, fontSize: 13, color: color.onDark }}>Connexion</Txt></Tap>
            </Animated.View>

            <View style={{ flex: 1 }} />
            <Animated.View entering={FadeInDown.delay(150).duration(800)}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={styles.liveDot} />
                <Txt variant="eyebrow" style={{ color: color.teal }}>L’avenir de la clarté respiratoire</Txt>
              </View>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(260).duration(900)}>
              <Txt style={styles.h1}>Une vision</Txt>
              <Txt style={styles.h1}>plus claire de</Txt>
              <Txt style={[styles.h1, { color: color.mint }]}>chaque respiration.</Txt>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(420).duration(900)}>
              <Txt variant="body" style={{ color: color.onDarkMuted, marginTop: 16, fontSize: 16, lineHeight: 24 }}>
                Votre consultation, vos rendez-vous et votre équipe soignante réunis dans une application. Plus de contexte pour les cliniciens, plus de compréhension pour les patients.
              </Txt>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(560).duration(900)} style={{ flexDirection: "row", gap: 10, marginTop: 26 }}>
              <Button kind="light" title="Entrer" style={{ flex: 1 }} onPress={() => router.push("/login")} icon={<ArrowRight size={18} color={color.deepSea} />} />
              <Button kind="ghost" onDark title="Découvrir" style={[{ flex: 1 }, styles.ghostBorder]} onPress={() => scroller.current?.scrollTo({ y: height - 20, animated: true })} />
            </Animated.View>
            <Animated.View entering={FadeIn.delay(1100).duration(900)} style={{ alignItems: "center", marginTop: 22, gap: 4 }}>
              <Txt variant="eyebrow" style={{ color: "#5f8a82", fontSize: 10 }}>Faire défiler</Txt>
              <Bounce><ChevronDown size={16} color="#5f8a82" /></Bounce>
            </Animated.View>
          </Animated.View>
        </View>

        {/* ------------------------------------------------------- the platform */}
        <View style={styles.light}>
          <Reveal scrollY={scrollY} viewport={height}>
            <Txt variant="eyebrow">La plateforme</Txt>
            <Txt style={styles.h2}>Une consultation.</Txt>
            <Txt style={[styles.h2, { color: color.tealDeep }]}>Toutes les dimensions.</Txt>
            <Txt variant="body" style={{ marginTop: 12 }}>Constantes, notes, décisions et documents dans un espace relié aux preuves, pour que l’histoire soit plus facile à suivre et plus difficile à manquer.</Txt>
          </Reveal>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={262} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: 22, paddingVertical: 22 }} style={{ marginHorizontal: -22 }}>
            {SIGNALS.map((s, i) => <SignalCard key={s.title} {...s} i={i} />)}
          </ScrollView>
          <Reveal scrollY={scrollY} viewport={height} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {["Contexte relié", "Décisions humaines d’abord", "Traçabilité complète"].map(t => (
              <View key={t} style={styles.tag}><View style={styles.tagDot} /><Txt style={{ fontFamily: font.bodySemi, fontSize: 12.5, color: color.inkSoft }}>{t}</Txt></View>
            ))}
          </Reveal>
        </View>

        {/* ------------------------------------------------- two perspectives */}
        <View style={[styles.light, { backgroundColor: "#eef5f2", paddingTop: 34 }]}>
          <Reveal scrollY={scrollY} viewport={height}>
            <Txt variant="eyebrow">Pensé pour les personnes</Txt>
            <Txt style={styles.h2}>Deux regards.</Txt>
            <Txt style={[styles.h2, { color: color.tealDeep }]}>Un même standard de soin.</Txt>
          </Reveal>
          <Reveal scrollY={scrollY} viewport={height} style={{ marginTop: 20 }}>
            <PersonaCard dark index="01 / Cliniciens" title="La clarté," accent="sous pression." icon={<Stethoscope size={20} color={color.teal} />}
              text="Une file de triage ciblée. Les preuves à un geste. Les décisions signées depuis votre poche."
              items={["File de triage et liste de travail", "Consultation complète et ordonnances", "Agenda, demandes et créneaux", "Messagerie sécurisée"]}>
              <MiniQueue />
            </PersonaCard>
          </Reveal>
          <Reveal scrollY={scrollY} viewport={height} style={{ marginTop: 14 }}>
            <PersonaCard index="02 / Patients" title="Comprendre," accent="en toute sérénité." icon={<HeartPulse size={20} color={color.tealDeep} />}
              text="Ce que l’équipe soignante a partagé, la suite du parcours, et les bonnes questions à poser. Sans jargon."
              items={["Comptes rendus en langage clair", "Rendez-vous en quelques gestes", "Ordonnances en PDF", "Échanges avec votre médecin"]} />
          </Reveal>
        </View>

        {/* ---------------------------------------------------------- trust */}
        <View style={{ backgroundColor: color.deepSea, paddingHorizontal: 22, paddingVertical: 40, overflow: "hidden" }}>
          <Halo size={420} style={{ left: -180, top: -120 }} />
          <Reveal scrollY={scrollY} viewport={height}>
            <Txt variant="eyebrow" style={{ color: color.teal }}>Bâti sur la confiance</Txt>
            <Txt style={[styles.h2, { color: "#fff" }]}>Soigneusement conçu.</Txt>
            <Txt style={[styles.h2, { color: color.mint }]}>Délibérément responsable.</Txt>
          </Reveal>
          <View style={{ gap: 12, marginTop: 22 }}>
            {TRUST.map(t => (
              <Reveal key={t.title} scrollY={scrollY} viewport={height}>
                <View style={styles.trust}>
                  <View style={styles.trustIcon}>{t.icon}</View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: font.bodyBold, fontSize: 16, color: "#fff" }}>{t.title}</Txt>
                    <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 3 }}>{t.text}</Txt>
                  </View>
                </View>
              </Reveal>
            ))}
          </View>
        </View>

        {/* ---------------------------------------------------------- final CTA */}
        <View style={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: insets.bottom + 34, overflow: "hidden" }}>
          <LinearGradient colors={["#0d2a2e", "#071d1f", "#020809"]} style={StyleSheet.absoluteFill} />
          <Halo size={520} style={{ right: -220, top: -80 }} delay={1200} />
          <Reveal scrollY={scrollY} viewport={height} style={{ alignItems: "center" }}>
            <BreathingOrb size={150} />
            <Txt variant="eyebrow" style={{ color: color.teal, marginTop: 18 }}>Une nouvelle perspective</Txt>
            <Txt style={[styles.h2, { color: "#fff", textAlign: "center", marginTop: 10 }]}>Toute l’histoire</Txt>
            <Txt style={[styles.h2, { color: color.mint, textAlign: "center" }]}>derrière chaque respiration.</Txt>
            <Button kind="light" title="Se connecter" style={{ alignSelf: "stretch", marginTop: 26 }} onPress={() => router.push("/login")} icon={<ArrowRight size={18} color={color.deepSea} />} />
            <View style={styles.notice}>
              <ShieldCheck size={15} color={color.teal} />
              <Txt variant="caption" style={{ color: color.onDarkMuted, flex: 1 }}>AERIS est un prototype de recherche utilisant des dossiers synthétiques. Il n’est pas validé cliniquement, ce n’est pas un dispositif médical.</Txt>
            </View>
            <Txt variant="caption" style={{ color: "#4d7a72", marginTop: 18 }}>Pensé pour la clarté. Construit pour l’exigence.</Txt>
          </Reveal>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const SIGNALS = [
  { icon: <HeartPulse size={22} color={color.tealDeep} />, title: "Constantes", text: "SpO₂, fréquence cardiaque, température : l’évolution, pas un instantané.", n: "01" },
  { icon: <NotebookPen size={22} color={color.tealDeep} />, title: "Notes cliniques", text: "La note originale toujours visible, horodatée et attribuée.", n: "02" },
  { icon: <Pill size={22} color={color.tealDeep} />, title: "Ordonnances", text: "Rédigées, signées puis partagées au patient, avec leur PDF.", n: "03" },
  { icon: <CalendarHeart size={22} color={color.tealDeep} />, title: "Rendez-vous", text: "Demandes, confirmations et créneaux synchronisés avec le cabinet.", n: "04" },
];
const TRUST = [
  { icon: <UserRoundCheck size={19} color={color.teal} />, title: "Le clinicien décide", text: "L’application présente les éléments ; un clinicien qualifié revoit et décide." },
  { icon: <FileHeart size={19} color={color.teal} />, title: "Les preuves à portée", text: "Chaque élément renvoie à sa source, son auteur et son horodatage." },
  { icon: <Fingerprint size={19} color={color.teal} />, title: "Accès réfléchi", text: "Face ID ou empreinte, jetons chiffrés dans le trousseau de l’appareil." },
  { icon: <MessagesSquare size={19} color={color.teal} />, title: "Transparent par conception", text: "Rien n’est partagé au patient sans la validation de son médecin." },
];

/* ------------------------------------------------------------- pieces */

/** Section reveal driven by the scroll position (fade + rise when it enters the viewport). */
function Reveal({ scrollY, viewport, children, style }: { scrollY: SharedValue<number>; viewport: number; children: ReactNode; style?: object }) {
  const y = useSharedValue(0);
  const a = useAnimatedStyle(() => {
    const p = interpolate(scrollY.value + viewport - y.value, [0, 140], [0, 1], "clamp");
    return { opacity: p, transform: [{ translateY: (1 - p) * 34 }] };
  });
  return <Animated.View onLayout={e => { y.set(e.nativeEvent.layout.y + viewport); }} style={[style, a]}>{children}</Animated.View>;
}

function SignalCard({ icon, title, text, n, i }: { icon: ReactNode; title: string; text: string; n: string; i: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(200 + i * 90).duration(600)} style={styles.signal}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={styles.signalIcon}>{icon}</View>
        <Txt variant="mono" style={{ color: "#9ab3ad" }}>{n} / 04</Txt>
      </View>
      <Txt style={{ fontFamily: font.display, fontSize: 24, color: color.ink, marginTop: 22, letterSpacing: -0.6 }}>{title}</Txt>
      <Txt variant="small" style={{ marginTop: 8, lineHeight: 19 }}>{text}</Txt>
    </Animated.View>
  );
}

function PersonaCard({ dark, index, title, accent, text, items, icon, children }: { dark?: boolean; index: string; title: string; accent: string; text: string; items: string[]; icon: ReactNode; children?: ReactNode }) {
  const fg = dark ? "#fff" : color.ink;
  return (
    <View style={[styles.persona, dark ? { backgroundColor: color.deepSea } : { backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft }]}>
      {dark && <Halo size={380} style={{ right: -170, top: -150 }} />}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt variant="eyebrow" style={{ color: dark ? color.teal : "#497e74" }}>{index}</Txt>
        <View style={[styles.personaIcon, dark && { backgroundColor: "rgba(112,211,197,0.12)" }]}>{icon}</View>
      </View>
      <Txt style={{ fontFamily: font.display, fontSize: 30, color: fg, letterSpacing: -1, marginTop: 14 }}>{title}</Txt>
      <Txt style={{ fontFamily: font.display, fontSize: 30, color: dark ? color.mint : color.tealDeep, letterSpacing: -1 }}>{accent}</Txt>
      <Txt variant="body" style={{ color: dark ? color.onDarkMuted : color.body, marginTop: 10 }}>{text}</Txt>
      {children}
      <View style={{ gap: 9, marginTop: 16 }}>
        {items.map(it => (
          <View key={it} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: dark ? "rgba(112,211,197,0.16)" : color.mist, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dark ? color.teal : color.tealDeep }} />
            </View>
            <Txt style={{ fontFamily: font.bodyMedium, fontSize: 14, color: dark ? color.onDark : color.inkSoft }}>{it}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Animated mini triage queue, the same "Room 03 · Review needed" motif as the web landing. */
function MiniQueue() {
  const rows = [["Salle 03", "À revoir", "#e7a46d"], ["Salle 08", "Audio en attente", "#d8b372"], ["Salle 12", "En revue", "#88baa0"]] as const;
  return (
    <View style={{ marginTop: 16, gap: 8 }}>
      {rows.map(([room, st, c], i) => <QueueRow key={room} room={room} st={st} c={c} i={i} />)}
    </View>
  );
}
function QueueRow({ room, st, c, i }: { room: string; st: string; c: string; i: number }) {
  const o = useSharedValue(0.55);
  useEffect(() => { o.value = withDelay(i * 500, withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0.55, { duration: 900 })), -1)); }, [o, i]);
  const dot = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: 0.8 + o.value * 0.4 }] }));
  return (
    <View style={styles.queueRow}>
      <Txt style={{ fontFamily: font.bodySemi, fontSize: 13.5, color: "#fff" }}>{room}</Txt>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }, dot]} />
        <Txt style={{ fontFamily: font.body, fontSize: 12.5, color: color.onDarkMuted }}>{st}</Txt>
      </View>
    </View>
  );
}

/** The brand mark as a glowing, breathing orb with counter-rotating orbits. */
function BreathingOrb({ size }: { size: number }) {
  const breathe = useSharedValue(0);
  const spin = useSharedValue(0);
  useEffect(() => {
    breathe.value = withRepeat(withSequence(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 3600, easing: Easing.inOut(Easing.sin) })), -1);
    spin.value = withRepeat(withTiming(360, { duration: 30000, easing: Easing.linear }), -1, false);
  }, [breathe, spin]);
  const core = useAnimatedStyle(() => ({ transform: [{ scale: 0.92 + breathe.value * 0.1 }] }));
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const ring2 = useAnimatedStyle(() => ({ transform: [{ rotate: `${-spin.value * 1.6}deg` }], opacity: 0.4 + breathe.value * 0.4 }));
  const c = size / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, ring2]}>
        <Svg width={size} height={size}><Circle cx={c} cy={c} r={c - 3} stroke={color.teal} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="2 9" fill="none" /></Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, ring]}>
        <Svg width={size} height={size}>
          <Defs><SvgGradient id="arc" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#8ff0e0" stopOpacity={0.9} /><Stop offset="1" stopColor="#8ff0e0" stopOpacity={0} /></SvgGradient></Defs>
          <Circle cx={c} cy={c} r={c * 0.82} stroke="url(#arc)" strokeWidth={1.4} fill="none" strokeDasharray={`${c * 2.2} ${c * 3}`} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, core]}>
        <Svg width={size} height={size} viewBox="-50 -50 100 100">
          <Defs><RadialGradient id="core" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#8ff0e0" stopOpacity={0.35} /><Stop offset="1" stopColor="#0d2a2e" stopOpacity={0} /></RadialGradient></Defs>
          <Circle cx={0} cy={0} r={40} fill="url(#core)" />
          <G rotation={-30}>
            {[0, 60, 120].map(a => <Ellipse key={a} cx={0} cy={0} rx={27} ry={15.5} fill="none" stroke="#dffaf4" strokeWidth={1} opacity={0.9} rotation={a} />)}
          </G>
          <Circle cx={0} cy={0} r={2.4} fill="#8ff0e0" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Bounce({ children }: { children: ReactNode }) {
  const y = useSharedValue(0);
  useEffect(() => { y.value = withRepeat(withSequence(withTiming(5, { duration: 700 }), withTiming(0, { duration: 700 })), -1); }, [y]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  topCta: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: "rgba(143,240,224,0.3)", backgroundColor: "rgba(255,255,255,0.05)" },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.teal, shadowColor: color.teal, shadowOpacity: 0.9, shadowRadius: 6 },
  h1: { fontFamily: font.display, fontSize: 42, lineHeight: 46, letterSpacing: -2, color: "#fff" },
  h2: { fontFamily: font.display, fontSize: 32, lineHeight: 37, letterSpacing: -1.2, color: color.ink, marginTop: 6 },
  ghostBorder: { borderWidth: 1, borderColor: "rgba(143,240,224,0.35)", borderRadius: 16 },
  light: { backgroundColor: color.paper, paddingHorizontal: 22, paddingTop: 40, paddingBottom: 26 },
  signal: { width: 250, minHeight: 210, padding: 18, borderRadius: 24, backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft, shadowColor: "#1b5349", shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  signalIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" },
  tag: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft },
  tagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.teal },
  persona: { borderRadius: 28, padding: 20, overflow: "hidden" },
  personaIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" },
  queueRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(160,235,220,0.14)" },
  trust: { flexDirection: "row", gap: 14, alignItems: "flex-start", padding: 16, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(160,235,220,0.14)" },
  trustIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "rgba(112,211,197,0.12)", alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 22, padding: 14, borderRadius: 16, backgroundColor: "rgba(112,211,197,0.06)", borderWidth: 1, borderColor: "rgba(112,211,197,0.14)" },
});
