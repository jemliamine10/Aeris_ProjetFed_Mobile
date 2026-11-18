import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Camera, CheckCircle2, FileDown, FileText, ImageIcon, NotebookPen, Pill, Plus, Send, Share2, Stethoscope, Trash2 } from "lucide-react-native";
import { Sheet } from "@/components/sheet";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, Page, Section, StackHeader, Tap, Txt } from "@/components/ui";
import { api, appendFile } from "@/lib/api";
import { openPdf, pdfPath } from "@/lib/documents";
import { age, CONTEXT_LABEL, dateShort, dateTime, ENCOUNTER_STATUS, NEXT_STATUS, PRESCRIPTION_STATUS, relative, VISIT_TYPE, VITAL } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { EncounterChart, VitalRow } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

type SheetKind = null | "note" | "diagnosis" | "prescription" | "release" | "vital";

export default function Encounter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chart = useResource<EncounterChart>(`doctor/me/encounters/${id}`);
  const act = useAction();
  const [sheet, setSheet] = useState<SheetKind>(null);
  const c = chart.data;
  const st = c ? ENCOUNTER_STATUS[c.status] ?? { label: c.status, tone: "neutral" as const } : null;

  const after = async () => { await chart.reload(); };
  const setStatus = (to: string) => c && act.run(`st-${to}`, async () => { await api(`doctor/me/encounters/${id}`, "PATCH", { status: to, version: c.version }); await after(); });
  const sign = (pid: number) => act.run(`sign${pid}`, async () => { await api(`doctor/me/prescriptions/${pid}/sign`, "POST"); await after(); });
  const releaseRx = (pid: number) => act.run(`rel${pid}`, async () => { await api(`doctor/me/prescriptions/${pid}/release`, "POST"); await after(); });
  const voidRx = (pid: number) => act.run(`void${pid}`, async () => { await api(`doctor/me/prescriptions/${pid}`, "DELETE"); await after(); });
  const releaseDx = (did: number) => act.run(`dx${did}`, async () => { await api(`doctor/me/diagnoses/${did}/release`, "POST"); await after(); });

  const attach = (source: "camera" | "library") => act.run("attach", async () => {
    const perm = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted && Platform.OS !== "web") throw new Error("Autorisez l’accès dans les réglages pour joindre une photo.");
    const res = source === "camera"
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    const type = asset.mimeType === "image/png" ? "image/png" : "image/jpeg";
    const form = new FormData();
    await appendFile(form, "file", { uri: asset.uri, name: asset.fileName ?? `photo-${Date.now()}.${type === "image/png" ? "png" : "jpg"}`, type });
    form.append("note", "Ajouté depuis l’application mobile");
    await api(`doctor/me/encounters/${id}/imaging`, "POST", form);
    await after();
  });

  const latest = latestVitals(c?.vitals ?? []);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title={c?.patient_name ?? "Consultation"} subtitle={c ? `${VISIT_TYPE[c.visit_type] ?? c.visit_type} · ${dateTime(c.occurred_at)}` : undefined} />
      <Page onRefresh={chart.refresh} refreshing={chart.refreshing} bottomInset={60}>
        {chart.state === "loading" && <View style={{ marginTop: 16 }}><Loading rows={5} /></View>}
        {chart.state === "error" && <ErrorBox message={chart.error} onRetry={chart.refresh} />}
        {c && st && (
          <>
            {/* Summary card */}
            <Card i={0} style={{ marginTop: 16, backgroundColor: color.deepSea, borderColor: "transparent" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Badge label={st.label} tone={st.tone} />
                {!!c.birth_date && <Txt variant="small" style={{ color: color.onDarkMuted }}>{age(c.birth_date)}</Txt>}
                {!!c.follow_up_at && <Txt variant="small" style={{ color: color.onDarkMuted }}>· Suivi le {dateShort(c.follow_up_at)}</Txt>}
              </View>
              <Txt variant="eyebrow" style={{ color: color.teal, marginTop: 14 }}>Motif</Txt>
              <Txt style={{ fontFamily: font.display, fontSize: 21, lineHeight: 27, color: "#fff", marginTop: 6 }}>{c.chief_complaint}</Txt>
              {!!c.plan_text && <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 10 }}>Plan : {c.plan_text}</Txt>}
              <View style={{ flexDirection: "row", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
                {(NEXT_STATUS[c.status] ?? []).map((n, i) => (
                  <Button key={n.to} small kind={i === 0 ? "light" : "ghost"} onDark title={n.label} busy={act.busy === `st-${n.to}`} onPress={() => setStatus(n.to)} />
                ))}
              </View>
            </Card>
            {!!act.error && <ErrorBox message={act.error} />}

            {/* Vitals */}
            <Section eyebrow="Constantes" title="Dernières mesures" action="Ajouter" onAction={() => setSheet("vital")}>
              {latest.length === 0 ? <Empty title="Aucune constante enregistrée" /> : (
                <View style={styles.grid}>
                  {latest.map(v => {
                    const meta = VITAL[v.type] ?? { label: v.type, unit: v.unit };
                    const warn = v.type === "SPO2" && v.numeric_value <= 94;
                    return (
                      <View key={v.type} style={[styles.vital, warn && { borderColor: "#f0c9a0", backgroundColor: "#fffaf3" }]}>
                        <Txt variant="caption">{meta.label}</Txt>
                        <Txt style={{ fontFamily: font.display, fontSize: 26, color: warn ? color.amberInk : color.ink, marginTop: 4 }}>{v.numeric_value}<Txt variant="small"> {meta.unit}</Txt></Txt>
                        <Txt variant="caption" style={{ marginTop: 2 }}>{relative(v.observed_at)}</Txt>
                      </View>
                    );
                  })}
                </View>
              )}
            </Section>

            {/* Patient context */}
            {c.patientContext.length > 0 && (
              <Section eyebrow="Contexte patient" title="Antécédents & traitements">
                <Card>
                  {c.patientContext.map((x, i) => (
                    <View key={x.id} style={[styles.line, i === c.patientContext.length - 1 && { borderBottomWidth: 0 }]}>
                      <Badge label={CONTEXT_LABEL[x.category] ?? x.category} tone={x.category === "ALLERGY" ? "coral" : "teal"} />
                      <View style={{ flex: 1 }}>
                        <Txt variant="bodyStrong" style={{ fontSize: 14.5 }}>{x.label}</Txt>
                        {!!x.detail && <Txt variant="small">{x.detail}</Txt>}
                      </View>
                    </View>
                  ))}
                </Card>
              </Section>
            )}

            {/* Notes */}
            <Section eyebrow="Notes cliniques" title={`Notes (${c.notes.length})`} action="Nouvelle note" onAction={() => setSheet("note")}>
              {c.notes.length === 0 && <Empty title="Aucune note" icon={<NotebookPen size={22} color={color.tealDeep} />} />}
              {c.notes.slice(0, 6).map((n, i) => (
                <Card key={n.id} i={i} style={{ marginBottom: 10 }}>
                  <Txt variant="body" style={{ color: color.inkSoft }}>{n.body}</Txt>
                  <Txt variant="caption" style={{ marginTop: 8 }}>{n.author} · {relative(n.created_at)}</Txt>
                </Card>
              ))}
            </Section>

            {/* Diagnoses */}
            <Section eyebrow="Décisions" title="Diagnostics" action="Ajouter" onAction={() => setSheet("diagnosis")}>
              {c.diagnoses.length === 0 && <Empty title="Aucun diagnostic" icon={<Stethoscope size={22} color={color.tealDeep} />} />}
              {c.diagnoses.map((d, i) => (
                <Card key={d.id} i={i} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyStrong">{d.description}</Txt>
                      {!!d.code && <Txt variant="mono" style={{ marginTop: 3 }}>{d.code_system ?? "Code"} {d.code}</Txt>}
                    </View>
                    <Badge label={d.status === "CONFIRMED" ? "Confirmé" : "Provisoire"} tone={d.status === "CONFIRMED" ? "green" : "amber"} />
                  </View>
                  {d.released_at ? <Txt variant="caption" style={{ marginTop: 10 }}>Partagé avec le patient · {relative(d.released_at)}</Txt> : (
                    <Button small kind="secondary" title="Partager avec le patient" style={{ marginTop: 12 }} busy={act.busy === `dx${d.id}`} onPress={() => releaseDx(d.id)} icon={<Share2 size={15} color={color.tealInk} />} />
                  )}
                </Card>
              ))}
            </Section>

            {/* Prescriptions */}
            <Section eyebrow="Traitements" title="Ordonnances" action="Prescrire" onAction={() => setSheet("prescription")}>
              {c.prescriptions.length === 0 && <Empty title="Aucune ordonnance" icon={<Pill size={22} color={color.tealDeep} />} />}
              {c.prescriptions.map((p, i) => {
                const ps = PRESCRIPTION_STATUS[p.status] ?? { label: p.status, tone: "neutral" as const };
                const detail = [p.dose_text, p.route_text, p.frequency_text, p.duration_text].filter(Boolean).join(" · ") || p.instructions;
                return (
                  <Card key={p.id} i={i} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
                      <View style={styles.rxIcon}><Pill size={17} color={color.tealDeep} /></View>
                      <View style={{ flex: 1 }}>
                        <Txt variant="bodyStrong">{p.item_name}</Txt>
                        {!!detail && <Txt variant="small" style={{ marginTop: 2 }}>{detail}</Txt>}
                      </View>
                      <Badge label={ps.label} tone={ps.tone} />
                    </View>
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                      {p.status === "DRAFT" && <Button small title="Signer" busy={act.busy === `sign${p.id}`} onPress={() => sign(p.id)} icon={<CheckCircle2 size={15} color="#fff" />} />}
                      {p.status === "SIGNED" && !p.released_at && <Button small kind="secondary" title="Envoyer au patient" busy={act.busy === `rel${p.id}`} onPress={() => releaseRx(p.id)} icon={<Send size={15} color={color.tealInk} />} />}
                      {p.status === "SIGNED" && <Button small kind="secondary" title="PDF" busy={act.busy === `pdf${p.id}`} onPress={() => act.run(`pdf${p.id}`, () => openPdf(pdfPath.doctorPrescription(p.id), `ordonnance-${p.id}.pdf`))} icon={<FileDown size={15} color={color.tealInk} />} />}
                      {p.status === "DRAFT" && <Button small kind="ghost" title="Annuler" busy={act.busy === `void${p.id}`} onPress={() => voidRx(p.id)} icon={<Trash2 size={15} color={color.tealInk} />} />}
                    </View>
                    {!!p.released_at && <Txt variant="caption" style={{ marginTop: 8 }}>Envoyée au patient · {relative(p.released_at)}</Txt>}
                  </Card>
                );
              })}
            </Section>

            {/* Attachments (stored only — no analysis is shown on mobile) */}
            <Section eyebrow="Pièces jointes" title="Photos & documents">
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button kind="secondary" title="Photo" style={{ flex: 1 }} busy={act.busy === "attach"} onPress={() => attach("camera")} icon={<Camera size={17} color={color.tealInk} />} />
                <Button kind="secondary" title="Galerie" style={{ flex: 1 }} onPress={() => attach("library")} icon={<ImageIcon size={17} color={color.tealInk} />} />
              </View>
              <View style={{ marginTop: 12 }}>
                {[...c.imaging, ...c.audio].length === 0 && <Txt variant="small">Aucune pièce jointe.</Txt>}
                {[...c.imaging, ...c.audio].map(m => (
                  <View key={`${m.content_type}-${m.id}`} style={styles.file}>
                    <FileText size={16} color={color.tealDeep} />
                    <Txt variant="small" numberOfLines={1} style={{ flex: 1, color: color.inkSoft }}>{m.original_name ?? `Fichier #${m.id}`}</Txt>
                    <Txt variant="caption">{Math.max(1, Math.round(m.file_size_bytes / 1024))} Ko</Txt>
                  </View>
                ))}
              </View>
            </Section>

            {/* Release to patient */}
            <Section eyebrow="Patient" title="Compte rendu de visite">
              {c.release ? (
                <Card>
                  <Badge label={`Partagé ${relative(c.release.released_at)}`} tone="green" />
                  <Txt variant="body" style={{ marginTop: 10, color: color.inkSoft }}>{c.release.summary_text}</Txt>
                  {!!c.release.next_steps_text && <Txt variant="small" style={{ marginTop: 8 }}>Prochaines étapes : {c.release.next_steps_text}</Txt>}
                </Card>
              ) : (
                <Card>
                  <Txt variant="body">Rédigez le compte rendu en langage clair. Le patient le verra dans son dossier.</Txt>
                  <Button title="Rédiger et partager" style={{ marginTop: 12 }} onPress={() => setSheet("release")} icon={<Send size={16} color="#fff" />} />
                </Card>
              )}
              <Button kind="secondary" title="Compte rendu PDF" style={{ marginTop: 10 }} busy={act.busy === "vpdf"} onPress={() => act.run("vpdf", () => openPdf(pdfPath.doctorVisit(c.id), `consultation-${c.id}.pdf`))} icon={<FileDown size={16} color={color.tealInk} />} />
            </Section>

            {/* Timeline */}
            {c.events.length > 0 && (
              <Section eyebrow="Historique" title="Activité récente">
                <Card>
                  {c.events.slice(0, 8).map((e, i) => (
                    <View key={e.id} style={styles.event}>
                      <View style={styles.eventRail}><View style={styles.eventDot} />{i < Math.min(c.events.length, 8) - 1 && <View style={styles.eventLine} />}</View>
                      <View style={{ flex: 1, paddingBottom: 12 }}>
                        <Txt variant="bodyStrong" style={{ fontSize: 14 }}>{e.label ?? e.event_type}</Txt>
                        <Txt variant="caption">{[e.actor_name, relative(e.happened_at)].filter(Boolean).join(" · ")}</Txt>
                      </View>
                    </View>
                  ))}
                </Card>
              </Section>
            )}
          </>
        )}
      </Page>
      {c && <ActionSheets kind={sheet} chart={c} onClose={() => setSheet(null)} onDone={async () => { setSheet(null); await after(); }} />}
    </View>
  );
}

function latestVitals(rows: VitalRow[]): VitalRow[] {
  const by = new Map<string, VitalRow>();
  for (const v of rows) { const cur = by.get(v.type); if (!cur || cur.observed_at < v.observed_at) by.set(v.type, v); }
  const order = ["SPO2", "HEART_RATE", "RESP_RATE", "TEMPERATURE", "BP_SYSTOLIC", "BP_DIASTOLIC", "WEIGHT"];
  return [...by.values()].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
}

function ActionSheets({ kind, chart, onClose, onDone }: { kind: SheetKind; chart: EncounterChart; onClose: () => void; onDone: () => Promise<void> }) {
  const [a, setA] = useState(""); const [b, setB] = useState(""); const [cc, setC] = useState(""); const [d, setD] = useState("");
  const [vtype, setVtype] = useState("SPO2");
  const act = useAction();
  const reset = () => { setA(""); setB(""); setC(""); setD(""); act.setError(""); };
  const close = () => { reset(); onClose(); };
  const done = async () => { reset(); await onDone(); };
  const id = chart.id;

  const submit = () => act.run("go", async () => {
    if (kind === "note") { if (a.trim().length < 2) throw new Error("La note est vide."); await api(`doctor/me/encounters/${id}/notes`, "POST", { body: a.trim() }); }
    if (kind === "diagnosis") { if (a.trim().length < 2) throw new Error("Décrivez le diagnostic."); await api("doctor/me/diagnoses", "POST", { encounterId: id, description: a.trim(), codeSystem: b.trim() ? "ICD-10" : null, code: b.trim() || null, status: "WORKING" }); }
    if (kind === "prescription") { if (a.trim().length < 2) throw new Error("Indiquez le médicament."); await api("doctor/me/prescriptions", "POST", { encounterId: id, itemName: a.trim(), instructions: b.trim() }); }
    if (kind === "release") { if (a.trim().length < 10) throw new Error("Le résumé doit être plus détaillé."); await api(`doctor/me/encounters/${id}/release`, "POST", { summary: a.trim(), findings: b.trim() || undefined, nextSteps: cc.trim() || undefined, warningSigns: d.trim() || undefined }); }
    if (kind === "vital") {
      const value = Number(a.replace(",", "."));
      if (!Number.isFinite(value)) throw new Error("Saisissez une valeur numérique.");
      await api(`doctor/me/encounters/${id}/vitals`, "POST", { type: vtype, value, observedAt: new Date().toISOString(), source: "MOBILE" });
    }
    await done();
  });

  const titles: Record<Exclude<SheetKind, null>, string> = { note: "Nouvelle note", diagnosis: "Nouveau diagnostic", prescription: "Nouvelle ordonnance", release: "Compte rendu au patient", vital: "Ajouter une constante" };
  return (
    <Sheet open={kind !== null} onClose={close} title={kind ? titles[kind] : ""} subtitle={chart.patient_name}>
      <View style={{ gap: 12 }}>
        {kind === "note" && <Field label="Note" value={a} onChangeText={setA} multiline placeholder="Observation, examen, décision…" style={{ minHeight: 140, textAlignVertical: "top" }} />}
        {kind === "diagnosis" && (<><Field label="Diagnostic" value={a} onChangeText={setA} placeholder="Ex. Pneumopathie communautaire" /><Field label="Code CIM-10 (facultatif)" value={b} onChangeText={setB} placeholder="Ex. J18.9" autoCapitalize="characters" /></>)}
        {kind === "prescription" && (<><Field label="Médicament" value={a} onChangeText={setA} placeholder="Ex. Amoxicilline 1 g" /><Field label="Posologie / instructions" value={b} onChangeText={setB} placeholder="Ex. 1 cp matin et soir pendant 7 jours" multiline style={{ minHeight: 90, textAlignVertical: "top" }} /><Txt variant="caption">L’ordonnance est créée en brouillon ; vous la signez ensuite.</Txt></>)}
        {kind === "release" && (<>
          <Field label="Résumé (langage clair)" value={a} onChangeText={setA} multiline style={{ minHeight: 100, textAlignVertical: "top" }} />
          <Field label="Résultats" value={b} onChangeText={setB} multiline style={{ minHeight: 70, textAlignVertical: "top" }} />
          <Field label="Prochaines étapes" value={cc} onChangeText={setC} multiline style={{ minHeight: 70, textAlignVertical: "top" }} />
          <Field label="Signes d’alerte" value={d} onChangeText={setD} multiline style={{ minHeight: 70, textAlignVertical: "top" }} />
        </>)}
        {kind === "vital" && (<>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {Object.entries(VITAL).map(([k, v]) => (
              <Tap key={k} onPress={() => setVtype(k)} style={[styles.chip, vtype === k && styles.chipOn]}>
                <Txt style={{ fontFamily: font.bodySemi, fontSize: 13, color: vtype === k ? "#fff" : color.inkSoft }}>{v.label}</Txt>
              </Tap>
            ))}
          </View>
          <Field label={`Valeur (${VITAL[vtype]?.unit ?? ""})`} value={a} onChangeText={setA} keyboardType="decimal-pad" placeholder="Ex. 96" />
        </>)}
        {!!act.error && <ErrorBox message={act.error} />}
        <Button title={kind === "release" ? "Partager avec le patient" : "Enregistrer"} busy={act.busy === "go"} onPress={submit} icon={<Plus size={17} color="#fff" />} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  vital: { width: "48%", flexGrow: 1, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: color.lineSoft, padding: 14 },
  line: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.lineSoft },
  rxIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" },
  file: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: "#fff", borderRadius: radius.sm, borderWidth: 1, borderColor: color.lineSoft, marginBottom: 8 },
  event: { flexDirection: "row", gap: 12 },
  eventRail: { width: 12, alignItems: "center" },
  eventDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.teal, marginTop: 5 },
  eventLine: { flex: 1, width: 1.5, backgroundColor: color.line, marginTop: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: "#fff", borderWidth: 1, borderColor: color.line },
  chipOn: { backgroundColor: color.tealDeep, borderColor: color.tealDeep },
});
