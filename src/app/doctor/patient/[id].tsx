import { useState } from "react";
import { Linking, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { FileDown, MessageCircle, Phone, Plus } from "lucide-react-native";
import { Sheet } from "@/components/sheet";
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Field, Loading, Page, Section, StackHeader, Tap, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { openPdf, pdfPath } from "@/lib/documents";
import { age, CONTEXT_LABEL, dateTime, ENCOUNTER_STATUS, VISIT_TYPE } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { Fiche } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

export default function PatientFiche() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fiche = useResource<Fiche>(`doctor/me/patients/${id}`);
  const act = useAction();
  const [create, setCreate] = useState(false);
  const f = fiche.data;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title={f?.display_name ?? "Patient"} subtitle={f ? [age(f.birth_date), f.preferred_language].filter(Boolean).join(" · ") : undefined} />
      <Page onRefresh={fiche.refresh} refreshing={fiche.refreshing} bottomInset={50}>
        {fiche.state === "loading" && <View style={{ marginTop: 16 }}><Loading rows={4} /></View>}
        {fiche.state === "error" && <ErrorBox message={fiche.error} onRetry={fiche.refresh} />}
        {f && (
          <>
            <Card i={0} style={{ marginTop: 16, alignItems: "center", paddingVertical: 22 }}>
              <Avatar name={f.display_name} size={72} />
              <Txt variant="title" style={{ marginTop: 12 }}>{f.display_name}</Txt>
              <Txt variant="small">{f.email}</Txt>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 16, alignSelf: "stretch" }}>
                {!!f.phone && <Button small kind="secondary" title="Appeler" style={{ flex: 1 }} onPress={() => void Linking.openURL(`tel:${f.phone}`)} icon={<Phone size={15} color={color.tealInk} />} />}
                <Button small kind="secondary" title="Message" style={{ flex: 1 }} onPress={() => router.push("/doctor/messages")} icon={<MessageCircle size={15} color={color.tealInk} />} />
                <Button small kind="secondary" title="Fiche PDF" style={{ flex: 1 }} busy={act.busy === "pdf"} onPress={() => act.run("pdf", () => openPdf(pdfPath.fiche(f.id), `fiche-${f.id}.pdf`))} icon={<FileDown size={15} color={color.tealInk} />} />
              </View>
              {!!act.error && <ErrorBox message={act.error} />}
            </Card>

            {(f.emergency_contact_name || f.emergency_contact_phone) && (
              <Section eyebrow="Urgence" title="Contact d’urgence">
                <Card><Txt variant="bodyStrong">{f.emergency_contact_name ?? "—"}</Txt><Txt variant="small">{f.emergency_contact_phone ?? ""}</Txt></Card>
              </Section>
            )}

            <Section eyebrow="Contexte" title="Antécédents & traitements">
              {!f.context.length && <Empty title="Aucun élément de contexte" />}
              {f.context.length > 0 && (
                <Card>
                  {f.context.map((x, i) => (
                    <View key={x.id} style={{ flexDirection: "row", gap: 10, paddingVertical: 10, borderBottomWidth: i === f.context.length - 1 ? 0 : 1, borderBottomColor: color.lineSoft }}>
                      <Badge label={CONTEXT_LABEL[x.category] ?? x.category} tone={x.category === "ALLERGY" ? "coral" : "teal"} />
                      <View style={{ flex: 1 }}><Txt variant="bodyStrong" style={{ fontSize: 14.5 }}>{x.label}</Txt>{!!x.detail && <Txt variant="small">{x.detail}</Txt>}</View>
                    </View>
                  ))}
                </Card>
              )}
            </Section>

            <Section eyebrow="Historique" title="Consultations" action="Nouvelle" onAction={() => setCreate(true)}>
              {!f.encounters.length && <Empty title="Aucune consultation" />}
              {f.encounters.map((e, i) => {
                const st = ENCOUNTER_STATUS[e.status] ?? { label: e.status, tone: "neutral" as const };
                return (
                  <Card key={e.id} i={i} style={{ marginBottom: 10 }} onPress={() => router.push(`/doctor/encounter/${e.id}`)}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Txt variant="small">{VISIT_TYPE[e.visit_type] ?? e.visit_type} · {dateTime(e.occurred_at)}</Txt>
                      <Badge label={st.label} tone={st.tone} />
                    </View>
                    <Txt variant="bodyStrong" style={{ marginTop: 8 }} numberOfLines={2}>{e.chief_complaint}</Txt>
                  </Card>
                );
              })}
            </Section>
          </>
        )}
      </Page>
      {f && <NewEncounterSheet open={create} patientId={f.id} name={f.display_name} onClose={() => setCreate(false)} />}
    </View>
  );
}

function NewEncounterSheet({ open, patientId, name, onClose }: { open: boolean; patientId: number; name: string; onClose: () => void }) {
  const [type, setType] = useState("CONSULTATION");
  const [complaint, setComplaint] = useState("");
  const act = useAction();
  const create = () => act.run("create", async () => {
    if (complaint.trim().length < 3) throw new Error("Indiquez le motif de consultation.");
    const res = await api<{ id: number }>("doctor/me/encounters", "POST", { patientId, visitType: type, chiefComplaint: complaint.trim() });
    setComplaint(""); onClose();
    router.push(`/doctor/encounter/${res.id}`);
  });
  return (
    <Sheet open={open} onClose={onClose} title="Nouvelle consultation" subtitle={name}>
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {Object.entries(VISIT_TYPE).map(([k, v]) => (
            <Tap key={k} onPress={() => setType(k)} style={{ flex: 1, paddingVertical: 12, borderRadius: radius.sm, alignItems: "center", borderWidth: 1, borderColor: type === k ? color.tealDeep : color.line, backgroundColor: type === k ? color.tealDeep : "#fff" }}>
              <Txt style={{ fontFamily: font.bodySemi, fontSize: 13.5, color: type === k ? "#fff" : color.inkSoft }}>{v}</Txt>
            </Tap>
          ))}
        </View>
        <Field label="Motif" value={complaint} onChangeText={setComplaint} placeholder="Ex. Toux et fièvre depuis 3 jours" multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
        {!!act.error && <ErrorBox message={act.error} />}
        <Button title="Créer la consultation" busy={act.busy === "create"} onPress={create} icon={<Plus size={17} color="#fff" />} />
      </View>
    </Sheet>
  );
}
