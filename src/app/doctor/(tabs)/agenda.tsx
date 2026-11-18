import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarCheck2, CalendarX2, Check, Lock, LockOpen, X } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Badge, Button, Card, Empty, ErrorBox, Loading, Page, Section, Segmented, Tap, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { APPOINTMENT_STATUS, dateLong, parseUtc, time } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { DaySlots, DoctorAppointmentRow } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

type View_ = "requests" | "upcoming" | "slots";
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function Agenda() {
  const insets = useSafeAreaInsets();
  const appts = useResource<DoctorAppointmentRow[]>("doctor/me/appointments");
  const [tab, setTab] = useState<View_>("requests");
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [day, setDay] = useState(iso(days[0]!));
  const slots = useResource<DaySlots>(tab === "slots" ? `doctor/me/availability/day?date=${day}` : null);
  const act = useAction();

  const [now] = useState(() => Date.now());
  const requests = (appts.data ?? []).filter(a => a.status === "REQUESTED" || a.status === "RESCHEDULE_PROPOSED");
  const upcoming = (appts.data ?? []).filter(a => a.status === "CONFIRMED" && (parseUtc(a.ends_at_utc)?.getTime() ?? 0) > now - 3600000)
    .sort((a, b) => a.starts_at_utc.localeCompare(b.starts_at_utc));
  const todayCount = upcoming.filter(a => parseUtc(a.starts_at_utc)?.toDateString() === new Date().toDateString()).length;

  const decide = (id: number, action: "CONFIRM" | "DECLINE" | "COMPLETE") => act.run(`${action}${id}`, async () => {
    await api(`doctor/me/appointments/${id}`, "PATCH", { action });
    await appts.reload();
  });
  const toggle = (id: number, state: string) => act.run(`slot${id}`, async () => {
    await api(`doctor/me/slots/${id}/state`, "PATCH", { state: state === "OPEN" ? "BLOCKED" : "OPEN" });
    await slots.reload();
  });

  return (
    <Page onRefresh={() => { void appts.refresh(); if (tab === "slots") void slots.refresh(); }} refreshing={appts.refreshing} header={
      <DarkHero compact>
        <View style={{ paddingTop: insets.top + 18 }}>
          <Txt variant="eyebrow" style={{ color: color.teal }}>Agenda</Txt>
          <Txt variant="hero" style={{ fontSize: 34, marginTop: 8 }}>Rendez-vous</Txt>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            <Pill value={requests.length} label="demandes" />
            <Pill value={todayCount} label="aujourd’hui" />
            <Pill value={upcoming.length} label="à venir" />
          </View>
        </View>
      </DarkHero>
    }>
      <View style={{ marginTop: 18 }}>
        <Segmented<View_> value={tab} onChange={setTab} options={[{ value: "requests", label: "Demandes" }, { value: "upcoming", label: "À venir" }, { value: "slots", label: "Créneaux" }]} />
      </View>
      {!!act.error && <ErrorBox message={act.error} />}
      {appts.state === "error" && <ErrorBox message={appts.error} onRetry={appts.refresh} />}

      {tab !== "slots" && appts.state === "loading" && <View style={{ marginTop: 14 }}><Loading rows={3} /></View>}

      {tab === "requests" && appts.state === "ready" && (
        <Section style={{ marginTop: 14 }}>
          {!requests.length && <Empty title="Aucune demande en attente" icon={<CalendarCheck2 size={22} color={color.tealDeep} />} />}
          {requests.map((a, i) => (
            <Card key={a.id} i={i} style={{ marginBottom: 10 }}>
              <ApptHead a={a} />
              {!!a.reason && <Txt variant="body" style={{ marginTop: 10, color: color.inkSoft }}>« {a.reason} »</Txt>}
              {a.status === "REQUESTED" ? (
                <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                  <Button small kind="secondary" title="Refuser" style={{ flex: 1 }} busy={act.busy === `DECLINE${a.id}`} onPress={() => decide(a.id, "DECLINE")} icon={<X size={15} color={color.tealInk} />} />
                  <Button small title="Confirmer" style={{ flex: 1 }} busy={act.busy === `CONFIRM${a.id}`} onPress={() => decide(a.id, "CONFIRM")} icon={<Check size={15} color="#fff" />} />
                </View>
              ) : <Txt variant="caption" style={{ marginTop: 10 }}>En attente de la réponse du patient.</Txt>}
            </Card>
          ))}
        </Section>
      )}

      {tab === "upcoming" && appts.state === "ready" && (
        <Section style={{ marginTop: 14 }}>
          {!upcoming.length && <Empty title="Aucun rendez-vous confirmé à venir" />}
          {upcoming.map((a, i) => {
            const past = (parseUtc(a.starts_at_utc)?.getTime() ?? 0) < now;
            return (
              <Card key={a.id} i={i} style={{ marginBottom: 10 }}>
                <ApptHead a={a} />
                {!!a.reason && <Txt variant="small" style={{ marginTop: 8 }}>{a.reason}</Txt>}
                {past && <Button small kind="secondary" title="Marquer comme terminé" style={{ marginTop: 12 }} busy={act.busy === `COMPLETE${a.id}`} onPress={() => decide(a.id, "COMPLETE")} icon={<Check size={15} color={color.tealInk} />} />}
              </Card>
            );
          })}
        </Section>
      )}

      {tab === "slots" && (
        <Section style={{ marginTop: 14 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 6 }}>
            {days.map(d => {
              const k = iso(d); const on = k === day;
              return (
                <Tap key={k} onPress={() => setDay(k)} style={[styles.day, on && styles.dayOn]}>
                  <Txt style={{ fontFamily: font.bodySemi, fontSize: 11.5, color: on ? color.teal : color.muted, textTransform: "uppercase" }}>{d.toLocaleDateString("fr-FR", { weekday: "short" })}</Txt>
                  <Txt style={{ fontFamily: font.display, fontSize: 22, color: on ? "#fff" : color.ink }}>{d.getDate()}</Txt>
                </Tap>
              );
            })}
          </ScrollView>
          <Txt variant="small" style={{ marginVertical: 12, textTransform: "capitalize" }}>{dateLong(`${day}T12:00:00Z`)}</Txt>
          {slots.state === "loading" && <Loading rows={3} />}
          {slots.state === "error" && <ErrorBox message={slots.error} onRetry={slots.refresh} />}
          {slots.state === "ready" && !slots.data?.slots.length && <Empty title="Aucun créneau ce jour" text="Les créneaux se génèrent depuis vos règles de disponibilité (site web)." icon={<CalendarX2 size={22} color={color.tealDeep} />} />}
          <View style={styles.slotGrid}>
            {slots.data?.slots.map(s => {
              const booked = !!s.booked_status;
              const open = s.state === "OPEN";
              return (
                <Tap key={s.id} disabled={booked || act.busy === `slot${s.id}`} onPress={() => toggle(s.id, s.state)} style={[styles.slot, booked ? styles.slotBooked : open ? styles.slotOpen : styles.slotBlocked]}>
                  <Txt style={{ fontFamily: font.bodyBold, fontSize: 15, color: booked ? "#fff" : open ? color.tealDeep : color.muted }}>{time(s.starts_at_utc)}</Txt>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                    {booked ? null : open ? <LockOpen size={11} color={color.tealDeep} /> : <Lock size={11} color={color.muted} />}
                    <Txt numberOfLines={1} style={{ fontFamily: font.body, fontSize: 11, color: booked ? color.onDarkMuted : color.muted }}>{booked ? (s.booked_patient ?? "Réservé") : open ? "Ouvert" : "Bloqué"}</Txt>
                  </View>
                </Tap>
              );
            })}
          </View>
          {slots.state === "ready" && !!slots.data?.slots.length && <Txt variant="caption" style={{ marginTop: 10 }}>Touchez un créneau libre pour l’ouvrir ou le bloquer.</Txt>}
        </Section>
      )}
    </Page>
  );
}

function ApptHead({ a }: { a: DoctorAppointmentRow }) {
  const st = APPOINTMENT_STATUS[a.status] ?? { label: a.status, tone: "neutral" as const };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={styles.when}>
        <Txt style={{ fontFamily: font.bodySemi, fontSize: 11, color: color.teal, textTransform: "uppercase" }}>{parseUtc(a.starts_at_utc)?.toLocaleDateString("fr-FR", { weekday: "short" })}</Txt>
        <Txt style={{ fontFamily: font.display, fontSize: 22, color: "#fff" }}>{parseUtc(a.starts_at_utc)?.getDate()}</Txt>
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong" numberOfLines={1}>{a.patient_name}</Txt>
        <Txt variant="small">{time(a.starts_at_utc)} – {time(a.ends_at_utc)}</Txt>
      </View>
      <Badge label={st.label} tone={st.tone} />
    </View>
  );
}

function Pill({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.pill}>
      <Txt style={{ fontFamily: font.display, fontSize: 20, color: "#fff" }}>{value}</Txt>
      <Txt variant="caption" style={{ color: color.onDarkMuted }}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(160,235,220,0.16)" },
  when: { width: 50, height: 54, borderRadius: 16, backgroundColor: color.deepSea, alignItems: "center", justifyContent: "center" },
  day: { width: 58, height: 70, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft },
  dayOn: { backgroundColor: color.deepSea, borderColor: color.deepSea },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: { width: "31.5%", paddingVertical: 12, paddingHorizontal: 10, borderRadius: radius.sm, borderWidth: 1 },
  slotOpen: { backgroundColor: "#effaf7", borderColor: "#bfe5da" },
  slotBlocked: { backgroundColor: "#f1f4f3", borderColor: color.line },
  slotBooked: { backgroundColor: color.tealDeep, borderColor: color.tealDeep },
});
