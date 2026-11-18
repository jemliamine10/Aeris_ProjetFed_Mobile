import { View } from "react-native";
import { Bell, CheckCheck } from "lucide-react-native";
import { Button, Card, Empty, ErrorBox, Loading, Page, StackHeader, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { relative } from "@/lib/format";
import { useAction, useResource } from "@/lib/hooks";
import type { NotificationBox } from "@/lib/types";
import { color } from "@/theme/tokens";

export function NotificationsScreen({ role }: { role: "doctor" | "patient" }) {
  const box = useResource<NotificationBox>(`${role}/me/notifications`);
  const act = useAction();
  const markAll = () => act.run("all", async () => { await api(`${role}/me/notifications/read-all`, "POST", {}); await box.reload(); });
  const markOne = (id: number) => act.run(`n${id}`, async () => { await api(`${role}/me/notifications/${id}/read`, "PATCH", {}); await box.reload(); });
  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StackHeader title="Notifications" subtitle={box.data ? `${box.data.unreadCount} non lue${box.data.unreadCount > 1 ? "s" : ""}` : undefined}
        right={box.data?.unreadCount ? <Button small kind="secondary" title="Tout lire" busy={act.busy === "all"} onPress={markAll} icon={<CheckCheck size={15} color={color.tealInk} />} /> : undefined} />
      <Page onRefresh={box.refresh} refreshing={box.refreshing} bottomInset={40}>
        <View style={{ height: 16 }} />
        {box.state === "loading" && <Loading rows={5} />}
        {box.state === "error" && <ErrorBox message={box.error} onRetry={box.refresh} />}
        {!!act.error && <ErrorBox message={act.error} />}
        {box.state === "ready" && !box.data?.items.length && <Empty title="Aucune notification" icon={<Bell size={22} color={color.tealDeep} />} />}
        {box.data?.items.map((n, i) => (
          <Card key={n.id} i={i} onPress={n.unread ? () => markOne(n.id) : undefined} style={{ marginBottom: 10, flexDirection: "row", gap: 12, opacity: n.unread ? 1 : 0.72 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: n.unread ? color.teal : "#d5e0dc" }} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong">{n.title}</Txt>
              {!!n.body && <Txt variant="small" style={{ marginTop: 3 }}>{n.body}</Txt>}
              <Txt variant="caption" style={{ marginTop: 6 }}>{relative(n.created_at)}</Txt>
            </View>
          </Card>
        ))}
      </Page>
    </View>
  );
}
