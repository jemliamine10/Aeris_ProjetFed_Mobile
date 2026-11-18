import { useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Questrial_400Regular } from "@expo-google-fonts/questrial";
import { Urbanist_400Regular, Urbanist_500Medium, Urbanist_600SemiBold, Urbanist_700Bold } from "@expo-google-fonts/urbanist";
import { IBMPlexMono_400Regular, IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SessionProvider } from "@/lib/session";
import { PhoneFrame } from "@/components/phone-frame";
import { color } from "@/theme/tokens";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Questrial_400Regular, Urbanist_400Regular, Urbanist_500Medium, Urbanist_600SemiBold, Urbanist_700Bold, IBMPlexMono_400Regular, IBMPlexMono_500Medium,
  });
  useEffect(() => { if (loaded || error) void SplashScreen.hideAsync(); }, [loaded, error]);
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: color.night }} />;

  return (
    <SafeAreaProvider>
      <PhoneFrame>
      <SessionProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper }, animation: "slide_from_right" }}>
          <Stack.Screen name="index" options={{ animation: "fade" }} />
          <Stack.Screen name="welcome" options={{ animation: "fade" }} />
          <Stack.Screen name="login" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="lock" options={{ animation: "fade" }} />
          <Stack.Screen name="doctor" options={{ animation: "fade" }} />
          <Stack.Screen name="patient" options={{ animation: "fade" }} />
        </Stack>
      </SessionProvider>
      </PhoneFrame>
    </SafeAreaProvider>
  );
}
