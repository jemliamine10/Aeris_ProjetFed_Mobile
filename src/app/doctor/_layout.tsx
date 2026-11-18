import { Redirect, Stack } from "expo-router";
import { useSession } from "@/lib/session";
import { color } from "@/theme/tokens";

/** Doctor space: only reachable with a DOCTOR session. */
export default function DoctorLayout() {
  const { status, user } = useSession();
  if (status === "booting") return null;
  if (status === "locked") return <Redirect href="/lock" />;
  if (status !== "signedIn" || !user) return <Redirect href="/login" />;
  if (user.role !== "DOCTOR") return <Redirect href="/patient" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper }, animation: "slide_from_right" }} />;
}
