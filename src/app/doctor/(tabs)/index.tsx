import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Bell, CalendarClock, Check, ClipboardList, Pill, X } from "lucide-react-native";
import { DarkHero, Wordmark } from "@/components/brand";
import { Avatar, Badge, Button, Card, Empty, ErrorBox, IconButton, Loading, Notice, Page, Section, Segmented, Txt } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { age, dateTime, ENCOUNTER_STATUS, greeting, REFILL_STATUS, relative, spo2Level, VISIT_TYPE, WORKLIST_LABEL } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { Account, EncounterRow, NotificationBox, RefillRow, Worklist } from "@/lib/types";
import { color, font } from "@/theme/tokens";

type Filter = "active" | "OPEN" | "all";

/** Same merge as the web triage queue: the list is paged, so active statuses are fetched explicitly. */
function useEncounters() {
  const [rows, setRows] = useState<EncounterRow[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async (pull = false) => {
    if (pull) setRefreshing(true);
    try {
      const lists = await Promise.all(["", "?status=OPEN", "?status=REVIEWING", "?status=DECIDED"].map(q => api<EncounterRow[]>(`doctor/me/encounters${q}`)));
      const byId = new Map<number, EncounterRow>(); lists.flat().forEach(r => byId.set(r.id, r));
      setRows([...byId.values()].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id));
      setError("");
    } catch (e) { setError(errorMessage(e)); } finally { setRefreshing(false); }
  }, []);
  // Subscribes to the remote list: state is only set when the requests settle.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return { rows, error, refreshing, load };
}

export default function Triage() {
  const insets = useSafeAreaInsets();
  const me = useResource<Account>("account/me");
  const work = useResource<Worklist>("doctor/me/worklist");
  const box = useResource<NotificationBox>("doctor/me/notifications", { pollMs: 30000 });
  const refills = useResource<RefillRow[]>("doctor/me/refills");
  const enc = useEncounters();
  const [filter, setFilter] = useState<Filter>("active");
  const act = useAction();

  const list = useMemo(() => (enc.rows ?? []).filter(r => filter === "all" ? true : filter === "OPEN" ? r.status === "OPEN" : r.status === "OPEN" || r.status === "REVIEWING"), [enc.rows, filter]);
  const counts = useMemo(() => {
    const c = { OPEN: 0, REVIEWING: 0, DECIDED: 0 };
    (enc.rows ?? []).forEach(r => { if (r.status in c) c[r.status as keyof typeof c]++; });
    return c;
  }, [enc.rows]);
  const pendingRefills = (refills.data ?? []).filter(r => r.status === "REQUESTED");
  const firstName = (me.data?.display_name ?? "").replace(/^Dr\.?\s*/i, "").split(" ")[0];

  const refreshAll = () => { void enc.load(true); void work.refresh(); void box.refresh(); void refills.refresh(); void me.reload(); };
  const decide = (id: number, action: "APPROVE" | "DENY") => act.run(`r${id}${action}`, async () => { await api(`doctor/me/refills/${id}`, "PATCH", { action }); await refills.reload(); await work.reload(); });

  return (
    <Page onRefresh={refreshAll} refreshing={enc.refreshing} header={
      <DarkHero>
        <View style={{ paddingTop: insets.top + 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Wordmark size={18} />
          <IconButton dark label="Notifications" badge={box.data?.unreadCount} onPress={() => router.push("/doctor/notifications")} icon={<Bell size={19} color={color.onDark} />} />
        </View>
        <Animated.View entering={FadeInDown.duration(600)} style={{ marginTop: 28 }}>
          <Txt variant="eyebrow" style={{ color: color.teal }}>{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</Txt>
          <Txt variant="hero" style={{ marginTop: 10 }}>{greeting()}{firstName ? "," : ""}</Txt>
          {!!firstName && <Txt variant="hero" style={{ color: color.teal }}>Dr {firstName}.</Txt>}
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(150).duration(600)} style={styles.kpis}>
          <Kpi value={counts.OPEN} label="À revoir" />
          <View style={styles.kpiSep} />
          <Kpi value={counts.REVIEWING} label="En revue" />
          <View style={styles.kpiSep} />
          <Kpi value={work.data?.total ?? 0} label="Actions" />
        </Animated.View>
      </DarkHero>
    }>
      {/* Worklist */}
      <Section eyebrow="À faire" title="Votre liste de travail" style={{ marginTop: 22 }}>
        {work.state === "loading" && <Loading rows={2} />}
        {work.state === "error" && <ErrorBox message={work.error} onRetry={work.refresh} />}
        {work.state === "ready" && !work.data?.items.length && <Empty title="Rien en attente" text="Toutes les actions sont traitées." icon={<ClipboardList size={22} color={color.tealDeep} />} />}
        {work.data?.items.slice(0, 5).map((w, i) => (
          <Card key={`${w.kind}-${w.ref}`} i={i} style={styles.work} onPress={() => {
            if (w.kind === "MESSAGE_UNREAD") router.push(`/doctor/thread/${w.ref}`);
            else if (w.kind === "APPOINTMENT_REQUESTED") router.push("/doctor/agenda");
            else if (w.encounter_id) router.push(`/doctor/encounter/${w.encounter_id}`);
          }}>
            <View style={styles.workIcon}>{w.kind === "APPOINTMENT_REQUESTED" ? <CalendarClock size={17} color={color.amberInk} /> : w.kind === "PRESCRIPTION_UNSIGNED" || w.kind === "REFILL_REQUESTED" ? <Pill size={17} color={color.amberInk} /> : <ClipboardList size={17} color={color.amberInk} />}</View>
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong" numberOfLines={1}>{WORKLIST_LABEL[w.kind] ?? w.label}</Txt>
              <Txt variant="small" numberOfLines={1}>{w.patient_name}{w.since ? ` · ${relative(w.since)}` : ""}</Txt>
            </View>
          </Card>
        ))}
      </Section>

      {/* Refill requests, decided inline */}
      {pendingRefills.length > 0 && (
        <Section eyebrow="Renouvellements" title="Demandes d’ordonnance">
          {pendingRefills.map((r, i) => (
            <Card key={r.id} i={i} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Avatar name={r.patient_name} size={38} />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong">{r.medication_name}</Txt>
                  <Txt variant="small">{r.patient_name} · {relative(r.created_at)}</Txt>
                </View>
                <Badge {...REFILL_STATUS[r.status]!} />
              </View>
              {!!r.note && <Txt variant="small" style={{ marginTop: 10 }}>« {r.note} »</Txt>}
              <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                <Button small kind="secondary" title="Refuser" style={{ flex: 1 }} busy={act.busy === `r${r.id}DENY`} onPress={() => decide(r.id, "DENY")} icon={<X size={15} color={color.tealInk} />} />
                <Button small title="Approuver" style={{ flex: 1 }} busy={act.busy === `r${r.id}APPROVE`} onPress={() => decide(r.id, "APPROVE")} icon={<Check size={15} color="#fff" />} />
              </View>
            </Card>
          ))}
          {!!act.error && <ErrorBox message={act.error} />}
        </Section>
      )}

      {/* Encounter queue */}
      <Section eyebrow="File de triage" title="Consultations">
        <Segmented<Filter> value={filter} onChange={setFilter} options={[{ value: "active", label: "Actives" }, { value: "OPEN", label: "À revoir" }, { value: "all", label: "Toutes" }]} />
        <View style={{ height: 12 }} />
        {enc.rows === null && !enc.error && <Loading rows={4} />}
        {!!enc.error && <ErrorBox message={enc.error} onRetry={() => enc.load(true)} />}
        {enc.rows && !list.length && <Empty title="Aucune consultation" text="Rien dans ce filtre." />}
        {list.map((r, i) => {
          const st = ENCOUNTER_STATUS[r.status] ?? { label: r.status, tone: "neutral" as const };
          const lvl = spo2Level(r.latest_spo2);
          return (
            <Card key={r.id} i={i} onPress={() => router.push(`/doctor/encounter/${r.id}`)} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Avatar name={r.patient_name} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>{r.patient_name}<Txt variant="small">{r.birth_date ? `  ·  ${age(r.birth_date)}` : ""}</Txt></Txt>
                  <Txt variant="small" numberOfLines={1}>{VISIT_TYPE[r.visit_type] ?? r.visit_type} · {dateTime(r.occurred_at)}</Txt>
                </View>
                {r.latest_spo2 != null && (
                  <View style={{ alignItems: "flex-end" }}>
                    <Txt style={{ fontFamily: font.display, fontSize: 22, color: color.ink }}>{r.latest_spo2}<Txt variant="caption">%</Txt></Txt>
                    <Txt variant="caption">SpO₂</Txt>
                  </View>
                )}
              </View>
              <Txt variant="body" numberOfLines={2} style={{ marginTop: 10, color: color.inkSoft }}>{r.chief_complaint}</Txt>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <Badge label={st.label} tone={st.tone} />
                {lvl && <Badge label={`Priorité ${lvl.label.toLowerCase()} (règle SpO₂)`} tone={lvl.tone} />}
              </View>
            </Card>
          );
        })}
      </Section>
      <View style={{ marginTop: 18 }}><Notice text="La priorité affichée suit une règle simple et documentée sur la SpO₂ (≤ 90 % élevée, ≤ 94 % modérée). Ce n’est pas un score d’IA." /></View>
    </Page>
  );
}

function Kpi({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <Txt style={{ fontFamily: font.display, fontSize: 30, color: "#fff", letterSpacing: -1 }}>{value}</Txt>
      <Txt variant="caption" style={{ color: color.onDarkMuted }}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: "row", alignItems: "center", marginTop: 24, paddingVertical: 14, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(160,235,220,0.16)" },
  kpiSep: { width: 1, height: 30, backgroundColor: "rgba(160,235,220,0.18)" },
  work: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10, paddingVertical: 13 },
  workIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: color.amberBg, alignItems: "center", justifyContent: "center" },
});
