import { Tabs } from "expo-router/tabs";
import { CalendarDays, MessagesSquare, Stethoscope, UserRound, UsersRound } from "lucide-react-native";
import { GlassTabBar } from "@/components/tabbar";
import { useResource } from "@/lib/hooks";
import type { ThreadSummary } from "@/lib/types";

export default function DoctorTabs() {
  const threads = useResource<ThreadSummary[]>("doctor/me/threads", { pollMs: 30000 });
  const unread = (threads.data ?? []).reduce((n, t) => n + (t.unread || 0), 0);
  return (
    <Tabs tabBar={props => <GlassTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Triage", tabBarIcon: ({ color }) => <Stethoscope size={21} color={color} /> }} />
      <Tabs.Screen name="agenda" options={{ title: "Agenda", tabBarIcon: ({ color }) => <CalendarDays size={21} color={color} /> }} />
      <Tabs.Screen name="messages" options={{ title: "Messages", tabBarBadge: unread || undefined, tabBarIcon: ({ color }) => <MessagesSquare size={21} color={color} /> }} />
      <Tabs.Screen name="patients" options={{ title: "Patients", tabBarIcon: ({ color }) => <UsersRound size={21} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profil", tabBarIcon: ({ color }) => <UserRound size={21} color={color} /> }} />
    </Tabs>
  );
}
