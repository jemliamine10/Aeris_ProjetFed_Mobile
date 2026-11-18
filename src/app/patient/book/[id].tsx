import { useMemo, useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { CalendarCheck2, CheckCircle2, Star } from "lucide-react-native";
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Field, Loading, Page, Section, StackHeader, Tap, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { dateLong, parseUtc, time } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { DoctorDetails } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

export default function Book() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = useResource<DoctorDetails>(`doctors/${id}/details`);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const act = useAction();
  const d = doc.data;

  const byDay = useMemo(() => {
    const m = new Map<string, DoctorDetails["slots"]>();
    for (const s of d?.slots ?? []) {
      const k = parseUtc(s.starts_at_utc)?.toDateString() ?? "";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(s);
    }
    return [...m.entries()];
  }, [d]);
  const activeDay = day ?? byDay[0]?.[0] ?? null;
  const daySlots = byDay.find(([k]) => k === activeDay)?.[1] ?? [];
  const chosen = d?.slots.find(s => s.id === slot);

  const book = () => act.run("book", async () => {
    if (!slot) throw new Error("Choisissez un créneau.");
    if (reason.trim().length < 3) throw new Error("Indiquez brièvement le motif.");
    await api("patient/me/appointments", "POST", { slotId: slot, reason: reason.trim() });
    if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDone(true);
  });

  if (done && chosen && d) {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, alignItems: "center", justifyContent: "center", padding: 28 }}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.success}><CheckCircle2 size={44} color={color.tealDeep} /></Animated.View>
        <Animated.View entering={FadeIn.delay(200)} style={{ alignItems: "center" }}>
          <Txt variant="title" style={{ marginTop: 22, textAlign: "center" }}>Demande envoyée</Txt>
          <Txt variant="body" style={{ textAlign: "center", marginTop: 8 }}>{d.name} confirmera votre rendez-vous du {dateLong(chosen.starts_at_utc)} à {time(chosen.starts_at_utc)}. Vous serez notifié.</Txt>
          <Button title="Voir mes rendez-vous" style={{ marginTop: 26, alignSelf: "stretch" }} onPress={() => router.replace("/patient/appointments")} icon={<CalendarCheck2 size={17} color="#fff" />} />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title={d?.name ?? "Médecin"} subtitle={d?.specialty} />
      <Page onRefresh={doc.refresh} refreshing={doc.refreshing} bottomInset={50}>
        {doc.state === "loading" && <View style={{ marginTop: 16 }}><Loading rows={4} /></View>}
        {doc.state === "error" && <ErrorBox message={doc.error} onRetry={doc.refresh} />}
        {d && (
          <>
            <Card i={0} style={{ marginTop: 16 }}>
              <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                <Avatar name={d.name} size={64} />
                <View style={{ flex: 1 }}>
                  <Txt variant="heading">{d.name}</Txt>
                  <Txt variant="small">{d.specialty}{d.clinic_name ? ` · ${d.clinic_name}` : ""}</Txt>
                  {d.rating_average != null && <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}><Star size={13} color={color.amber} fill={color.amber} /><Txt variant="small">{d.rating_average.toFixed(1)} · {d.rating_total ?? 0} avis</Txt></View>}
                </View>
              </View>
              {!!d.public_bio && <Txt variant="body" style={{ marginTop: 12 }}>{d.public_bio}</Txt>}
              {!!d.languages && <Badge label={`Langues : ${d.languages}`} tone="teal" style={{ marginTop: 12 }} />}
            </Card>

            <Section eyebrow="Disponibilités" title="Choisir un créneau">
              {!d.accepting_requests && <ErrorBox message="Ce médecin ne prend pas de nouvelles demandes pour le moment." />}
              {!byDay.length && <Empty title="Aucun créneau ouvert" text="Revenez plus tard ou écrivez au cabinet." />}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {byDay.map(([k, slots]) => {
                  const dt = new Date(k); const on = k === activeDay;
                  return (
                    <Tap key={k} onPress={() => { setDay(k); setSlot(null); }} style={[styles.day, on && styles.dayOn]}>
                      <Txt style={{ fontFamily: font.bodySemi, fontSize: 11, color: on ? color.teal : color.muted, textTransform: "uppercase" }}>{dt.toLocaleDateString("fr-FR", { weekday: "short" })}</Txt>
                      <Txt style={{ fontFamily: font.display, fontSize: 22, color: on ? "#fff" : color.ink }}>{dt.getDate()}</Txt>
                      <Txt style={{ fontFamily: font.body, fontSize: 10.5, color: on ? color.onDarkMuted : color.faint }}>{slots.length} libres</Txt>
                    </Tap>
                  );
                })}
              </ScrollView>
              <View style={styles.slots}>
                {daySlots.map(s => (
                  <Tap key={s.id} onPress={() => setSlot(s.id)} style={[styles.slot, slot === s.id && styles.slotOn]}>
                    <Txt style={{ fontFamily: font.bodyBold, fontSize: 15, color: slot === s.id ? "#fff" : color.tealDeep }}>{time(s.starts_at_utc)}</Txt>
                  </Tap>
                ))}
              </View>
            </Section>

            {!!slot && d.accepting_requests && (
              <Animated.View entering={FadeIn.duration(300)}>
                <Section eyebrow="Votre demande" title="Motif de la visite">
                  <Field value={reason} onChangeText={setReason} placeholder="Ex. Toux persistante depuis une semaine" multiline style={{ minHeight: 90, textAlignVertical: "top" }} />
                  {!!act.error && <ErrorBox message={act.error} />}
                  <Button title={`Demander le ${chosen ? `${dateLong(chosen.starts_at_utc)} à ${time(chosen.starts_at_utc)}` : "rendez-vous"}`} style={{ marginTop: 12 }} busy={act.busy === "book"} onPress={book} icon={<CalendarCheck2 size={17} color="#fff" />} />
                </Section>
              </Animated.View>
            )}

            {!!d.reviews?.length && (
              <Section eyebrow="Avis" title="Ce qu’en disent les patients">
                {d.reviews.slice(0, 3).map((r, i) => (
                  <Card key={i} i={i} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", gap: 2 }}>{Array.from({ length: 5 }, (_, k) => <Star key={k} size={13} color={color.amber} fill={k < r.stars ? color.amber : "transparent"} />)}</View>
                    <Txt variant="body" style={{ marginTop: 6 }}>{r.comment}</Txt>
                    <Txt variant="caption" style={{ marginTop: 4 }}>{r.author_label}</Txt>
                  </Card>
                ))}
              </Section>
            )}
          </>
        )}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: 64, paddingVertical: 10, borderRadius: 18, alignItems: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft },
  dayOn: { backgroundColor: color.deepSea, borderColor: color.deepSea },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  slot: { width: "23%", paddingVertical: 12, borderRadius: radius.sm, alignItems: "center", backgroundColor: "#effaf7", borderWidth: 1, borderColor: "#bfe5da" },
  slotOn: { backgroundColor: color.tealDeep, borderColor: color.tealDeep },
  success: { width: 96, height: 96, borderRadius: 32, backgroundColor: "#dff4ee", alignItems: "center", justifyContent: "center" },
});
