import { useLocalSearchParams } from "expo-router";
import { ThreadScreen } from "@/components/screens/messages";
export default function Thread() { const { id } = useLocalSearchParams<{ id: string }>(); return <ThreadScreen role="patient" id={String(id)} />; }
