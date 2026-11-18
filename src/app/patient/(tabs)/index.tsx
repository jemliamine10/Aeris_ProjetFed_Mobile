import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Bell, CalendarPlus, CalendarHeart, MessageCirclePlus, Pill, Stethoscope } from "lucide-react-native";
import { DarkHero, Wordmark } from "@/components/brand";
import { Avatar, Card, Empty, ErrorBox, Glass, IconButton, Loading, Notice, Page, Section, Tap, Txt } from "@/components/ui";
import { APPOINTMENT_STATUS, dateLong, greeting, parseUtc, relative, time, TIMELINE_LABEL } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { Account, CareTeamMember, NotificationBox, PatientAppointmentRow, TimelineItem } from "@/lib/types";
import { color, font } from "@/theme/tokens";

export default function PatientHome() {
  const insets = useSafeAreaInsets();
  const me = useResource<Account>("account/me");
  const box = useResource<NotificationBox>("patient/me/notifications", { pollMs: 30000 });
  const appts = useResource<PatientAppointmentRow[]>("patient/me/appointments");
  const timeline = useResource<TimelineItem[]>("patient/me/timeline");
  const team = useResource<CareTeamMember[]>("patient/me/care-team");

  const [now] = useState(() => Date.now());
  const firstName = (me.data?.display_name ?? "").split(" ")[0];
  const next = (appts.data ?? [])
    .filter(a => (a.status === "CONFIRMED" || a.status === "REQUESTED" || a.status === "RESCHEDULE_PROPOSED") && (parseUtc(a.starts_at_utc)?.getTime() ?? 0) > now)
    .sort((a, b) => a.starts_at_utc.localeCompare(b.starts_at_utc))[0];
  const refresh = () => { void me.reload(); void box.refresh(); void appts.refresh(); void timeline.refresh(); void team.refresh(); };

  return (
    <Page onRefresh={refresh} refreshing={timeline.refreshing} header={
      <DarkHero>
        <View style={{ paddingTop: insets.top + 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Wordmark size={18} />
          <IconButton dark label="Notifications" badge={box.data?.unreadCount} onPress={() => router.push("/patient/notifications")} icon={<Bell size={19} color={color.onDark} />} />
        </View>
        <Animated.View entering={FadeInDown.duration(600)} style={{ marginTop: 28 }}>
          <Txt variant="eyebrow" style={{ color: color.teal }}>Votre espace santé</Txt>
          <Txt variant="hero" style={{ marginTop: 10 }}>{greeting()}{firstName ? "," : "."}</Txt>
          {!!firstName && <Txt variant="hero" style={{ color: color.teal }}>{firstName}.</Txt>}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(600)}>
          <Glass style={{ marginTop: 22 }}>
            <Txt variant="eyebrow" style={{ color: color.teal }}>Prochain rendez-vous</Txt>
            {next ? (
              <Tap onPress={() => router.push("/patient/appointments")} scaleTo={0.99}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 12 }}>
                  <View style={styles.date}>
                    <Txt style={{ fontFamily: font.bodySemi, fontSize: 11, color: color.deepSea, textTransform: "uppercase" }}>{parseUtc(next.starts_at_utc)?.toLocaleDateString("fr-FR", { month: "short" })}</Txt>
                    <Txt style={{ fontFamily: font.display, fontSize: 26, color: color.deepSea }}>{parseUtc(next.starts_at_utc)?.getDate()}</Txt>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: font.bodyBold, fontSize: 16, color: "#fff" }}>{next.doctor_name}</Txt>
                    <Txt variant="small" style={{ color: color.onDarkMuted, textTransform: "capitalize" }}>{dateLong(next.starts_at_utc)} · {time(next.starts_at_utc)}</Txt>
                    <Txt variant="caption" style={{ color: color.teal, marginTop: 4 }}>{APPOINTMENT_STATUS[next.status]?.label}</Txt>
                  </View>
                </View>
              </Tap>
            ) : (
              <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 10 }}>Aucun rendez-vous prévu.</Txt>
            )}
          </Glass>
        </Animated.View>
      </DarkHero>
    }>
      {/* Quick actions */}
      <View style={styles.actions}>
        <Quick i={0} icon={<CalendarPlus size={22} color={color.tealDeep} />} label="Prendre RDV" onPress={() => router.push("/patient/book")} />
        <Quick i={1} icon={<MessageCirclePlus size={22} color={color.tealDeep} />} label="Écrire" onPress={() => router.push("/patient/messages")} />
        <Quick i={2} icon={<Pill size={22} color={color.tealDeep} />} label="Ordonnances" onPress={() => router.push("/patient/records")} />
      </View>

      <Section eyebrow="Équipe soignante" title="Vos médecins">
        {team.state === "loading" && <Loading rows={1} />}
        {team.state === "error" && <ErrorBox message={team.error} onRetry={team.refresh} />}
        {team.state === "ready" && !team.data?.length && <Empty title="Pas encore d’équipe soignante" text="Prenez un premier rendez-vous pour commencer." icon={<Stethoscope size={22} color={color.tealDeep} />} />}
        <View style={{ gap: 10 }}>
          {team.data?.map((m, i) => (
            <Card key={m.id} i={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }} onPress={() => router.push(`/patient/book/${m.id}`)}>
              <Avatar name={m.display_name} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">{m.display_name}</Txt>
                <Txt variant="small">{[m.specialty, m.location_label].filter(Boolean).join(" · ") || "Médecin"}</Txt>
              </View>
              <CalendarHeart size={18} color={color.tealDeep} />
            </Card>
          ))}
        </View>
      </Section>

      <Section eyebrow="Fil de santé" title="Activité récente">
        {timeline.state === "loading" && <Loading rows={3} />}
        {timeline.state === "error" && <ErrorBox message={timeline.error} onRetry={timeline.refresh} />}
        {timeline.state === "ready" && !timeline.data?.length && <Empty title="Rien pour l’instant" text="Vos comptes rendus, ordonnances et rendez-vous apparaîtront ici." />}
        {!!timeline.data?.length && (
          <Card>
            {timeline.data.slice(0, 8).map((t, i, arr) => (
              <Tap key={`${t.kind}-${t.ref}`} scaleTo={0.99} onPress={() => router.push(t.kind === "APPOINTMENT" ? "/patient/appointments" : t.kind === "CONVERSATION" ? `/patient/thread/${t.ref}` : "/patient/records")}>
                <View style={styles.tl}>
                  <View style={{ width: 14, alignItems: "center" }}><View style={styles.tlDot} />{i < arr.length - 1 && <View style={styles.tlLine} />}</View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <Txt variant="caption" style={{ color: color.tealDeep, fontFamily: font.bodySemi }}>{TIMELINE_LABEL[t.kind] ?? t.kind}</Txt>
                    <Txt variant="bodyStrong" style={{ fontSize: 14.5, marginTop: 1 }} numberOfLines={1}>{t.label}</Txt>
                    {!!t.detail && <Txt variant="small" numberOfLines={2}>{t.detail}</Txt>}
                    <Txt variant="caption" style={{ marginTop: 3 }}>{relative(t.at)}</Txt>
                  </View>
                </View>
              </Tap>
            ))}
          </Card>
        )}
      </Section>
      <View style={{ marginTop: 18 }}><Notice text="Seuls les éléments partagés par votre médecin apparaissent ici. En cas d’urgence, appelez le 15 (SAMU) ou le 112." /></View>
    </Page>
  );
}

function Quick({ icon, label, onPress, i }: { icon: React.ReactNode; label: string; onPress: () => void; i: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(220 + i * 70).duration(500)} style={{ flex: 1 }}>
      <Tap onPress={onPress} style={styles.quick}>
        <View style={styles.quickIcon}>{icon}</View>
        <Txt style={{ fontFamily: font.bodySemi, fontSize: 13, color: color.inkSoft, marginTop: 8 }}>{label}</Txt>
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  date: { width: 58, height: 62, borderRadius: 18, backgroundColor: color.teal, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 10, marginTop: -22 },
  quick: { backgroundColor: "#fff", borderRadius: 22, paddingVertical: 16, alignItems: "center", borderWidth: 1, borderColor: color.lineSoft, shadowColor: "#0b2b28", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  quickIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" },
  tl: { flexDirection: "row", gap: 12 },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.teal, marginTop: 5, borderWidth: 2, borderColor: "#d8f3ee" },
  tlLine: { flex: 1, width: 1.5, backgroundColor: color.line, marginTop: 2 },
});
