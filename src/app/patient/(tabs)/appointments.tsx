import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, Check, X } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Badge, Button, Card, Empty, ErrorBox, Loading, Page, Section, Segmented, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { APPOINTMENT_STATUS, dateLong, dateTime, parseUtc, time } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { PatientAppointmentRow } from "@/lib/types";
import { color, font } from "@/theme/tokens";

export default function Appointments() {
  const insets = useSafeAreaInsets();
  const appts = useResource<PatientAppointmentRow[]>("patient/me/appointments");
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const act = useAction();
  const [now] = useState(() => Date.now());
  const all = appts.data ?? [];
  const upcoming = all.filter(a => ["REQUESTED", "CONFIRMED", "RESCHEDULE_PROPOSED"].includes(a.status) && (parseUtc(a.ends_at_utc)?.getTime() ?? 0) > now)
    .sort((a, b) => a.starts_at_utc.localeCompare(b.starts_at_utc));
  const past = all.filter(a => !upcoming.includes(a)).sort((a, b) => b.starts_at_utc.localeCompare(a.starts_at_utc));
  const list = tab === "upcoming" ? upcoming : past;

  const decide = (id: number, action: "CANCEL" | "ACCEPT_PROPOSAL" | "REJECT_PROPOSAL") => act.run(`${action}${id}`, async () => {
    await api(`patient/me/appointments/${id}`, "PATCH", { action });
    await appts.reload();
  });

  return (
    <Page onRefresh={appts.refresh} refreshing={appts.refreshing} header={
      <DarkHero compact>
        <View style={{ paddingTop: insets.top + 18 }}>
          <Txt variant="eyebrow" style={{ color: color.teal }}>Rendez-vous</Txt>
          <Txt variant="hero" style={{ fontSize: 34, marginTop: 8 }}>Vos visites</Txt>
          <Button kind="light" title="Prendre rendez-vous" style={{ marginTop: 18 }} onPress={() => router.push("/patient/book")} icon={<CalendarPlus size={18} color={color.deepSea} />} />
        </View>
      </DarkHero>
    }>
      <View style={{ marginTop: 18 }}>
        <Segmented value={tab} onChange={setTab} options={[{ value: "upcoming", label: `À venir (${upcoming.length})` }, { value: "past", label: "Historique" }]} />
      </View>
      {!!act.error && <ErrorBox message={act.error} />}
      <Section style={{ marginTop: 14 }}>
        {appts.state === "loading" && <Loading rows={3} />}
        {appts.state === "error" && <ErrorBox message={appts.error} onRetry={appts.refresh} />}
        {appts.state === "ready" && !list.length && <Empty title={tab === "upcoming" ? "Aucun rendez-vous à venir" : "Aucun historique"} />}
        {list.map((a, i) => {
          const st = APPOINTMENT_STATUS[a.status] ?? { label: a.status, tone: "neutral" as const };
          const d = parseUtc(a.starts_at_utc);
          return (
            <Card key={a.id} i={i} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                <View style={styles.date}>
                  <Txt style={{ fontFamily: font.bodySemi, fontSize: 11, color: color.teal, textTransform: "uppercase" }}>{d?.toLocaleDateString("fr-FR", { month: "short" })}</Txt>
                  <Txt style={{ fontFamily: font.display, fontSize: 24, color: "#fff" }}>{d?.getDate()}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong">{a.doctor_name}</Txt>
                  <Txt variant="small" style={{ textTransform: "capitalize" }}>{dateLong(a.starts_at_utc)}</Txt>
                  <Txt variant="small">{time(a.starts_at_utc)} – {time(a.ends_at_utc)}</Txt>
                </View>
                <Badge label={st.label} tone={st.tone} />
              </View>
              {!!a.reason && <Txt variant="small" style={{ marginTop: 10 }}>Motif : {a.reason}</Txt>}
              {!!a.clinician_note && <Txt variant="small" style={{ marginTop: 6, color: color.tealDeep }}>Note du médecin : {a.clinician_note}</Txt>}
              {a.status === "RESCHEDULE_PROPOSED" && (
                <>
                  <Txt variant="bodyStrong" style={{ marginTop: 10 }}>Nouvel horaire proposé : {dateTime(a.proposed_at_utc)}</Txt>
                  <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                    <Button small kind="secondary" title="Refuser" style={{ flex: 1 }} busy={act.busy === `REJECT_PROPOSAL${a.id}`} onPress={() => decide(a.id, "REJECT_PROPOSAL")} icon={<X size={15} color={color.tealInk} />} />
                    <Button small title="Accepter" style={{ flex: 1 }} busy={act.busy === `ACCEPT_PROPOSAL${a.id}`} onPress={() => decide(a.id, "ACCEPT_PROPOSAL")} icon={<Check size={15} color="#fff" />} />
                  </View>
                </>
              )}
              {tab === "upcoming" && (a.status === "REQUESTED" || a.status === "CONFIRMED") && (
                <Button small kind="ghost" title="Annuler le rendez-vous" style={{ marginTop: 8, alignSelf: "flex-start" }} busy={act.busy === `CANCEL${a.id}`} onPress={() => decide(a.id, "CANCEL")} />
              )}
            </Card>
          );
        })}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  date: { width: 52, height: 58, borderRadius: 17, backgroundColor: color.deepSea, alignItems: "center", justifyContent: "center" },
});
