import { useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { MapPin, Search, Star } from "lucide-react-native";
import { Avatar, Badge, Card, Empty, ErrorBox, Field, Loading, Page, StackHeader, Txt } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { DirectoryDoctor } from "@/lib/types";
import { color } from "@/theme/tokens";

/** Doctor directory (GET /doctors/me/directory), the first step of booking. */
export default function Directory() {
  const dir = useResource<DirectoryDoctor[]>("doctors/me/directory");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (dir.data ?? []).filter(d => !s || [d.name, d.specialty, d.city, d.clinic_name].filter(Boolean).join(" ").toLowerCase().includes(s));
  }, [dir.data, q]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title="Prendre rendez-vous" subtitle="Choisissez un médecin" />
      <Page onRefresh={dir.refresh} refreshing={dir.refreshing} bottomInset={40}>
        <View style={{ marginTop: 16 }}>
          <Field value={q} onChangeText={setQ} placeholder="Nom, spécialité, ville…" autoCapitalize="none" />
          <View style={{ position: "absolute", right: 14, top: 15 }}><Search size={18} color={color.faint} /></View>
        </View>
        <View style={{ height: 14 }} />
        {dir.state === "loading" && <Loading rows={4} />}
        {dir.state === "error" && <ErrorBox message={dir.error} onRetry={dir.refresh} />}
        {dir.state === "ready" && !list.length && <Empty title="Aucun médecin trouvé" />}
        {list.map((d, i) => (
          <Card key={d.id} i={i} style={{ marginBottom: 10 }} onPress={() => router.push(`/patient/book/${d.id}`)}>
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <Avatar name={d.name} size={52} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">{d.name}</Txt>
                <Txt variant="small">{d.specialty}</Txt>
                {(d.city || d.location_label) && (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <MapPin size={12} color={color.faint} /><Txt variant="caption">{d.location_label ?? d.city}</Txt>
                  </View>
                )}
              </View>
              {d.rating_average != null && (
                <View style={{ alignItems: "flex-end" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><Star size={13} color={color.amber} fill={color.amber} /><Txt variant="bodyStrong" style={{ fontSize: 14 }}>{d.rating_average.toFixed(1)}</Txt></View>
                  <Txt variant="caption">{d.rating_total ?? 0} avis</Txt>
                </View>
              )}
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              {d.accepting_requests ? <Badge label={d.next_available ? `Dès ${dateTime(d.next_available)}` : "Accepte des demandes"} tone="green" /> : <Badge label="Ne prend pas de demandes" tone="neutral" />}
              {!!d.open_week && <Badge label={`${d.open_week} créneaux cette semaine`} tone="teal" />}
            </View>
          </Card>
        ))}
      </Page>
    </View>
  );
}
