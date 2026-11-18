import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertTriangle, FileDown, FileText, Pill, RefreshCcw, Stethoscope } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Sheet } from "@/components/sheet";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, Page, Section, Segmented, Tap, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { openPdf, pdfPath } from "@/lib/documents";
import { dateShort, REFILL_STATUS, relative, VISIT_TYPE } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { CareTeamMember, PatientRecords, RefillRow } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

type Tab = "visits" | "rx" | "dx";

export default function Records() {
  const insets = useSafeAreaInsets();
  const rec = useResource<PatientRecords>("patient/me/records");
  const refills = useResource<RefillRow[]>("patient/me/refills");
  const [tab, setTab] = useState<Tab>("visits");
  const [refillFor, setRefillFor] = useState<string | null>(null);
  const act = useAction();
  const r = rec.data;

  return (
    <>
      <Page onRefresh={() => { void rec.refresh(); void refills.refresh(); }} refreshing={rec.refreshing} header={
        <DarkHero compact>
          <View style={{ paddingTop: insets.top + 18 }}>
            <Txt variant="eyebrow" style={{ color: color.teal }}>Mon dossier</Txt>
            <Txt variant="hero" style={{ fontSize: 34, marginTop: 8 }}>Documents</Txt>
            <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 4 }}>Uniquement ce que votre médecin a partagé avec vous.</Txt>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <Count n={r?.summaries.length} label="comptes rendus" />
              <Count n={r?.prescriptions.length} label="ordonnances" />
              <Count n={r?.diagnoses.length} label="diagnostics" />
            </View>
          </View>
        </DarkHero>
      }>
        <View style={{ marginTop: 18 }}>
          <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: "visits", label: "Visites" }, { value: "rx", label: "Ordonnances" }, { value: "dx", label: "Diagnostics" }]} />
        </View>
        {rec.state === "loading" && <View style={{ marginTop: 14 }}><Loading rows={3} /></View>}
        {rec.state === "error" && <ErrorBox message={rec.error} onRetry={rec.refresh} />}
        {!!act.error && <ErrorBox message={act.error} />}

        {r && tab === "visits" && (
          <Section style={{ marginTop: 14 }}>
            {!r.summaries.length && <Empty title="Aucun compte rendu partagé" icon={<FileText size={22} color={color.tealDeep} />} />}
            {r.summaries.map((s, i) => (
              <Card key={s.release_id} i={i} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Badge label={VISIT_TYPE[s.visit_type] ?? s.visit_type} tone="teal" />
                  <Txt variant="caption">{dateShort(s.visit_at)}</Txt>
                </View>
                <Txt variant="heading" style={{ marginTop: 10 }}>{s.clinician}</Txt>
                <Txt variant="body" style={{ marginTop: 6, color: color.inkSoft }}>{s.summary_text}</Txt>
                {!!s.findings_text && <Block title="Résultats" text={s.findings_text} />}
                {!!s.next_steps_text && <Block title="Prochaines étapes" text={s.next_steps_text} />}
                {!!s.warning_signs_text && (
                  <View style={{ marginTop: 12, padding: 12, borderRadius: radius.sm, backgroundColor: color.coralBg, flexDirection: "row", gap: 10 }}>
                    <AlertTriangle size={16} color={color.coralInk} />
                    <View style={{ flex: 1 }}>
                      <Txt style={{ fontFamily: font.bodyBold, fontSize: 13, color: color.coralInk }}>Consultez rapidement si :</Txt>
                      <Txt variant="small" style={{ color: color.coralInk }}>{s.warning_signs_text}</Txt>
                    </View>
                  </View>
                )}
                <Button small kind="secondary" title="Télécharger le PDF" style={{ marginTop: 12, alignSelf: "flex-start" }} busy={act.busy === `v${s.release_id}`}
                  onPress={() => act.run(`v${s.release_id}`, () => openPdf(pdfPath.patientVisit(s.release_id), `compte-rendu-${s.release_id}.pdf`))} icon={<FileDown size={15} color={color.tealInk} />} />
              </Card>
            ))}
          </Section>
        )}

        {r && tab === "rx" && (
          <Section style={{ marginTop: 14 }}>
            {!r.prescriptions.length && <Empty title="Aucune ordonnance" icon={<Pill size={22} color={color.tealDeep} />} />}
            {r.prescriptions.map((p, i) => (
              <Card key={p.id} i={i} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                  <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" }}><Pill size={18} color={color.tealDeep} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong">{p.item_name}</Txt>
                    <Txt variant="small" style={{ marginTop: 2 }}>{[p.dose_text, p.route_text, p.frequency_text, p.duration_text].filter(Boolean).join(" · ") || p.instructions || "—"}</Txt>
                    <Txt variant="caption" style={{ marginTop: 4 }}>Signée le {dateShort(p.signed_at)}</Txt>
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                  <Button small kind="secondary" title="PDF" style={{ flex: 1 }} busy={act.busy === `p${p.id}`} onPress={() => act.run(`p${p.id}`, () => openPdf(pdfPath.patientPrescription(p.id), `ordonnance-${p.id}.pdf`))} icon={<FileDown size={15} color={color.tealInk} />} />
                  <Button small kind="secondary" title="Renouveler" style={{ flex: 1 }} onPress={() => setRefillFor(p.item_name)} icon={<RefreshCcw size={15} color={color.tealInk} />} />
                </View>
              </Card>
            ))}
            {!!refills.data?.length && (
              <Section eyebrow="Suivi" title="Demandes de renouvellement">
                {refills.data.map((f, i) => {
                  const st = REFILL_STATUS[f.status] ?? { label: f.status, tone: "neutral" as const };
                  return (
                    <Card key={f.id} i={i} style={{ marginBottom: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Txt variant="bodyStrong">{f.medication_name}</Txt>
                        <Txt variant="small">{f.doctor_name ?? ""} · {relative(f.created_at)}</Txt>
                        {!!f.decision_note && <Txt variant="small" style={{ color: color.tealDeep }}>{f.decision_note}</Txt>}
                      </View>
                      <Badge label={st.label} tone={st.tone} />
                    </Card>
                  );
                })}
              </Section>
            )}
          </Section>
        )}

        {r && tab === "dx" && (
          <Section style={{ marginTop: 14 }}>
            {!r.diagnoses.length && <Empty title="Aucun diagnostic partagé" icon={<Stethoscope size={22} color={color.tealDeep} />} />}
            {r.diagnoses.map((d, i) => (
              <Card key={`${d.encounter_id}-${i}`} i={i} style={{ marginBottom: 10 }}>
                <Txt variant="bodyStrong">{d.description}</Txt>
                {!!d.code && <Txt variant="mono" style={{ marginTop: 3 }}>{d.code_system ?? ""} {d.code}</Txt>}
                <Txt variant="caption" style={{ marginTop: 6 }}>Partagé le {dateShort(d.released_at ?? d.created_at)}</Txt>
              </Card>
            ))}
          </Section>
        )}
      </Page>
      <RefillSheet medication={refillFor} onClose={() => setRefillFor(null)} onDone={() => { setRefillFor(null); void refills.reload(); }} />
    </>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Txt variant="eyebrow">{title}</Txt>
      <Txt variant="body" style={{ marginTop: 4 }}>{text}</Txt>
    </View>
  );
}

function Count({ n, label }: { n?: number; label: string }) {
  return (
    <View style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(160,235,220,0.16)" }}>
      <Txt style={{ fontFamily: font.display, fontSize: 20, color: "#fff" }}>{n ?? "–"}</Txt>
      <Txt variant="caption" style={{ color: color.onDarkMuted }} numberOfLines={1}>{label}</Txt>
    </View>
  );
}

function RefillSheet({ medication, onClose, onDone }: { medication: string | null; onClose: () => void; onDone: () => void }) {
  const team = useResource<CareTeamMember[]>(medication ? "patient/me/care-team" : null);
  const [doctor, setDoctor] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const act = useAction();
  const send = () => act.run("refill", async () => {
    const doctorId = doctor ?? team.data?.[0]?.id;
    if (!doctorId) throw new Error("Aucun médecin dans votre équipe soignante.");
    await api("patient/me/refills", "POST", { doctorId, medicationName: medication, note: note.trim() || undefined });
    setNote(""); setDoctor(null); onDone();
  });
  return (
    <Sheet open={!!medication} onClose={onClose} title="Demander un renouvellement" subtitle={medication ?? ""}>
      <View style={{ gap: 12 }}>
        <Txt variant="small" style={{ fontFamily: font.bodySemi, color: color.body }}>Médecin</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {team.state === "loading" && <Loading rows={1} />}
          {team.data?.map(m => {
            const on = (doctor ?? team.data?.[0]?.id) === m.id;
            return (
              <Tap key={m.id} onPress={() => setDoctor(m.id)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: on ? color.tealDeep : color.line, backgroundColor: on ? color.tealDeep : "#fff" }}>
                <Txt style={{ fontFamily: font.bodySemi, fontSize: 13.5, color: on ? "#fff" : color.inkSoft }}>{m.display_name}</Txt>
              </Tap>
            );
          })}
        </View>
        <Field label="Note (facultatif)" value={note} onChangeText={setNote} placeholder="Ex. Il me reste 3 jours de traitement" multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
        {!!act.error && <ErrorBox message={act.error} />}
        <Button title="Envoyer la demande" busy={act.busy === "refill"} onPress={send} icon={<RefreshCcw size={16} color="#fff" />} />
      </View>
    </Sheet>
  );
}
