import { useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { MessageCirclePlus, Send, Lock as LockIcon } from "lucide-react-native";
import { DarkHero } from "@/components/brand";
import { Sheet } from "@/components/sheet";
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Field, IconButton, Loading, Page, StackHeader, Tap, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { dateTime, relative } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { CareTeamMember, RosterRow, ThreadDetail, ThreadSummary } from "@/lib/types";
import { color, font, radius } from "@/theme/tokens";

type Role = "doctor" | "patient";

/** Conversation list (both roles). The API scopes threads to the signed-in user. */
export function MessagesList({ role }: { role: Role }) {
  const insets = useSafeAreaInsets();
  const threads = useResource<ThreadSummary[]>(`${role}/me/threads`, { pollMs: 20000 });
  const [composer, setComposer] = useState(false);
  const unread = (threads.data ?? []).reduce((n, t) => n + (t.unread || 0), 0);

  return (
    <>
      <Page onRefresh={threads.refresh} refreshing={threads.refreshing} header={
        <DarkHero compact>
          <View style={{ paddingTop: insets.top + 18, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <View>
              <Txt variant="eyebrow" style={{ color: color.teal }}>Messagerie sécurisée</Txt>
              <Txt variant="hero" style={{ fontSize: 34, marginTop: 8 }}>Messages</Txt>
              <Txt variant="small" style={{ color: color.onDarkMuted, marginTop: 4 }}>{unread ? `${unread} non lu${unread > 1 ? "s" : ""}` : "Tout est à jour"}</Txt>
            </View>
            <IconButton dark label="Nouvelle conversation" onPress={() => setComposer(true)} icon={<MessageCirclePlus size={20} color={color.teal} />} />
          </View>
        </DarkHero>
      }>
        <View style={{ height: 18 }} />
        {threads.state === "loading" && <Loading rows={4} />}
        {threads.state === "error" && <ErrorBox message={threads.error} onRetry={threads.refresh} />}
        {threads.state === "ready" && !threads.data?.length && (
          <Empty title="Aucune conversation" text={role === "patient" ? "Écrivez à votre équipe soignante." : "Les messages de vos patients apparaîtront ici."} />
        )}
        {(threads.data ?? []).map((t, i) => {
          const other = role === "doctor" ? t.patient_name : t.doctor_name;
          return (
            <Card key={t.id} i={i} onPress={() => router.push(`/${role}/thread/${t.id}`)} style={[styles.thread, t.unread > 0 && styles.threadUnread]}>
              <Avatar name={other} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Txt variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{other}</Txt>
                  <Txt variant="caption">{relative(t.last_message_at)}</Txt>
                </View>
                <Txt variant="small" numberOfLines={1} style={{ color: color.inkSoft, marginTop: 1 }}>{t.subject}</Txt>
                <Txt variant="small" numberOfLines={1} style={{ marginTop: 2 }}>{t.last_message ?? "—"}</Txt>
              </View>
              {t.unread > 0 ? <View style={styles.unread}><Txt style={{ color: "#fff", fontFamily: font.bodyBold, fontSize: 11 }}>{t.unread}</Txt></View>
                : t.status === "CLOSED" ? <LockIcon size={14} color={color.faint} /> : null}
            </Card>
          );
        })}
      </Page>
      <NewThreadSheet role={role} open={composer} onClose={() => setComposer(false)} onCreated={id => { setComposer(false); router.push(`/${role}/thread/${id}`); }} />
    </>
  );
}

function NewThreadSheet({ role, open, onClose, onCreated }: { role: Role; open: boolean; onClose: () => void; onCreated: (id: number) => void }) {
  const people = useResource<(CareTeamMember | RosterRow)[]>(open ? (role === "patient" ? "patient/me/care-team" : "doctor/me/patients") : null);
  const [to, setTo] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const act = useAction();

  const send = () => act.run("send", async () => {
    if (!to) throw new Error(role === "patient" ? "Choisissez un médecin." : "Choisissez un patient.");
    if (subject.trim().length < 2 || !body.trim()) throw new Error("Ajoutez un objet et un message.");
    const res = await api<{ id: number }>(`${role}/me/threads`, "POST",
      role === "patient" ? { doctorId: to, subject: subject.trim(), body: body.trim() } : { patientId: to, subject: subject.trim(), body: body.trim() });
    onCreated(res.id);
  });

  return (
    <Sheet open={open} onClose={() => { setTo(null); setSubject(""); setBody(""); act.setError(""); onClose(); }} title="Nouvelle conversation" subtitle={role === "patient" ? "Votre équipe soignante vous répond ici." : "Message sécurisé à un patient suivi."}>
      <Txt variant="small" style={{ fontFamily: font.bodySemi, color: color.body, marginBottom: 8 }}>{role === "patient" ? "Destinataire" : "Patient"}</Txt>
      {people.state === "loading" && <Loading rows={2} />}
      {people.state === "error" && <ErrorBox message={people.error} />}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(people.data ?? []).map(p => {
          const name = "display_name" in p ? p.display_name : "";
          const on = to === p.id;
          return (
            <Tap key={p.id} onPress={() => setTo(p.id)} style={[styles.chip, on && styles.chipOn]}>
              <Txt style={{ fontFamily: font.bodySemi, fontSize: 13.5, color: on ? "#fff" : color.inkSoft }}>{name}</Txt>
            </Tap>
          );
        })}
        {people.state === "ready" && !people.data?.length && <Txt variant="small">{role === "patient" ? "Aucun médecin dans votre équipe pour l’instant." : "Aucun patient suivi."}</Txt>}
      </View>
      <View style={{ gap: 12, marginTop: 16 }}>
        <Field label="Objet" value={subject} onChangeText={setSubject} placeholder="Ex. Question sur mon traitement" maxLength={160} />
        <Field label="Message" value={body} onChangeText={setBody} placeholder="Votre message" multiline style={{ minHeight: 110, textAlignVertical: "top" }} />
        {!!act.error && <ErrorBox message={act.error} />}
        <Button title="Envoyer" busy={act.busy === "send"} onPress={send} icon={<Send size={17} color="#fff" />} />
      </View>
    </Sheet>
  );
}

/** One conversation (both roles), with an optimistic composer. */
export function ThreadScreen({ role, id }: { role: Role; id: string }) {
  const insets = useSafeAreaInsets();
  const thread = useResource<ThreadDetail>(`${role}/me/threads/${id}`, { pollMs: 12000 });
  const [text, setText] = useState("");
  const act = useAction();
  const list = useRef<FlatList>(null);
  const t = thread.data;
  const mine = role === "doctor" ? "DOCTOR" : "PATIENT";

  const send = () => act.run("send", async () => {
    const body = text.trim(); if (!body) return;
    setText("");
    await api(`${role}/me/threads/${id}/messages`, "POST", { body });
    await thread.reload();
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80);
  });
  const toggle = () => t && act.run("status", async () => {
    await api(`doctor/me/threads/${id}`, "PATCH", { status: t.status === "OPEN" ? "CLOSED" : "OPEN" });
    await thread.reload();
  });

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title={t ? (role === "doctor" ? t.patient_name : t.doctor_name) : "Conversation"} subtitle={t?.subject}
        right={role === "doctor" && t ? <Button small kind="secondary" title={t.status === "OPEN" ? "Clôturer" : "Rouvrir"} busy={act.busy === "status"} onPress={toggle} /> : undefined} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={0}>
        {thread.state === "loading" && <View style={{ padding: 18 }}><Loading rows={4} /></View>}
        {thread.state === "error" && <View style={{ padding: 18 }}><ErrorBox message={thread.error} onRetry={thread.refresh} /></View>}
        {t && (
          <FlatList
            ref={list}
            data={t.messages}
            keyExtractor={m => String(m.id)}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
            renderItem={({ item: m, index }) => {
              const me = m.sender_role === mine;
              return (
                <Animated.View entering={FadeInUp.delay(Math.min(index, 8) * 30).duration(300)} style={[styles.bubbleWrap, me ? { alignItems: "flex-end" } : { alignItems: "flex-start" }]}>
                  <View style={[styles.bubble, me ? styles.bubbleMe : styles.bubbleThem]}>
                    {!me && <Txt variant="caption" style={{ color: color.tealDeep, fontFamily: font.bodySemi, marginBottom: 3 }}>{m.sender_name}</Txt>}
                    <Txt style={{ fontFamily: font.body, fontSize: 15, lineHeight: 21, color: me ? "#fff" : color.ink }}>{m.body}</Txt>
                    {!!m.attachment_kind && <Badge label="Pièce partagée" tone="teal" style={{ marginTop: 8 }} />}
                  </View>
                  <Txt variant="caption" style={{ marginTop: 4, marginHorizontal: 6 }}>{dateTime(m.created_at)}{me && m.read_at ? " · lu" : ""}</Txt>
                </Animated.View>
              );
            }}
          />
        )}
        {t?.status === "CLOSED" ? (
          <View style={[styles.closed, { paddingBottom: insets.bottom + 14 }]}><LockIcon size={14} color={color.muted} /><Txt variant="small">Conversation clôturée</Txt></View>
        ) : (
          <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
            {!!act.error && <Txt variant="caption" style={{ color: color.coralInk, marginBottom: 6 }}>{act.error}</Txt>}
            <View style={styles.inputRow}>
              <TextInput value={text} onChangeText={setText} placeholder="Écrire un message…" placeholderTextColor="#93a39e" multiline style={styles.input} maxLength={4000} />
              <Tap onPress={send} disabled={!text.trim() || act.busy === "send"} style={styles.send} accessibilityLabel="Envoyer">
                <Send size={18} color="#fff" />
              </Tap>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  thread: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  threadUnread: { borderColor: "#bfe5da" },
  unread: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: color.tealDeep, alignItems: "center", justifyContent: "center" },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: "#fff", borderWidth: 1, borderColor: color.line },
  chipOn: { backgroundColor: color.tealDeep, borderColor: color.tealDeep },
  bubbleWrap: { width: "100%" },
  bubble: { maxWidth: "84%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  bubbleMe: { backgroundColor: color.tealDeep, borderBottomRightRadius: 6 },
  bubbleThem: { backgroundColor: "#fff", borderWidth: 1, borderColor: color.lineSoft, borderBottomLeftRadius: 6 },
  composer: { paddingHorizontal: 12, paddingTop: 10, backgroundColor: "#fbfdfc", borderTopWidth: 1, borderTopColor: color.lineSoft },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, maxHeight: 120, minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: color.line, backgroundColor: "#fff", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: font.body, fontSize: 15, color: color.ink },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: color.tealDeep, alignItems: "center", justifyContent: "center" },
  closed: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingTop: 14, borderTopWidth: 1, borderTopColor: color.lineSoft },
});
