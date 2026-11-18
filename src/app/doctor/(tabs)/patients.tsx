import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Search, UsersRound } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Avatar, Empty, ErrorBox, Field, Loading, Page, Row, Txt } from "@/components/ui";
import { age } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { RosterRow } from "@/lib/types";
import { color } from "@/theme/tokens";

export default function Patients() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const roster = useResource<RosterRow[]>(`doctor/me/patients${debounced ? `?q=${encodeURIComponent(debounced)}` : ""}`);

  return (
    <Page onRefresh={roster.refresh} refreshing={roster.refreshing} header={
      <DarkHero compact>
        <View style={{ paddingTop: insets.top + 18 }}>
          <Txt variant="eyebrow" style={{ color: color.teal }}>Dossiers</Txt>
          <Txt variant="hero" style={{ fontSize: 34, marginTop: 8 }}>Patients</Txt>
          <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 4 }}>{roster.data ? `${roster.data.length} patient${roster.data.length > 1 ? "s" : ""} suivi${roster.data.length > 1 ? "s" : ""}` : " "}</Txt>
          <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}><Field dark value={q} onChangeText={setQ} placeholder="Rechercher un patient" autoCapitalize="none" /></View>
            <View style={{ position: "absolute", right: 14 }}><Search size={18} color={color.onDarkMuted} /></View>
          </View>
        </View>
      </DarkHero>
    }>
      <View style={{ height: 18 }} />
      {roster.state === "loading" && <Loading rows={5} />}
      {roster.state === "error" && <ErrorBox message={roster.error} onRetry={roster.refresh} />}
      {roster.state === "ready" && !roster.data?.length && <Empty title={debounced ? "Aucun résultat" : "Aucun patient suivi"} icon={<UsersRound size={22} color={color.tealDeep} />} />}
      {roster.data?.map((p, i) => (
        <Row key={p.id} i={i} title={p.display_name} subtitle={[age(p.birth_date), p.phone].filter(Boolean).join(" · ") || "—"}
          left={<Avatar name={p.display_name} />} onPress={() => router.push(`/doctor/patient/${p.id}`)} />
      ))}
    </Page>
  );
}
