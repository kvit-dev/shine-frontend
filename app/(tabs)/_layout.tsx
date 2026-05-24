import { Tabs } from "expo-router";
import { useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/Colors";

export default function TabLayout() {
  const C = Colors[useColorScheme() ?? "light"];
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: C.tabBar, borderTopColor: C.border },
      tabBarActiveTintColor: C.tabActive,
      tabBarInactiveTintColor: C.tabInact,
      tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
    }}>
      <Tabs.Screen name="home" options={{ title: "Головна",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="home-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="scan" options={{ title: "Сканування",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="scan-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="skin" options={{ title: "Шкіра",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="person-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="results" options={{ title: "Результати",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="bar-chart-outline" color={color} size={size} /> }} />
    </Tabs>
  );
}