import { useState } from "react";
import { Platform, Switch, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, ChevronRight, FileDown, Fingerprint, LogOut, Mail, Pencil, Phone, ShieldCheck } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Sheet } from "@/components/sheet";
import { Avatar, Button, Card, ErrorBox, Field, Glass, Loading, Notice, Page, Section, Tap, Txt } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { openPdf, pdfPath } from "@/lib/documents";
import { useAction, useResource } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import type { Account, NotificationBox } from "@/lib/types";
import { color, font } from "@/theme/tokens";

export function ProfileScreen({ role }: { role: "doctor" | "patient" }) {
  const insets = useSafeAreaInsets();
  const { signOut, biometricAvailable, biometricEnabled, setBiometricEnabled } = useSession();
  const me = useResource<Account>("account/me");
  const notes = useResource<NotificationBox>(`${role}/me/notifications`);
  const [edit, setEdit] = useState(false);
  const act = useAction();
  const a = me.data;

  return (
    <>
      <Page onRefresh={me.refresh} refreshing={me.refreshing} header={
        <DarkHero>
          <View style={{ paddingTop: insets.top + 18, alignItems: "center" }}>
            <Avatar name={a?.display_name} size={84} dark />
            <Txt variant="hero" style={{ fontSize: 28, marginTop: 14, textAlign: "center" }}>{a?.display_name ?? " "}</Txt>
            <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 4 }}>
              {role === "doctor" ? [a?.professional_title, a?.specialty].filter(Boolean).join(" · ") || "Médecin" : "Patient"}
            </Txt>
            <Glass style={{ flexDirection: "row", gap: 18, marginTop: 18, paddingVertical: 12, paddingHorizontal: 18 }}>
              <Mail size={15} color={color.teal} /><Txt variant="small" style={{ color: color.onDark }} numberOfLines={1}>{a?.email ?? "…"}</Txt>
            </Glass>
          </View>
        </DarkHero>
      }>
        {me.state === "loading" && <View style={{ marginTop: 18 }}><Loading rows={3} /></View>}
        {me.state === "error" && <ErrorBox message={me.error} onRetry={me.refresh} />}

        {a && (
          <Section eyebrow="Compte" title="Informations" action="Modifier" onAction={() => setEdit(true)}>
            <Card i={0}>
              <InfoLine icon={<Phone size={16} color={color.tealDeep} />} label="Téléphone" value={a.phone} />
              {role === "patient" ? (
                <>
                  <InfoLine label="Date de naissance" value={a.birth_date} />
                  <InfoLine label="Langue" value={a.preferred_language} />
                  <InfoLine label="Contact d’urgence" value={[a.emergency_contact_name, a.emergency_contact_phone].filter(Boolean).join(" · ") || null} last />
                </>
              ) : (
                <>
                  <InfoLine label="Cabinet" value={[a.clinic_name, a.clinic_city].filter(Boolean).join(" · ") || null} />
                  <InfoLine label="Langues" value={a.languages} />
                  <InfoLine label="N° RPPS / licence" value={a.license_number} last />
                </>
              )}
            </Card>
          </Section>
        )}

        <Section eyebrow="Sécurité & préférences">
          <Card i={1} style={{ paddingVertical: 6 }}>
            <SettingRow icon={<Bell size={17} color={color.tealDeep} />} title="Notifications" subtitle={notes.data ? `${notes.data.unreadCount} non lue(s)` : "Centre de notifications"} onPress={() => router.push(`/${role}/notifications`)} />
            {Platform.OS !== "web" && (
              <SettingRow icon={<Fingerprint size={17} color={color.tealDeep} />} title="Déverrouillage biométrique"
                subtitle={biometricAvailable ? "Face ID ou empreinte au lancement" : "Non disponible sur cet appareil"}
                right={<Switch value={biometricEnabled} disabled={!biometricAvailable} onValueChange={v => { void setBiometricEnabled(v); }} trackColor={{ true: color.teal, false: "#d6e2de" }} thumbColor="#fff" />} />
            )}
            {role === "patient" && (
              <SettingRow icon={<FileDown size={17} color={color.tealDeep} />} title="Synthèse de santé (PDF)" subtitle="Généré par le serveur à partir de votre dossier"
                onPress={() => act.run("pdf", () => openPdf(pdfPath.healthSummary(), "aeris-synthese-sante.pdf"))} />
            )}
            <SettingRow icon={<ShieldCheck size={17} color={color.tealDeep} />} title="Données" subtitle="Jetons chiffrés dans le trousseau de l’appareil" last />
          </Card>
          {!!act.error && <ErrorBox message={act.error} />}
        </Section>

        <View style={{ marginTop: 22, gap: 12 }}>
          <Button title="Se déconnecter" kind="secondary" icon={<LogOut size={17} color={color.tealInk} />} onPress={() => void signOut()} />
          <Notice text="Prototype de recherche · données synthétiques · pas un dispositif médical." />
        </View>
      </Page>
      {a && <EditSheet key={edit ? "open" : "closed"} role={role} account={a} open={edit} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); void me.reload(); }} />}
    </>
  );
}

function InfoLine({ label, value, icon, last }: { label: string; value: string | null | undefined; icon?: React.ReactNode; last?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: last ? 0 : 1, borderBottomColor: color.lineSoft }}>
      {icon}
      <Txt variant="small" style={{ flex: 1 }}>{label}</Txt>
      <Txt variant="bodyStrong" style={{ fontSize: 14, maxWidth: "58%", textAlign: "right" }} numberOfLines={2}>{value || "—"}</Txt>
    </View>
  );
}

function SettingRow({ icon, title, subtitle, right, onPress, last }: { icon: React.ReactNode; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const inner = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: color.lineSoft }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: color.mist, alignItems: "center", justifyContent: "center" }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong" style={{ fontSize: 14.5 }}>{title}</Txt>
        {!!subtitle && <Txt variant="caption">{subtitle}</Txt>}
      </View>
      {right ?? (onPress ? <ChevronRight size={17} color={color.faint} /> : null)}
    </View>
  );
  return onPress ? <Tap onPress={onPress} scaleTo={0.99}>{inner}</Tap> : inner;
}

function EditSheet({ role, account, open, onClose, onSaved }: { role: "doctor" | "patient"; account: Account; open: boolean; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(() => toForm(account));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ReturnType<typeof toForm>) => (v: string) => setF(s => ({ ...s, [k]: v }));
  const save = async () => {
    setBusy(true); setErr("");
    try {
      const body: Record<string, string | null> = { displayName: f.displayName.trim(), phone: f.phone.trim() || null };
      if (role === "patient") Object.assign(body, { preferredLanguage: f.preferredLanguage.trim() || null, emergencyContactName: f.emergencyContactName.trim() || null, emergencyContactPhone: f.emergencyContactPhone.trim() || null, city: f.city.trim() || null });
      else Object.assign(body, { professionalTitle: f.professionalTitle.trim() || null, clinicName: f.clinicName.trim() || null, city: f.city.trim() || null, languages: f.languages.trim() || null, publicBio: f.publicBio.trim() || null, locationLabel: f.locationLabel.trim() || null, licenseNumber: f.licenseNumber.trim() || null });
      await api("account/me", "PATCH", body);
      onSaved();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Modifier mon profil">
      <View style={{ gap: 12 }}>
        <Field label="Nom affiché" value={f.displayName} onChangeText={set("displayName")} />
        <Field label="Téléphone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
        {role === "patient" ? (
          <>
            <Field label="Langue préférée" value={f.preferredLanguage} onChangeText={set("preferredLanguage")} />
            <Field label="Ville" value={f.city} onChangeText={set("city")} />
            <Field label="Contact d’urgence" value={f.emergencyContactName} onChangeText={set("emergencyContactName")} />
            <Field label="Téléphone du contact" value={f.emergencyContactPhone} onChangeText={set("emergencyContactPhone")} keyboardType="phone-pad" />
          </>
        ) : (
          <>
            <Field label="Titre" value={f.professionalTitle} onChangeText={set("professionalTitle")} />
            <Field label="Cabinet" value={f.clinicName} onChangeText={set("clinicName")} />
            <Field label="Ville" value={f.city} onChangeText={set("city")} />
            <Field label="Langues" value={f.languages} onChangeText={set("languages")} />
            <Field label="Présentation" value={f.publicBio} onChangeText={set("publicBio")} multiline style={{ minHeight: 90, textAlignVertical: "top" }} />
          </>
        )}
        {!!err && <ErrorBox message={err} />}
        <Button title="Enregistrer" busy={busy} onPress={save} icon={<Pencil size={16} color="#fff" />} />
        <Txt variant="caption" style={{ textAlign: "center", fontFamily: font.body }}>Chaque modification est tracée par le serveur.</Txt>
      </View>
    </Sheet>
  );
}

function toForm(a: Account) {
  return {
    displayName: a.display_name ?? "", phone: a.phone ?? "", preferredLanguage: a.preferred_language ?? "", city: a.city ?? a.clinic_city ?? "",
    emergencyContactName: a.emergency_contact_name ?? "", emergencyContactPhone: a.emergency_contact_phone ?? "",
    professionalTitle: a.professional_title ?? "", clinicName: a.clinic_name ?? "", languages: a.languages ?? "", publicBio: a.public_bio ?? "",
    locationLabel: a.location_label ?? "", licenseNumber: a.license_number ?? "",
  };
}
