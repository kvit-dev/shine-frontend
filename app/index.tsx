import { View, Text, TouchableOpacity,
         ScrollView, StyleSheet, useColorScheme } from "react-native";
import { router } from "expo-router";
import { Colors } from "../constants/Colors";

const FEATURES = [
  { icon: "🔬", title: "Аналіз складу",
    desc: "Розшифруйте INCI-назви кожного інгредієнта" },
  { icon: "🌿", title: "Тип шкіри",
    desc: "AI-аналіз або анкета для точних рекомендацій" },
  { icon: "💡", title: "Рекомендації",
    desc: "Чисті альтернативи без шкідливих компонентів" },
];

export default function Welcome() {
  const C = Colors[useColorScheme() ?? "light"];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}
                contentContainerStyle={s.scroll}>
      <View style={s.hero}>
        <Text style={[s.brand, { color: C.primary }]}>✦ SHINE</Text>
        <Text style={[s.title, { color: C.text }]}>
          Знайте, що{"\n"}наносите на шкіру
        </Text>
        <Text style={[s.sub, { color: C.muted }]}>
          Скануйте склад, аналізуйте інгредієнти та отримуйте
          персональні рекомендації
        </Text>
      </View>

      <View style={s.features}>
        {FEATURES.map(f => (
          <View key={f.title}
                style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={s.icon}>{f.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[s.fTitle, { color: C.text }]}>{f.title}</Text>
              <Text style={[s.fDesc,  { color: C.muted }]}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      <TouchableOpacity style={[s.cta, { backgroundColor: C.primary }]}
                        onPress={() => router.push("/auth")}
                        activeOpacity={0.85}>
        <Text style={s.ctaText}>Розпочати →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:  { flexGrow: 1, padding: 24, paddingTop: 72 },
  hero:    { alignItems: "center", marginBottom: 40 },
  brand:   { fontSize: 13, fontWeight: "700", letterSpacing: 4,
             textTransform: "uppercase", marginBottom: 20 },
  title:   { fontSize: 36, fontWeight: "800", textAlign: "center",
             lineHeight: 44, marginBottom: 16 },
  sub:     { fontSize: 15, textAlign: "center", lineHeight: 22, maxWidth: 300 },
  features:{ gap: 12, marginBottom: 40 },
  card:    { flexDirection: "row", alignItems: "flex-start", gap: 14,
             padding: 18, borderRadius: 14, borderWidth: 1 },
  icon:    { fontSize: 26 },
  fTitle:  { fontSize: 15, fontWeight: "700", marginBottom: 4 },
  fDesc:   { fontSize: 13, lineHeight: 18 },
  cta:     { borderRadius: 12, paddingVertical: 16,
             alignItems: "center", marginBottom: 32 },
  ctaText: { color: "#fff", fontSize: 15, fontWeight: "700", letterSpacing: 1 },
});