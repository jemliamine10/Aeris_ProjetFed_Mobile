import { Redirect, Stack } from "expo-router";
import { useSession } from "@/lib/session";
import { color } from "@/theme/tokens";

/** Patient space: only reachable with a PATIENT session. */
export default function PatientLayout() {
  const { status, user } = useSession();
  if (status === "booting") return null;
  if (status === "locked") return <Redirect href="/lock" />;
  if (status !== "signedIn" || !user) return <Redirect href="/login" />;
  if (user.role !== "PATIENT") return <Redirect href="/doctor" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper }, animation: "slide_from_right" }} />;
}
