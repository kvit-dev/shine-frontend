import { useEffect } from "react";
import { Stack, router, useSegments } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { ScanProvider } from "../context/ScanContext";

function Root() {
  const { user, loading } = useAuth();
  const segments = useSegments(); //Додано для відстеження поточного екрану

  useEffect(() => {
    if (loading) return;
    
    const inTabsGroup = segments[0] === "(tabs)";

    if (user && !inTabsGroup) {
      //Якщо юзер увійшов, але ще на екрані логіну – пускаємо всередину
      router.replace("/(tabs)/home");
    } else if (!user && inTabsGroup) {
      //Якщо юзер вийшов, але досі в додатку – викидаємо на логін
      router.replace("/");
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#FAF9F6" }}>
        <ActivityIndicator size="large" color="#1A3A2B" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function Layout() {
  return (
    <AuthProvider>
      <ScanProvider>
        <Root />
      </ScanProvider>
    </AuthProvider>
  );
}