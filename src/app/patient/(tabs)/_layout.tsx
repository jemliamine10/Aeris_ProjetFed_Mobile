import { Tabs } from "expo-router/tabs";
import { CalendarHeart, FolderHeart, House, MessagesSquare, UserRound } from "lucide-react-native";
import { GlassTabBar } from "@/components/tabbar";
import { useResource } from "@/lib/hooks";
import type { ThreadSummary } from "@/lib/types";

export default function PatientTabs() {
  const threads = useResource<ThreadSummary[]>("patient/me/threads", { pollMs: 30000 });
  const unread = (threads.data ?? []).reduce((n, t) => n + (t.unread || 0), 0);
  return (
    <Tabs tabBar={props => <GlassTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Accueil", tabBarIcon: ({ color }) => <House size={21} color={color} /> }} />
      <Tabs.Screen name="appointments" options={{ title: "Rendez-vous", tabBarIcon: ({ color }) => <CalendarHeart size={21} color={color} /> }} />
      <Tabs.Screen name="messages" options={{ title: "Messages", tabBarBadge: unread || undefined, tabBarIcon: ({ color }) => <MessagesSquare size={21} color={color} /> }} />
      <Tabs.Screen name="records" options={{ title: "Dossier", tabBarIcon: ({ color }) => <FolderHeart size={21} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profil", tabBarIcon: ({ color }) => <UserRound size={21} color={color} /> }} />
    </Tabs>
  );
}
