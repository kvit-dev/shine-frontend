import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView,
         StyleSheet, useColorScheme, ActivityIndicator, Alert } from "react-native";
import { router } from "expo-router";
import { Colors } from "../../constants/Colors";
import { useScan } from "../../context/ScanContext";
import { scanAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function Results() {
  const C = Colors[useColorScheme() ?? "light"];
  const { result } = useScan();
  const { user }   = useAuth();
  const [alts, setAlts] = useState<any[]>([]);
  const [loadAlts, setLoadAlts] = useState(false);

  useEffect(() => {
      setAlts([]);
  }, [result]);

  if (!result) {
    return (
      <View style={[s.empty, { backgroundColor: C.bg }]}>
        <Text style={s.emptyIcon}>📊</Text>
        <Text style={[s.emptyTxt, { color: C.muted }]}>
          Немає результатів – спочатку відскануйте засіб
        </Text>
        <TouchableOpacity style={[s.btn, { backgroundColor: C.primary }]}
                          onPress={() => router.push("/(tabs)/scan")}>
          <Text style={s.btnTxt}>Сканувати засіб</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { score, ingredients, product } = result;
  const statusColor = score.status === "good" ? C.good
    : score.status === "caution" ? C.caution : C.danger;
  const statusLabel = { good: "Безпечно", caution: "Обережно",
                        avoid: "Не рекомендовано" }[score.status] ?? "";

  const findAlts = async () => {
    setLoadAlts(true);
    try {
      const avoid = score.problematic.map((i: any) => i.name || i.inci_name);
      const cat   = product?.categories || "face cream";
      const { data } = await scanAPI.alternatives(cat, avoid);
      setAlts(data.alternatives || []);
      if (!data.alternatives?.length)
        Alert.alert("Не знайдено", "Спробуйте іншу категорію");
    } catch {
      Alert.alert("Помилка", "Спробуйте ще раз");
    } finally { setLoadAlts(false); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}
                contentContainerStyle={s.scroll}>

      {/*Score circle*/}
      <View style={s.circleWrap}>
        <View style={[s.circle, { borderColor: statusColor + "44" }]}>
          <Text style={[s.scoreNum, { color: statusColor }]}>{score.score}</Text>
          <View style={[s.badge, { backgroundColor: statusColor + "22" }]}>
            <Text style={[s.badgeTxt, { color: statusColor }]}>
              {statusLabel.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      {/*Product info*/}
      {product?.name && (
        <Text style={[s.productName, { color: C.text }]}>{product.name}</Text>
      )}
      <Text style={[s.skinNote, { color: C.muted }]}>
        Тип шкіри: {user?.skin_type ?? "normal"} · {ingredients.length} інгредієнтів
      </Text>

      {/* Problematic */}
      {score.problematic.length > 0 && (
        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: C.text }]}>
            ⚠️ Небажані інгредієнти ({score.problematic.length})
          </Text>
          {score.problematic.map((ing: any, i: number) => (
            <View key={i} style={[s.ingRow,
                                  { backgroundColor: C.dangerBg, borderColor: C.danger + "44" }]}>
              <Text style={[s.ingName, { color: C.danger }]}>
                ✗ {ing.name || ing.inci_name}
              </Text>
              {ing.comedogenicity != null && (
                <Text style={[s.ingMeta, { color: C.muted }]}>
                  Комедогенність: {ing.comedogenicity}/5
                </Text>
              )}
              {ing.irritancy != null && (
                <Text style={[s.ingMeta, { color: C.muted }]}>
                  Подразнення: {ing.irritancy}/3
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Positive */}
      {score.positive.length > 0 && (
        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: C.text }]}>
            ✅ Корисні інгредієнти ({score.positive.length})
          </Text>
          {score.positive.map((ing: any, i: number) => (
            <View key={i} style={[s.ingRow,
                                  { backgroundColor: C.goodBg, borderColor: C.good + "44" }]}>
              <Text style={[s.ingName, { color: C.good }]}>
                ✓ {ing.name || ing.inci_name}
              </Text>
              {ing.function && (
                <Text style={[s.ingMeta, { color: C.muted }]}>{ing.function}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Alternatives */}
      <View style={s.section}>
        <Text style={[s.sectionTitle, { color: C.text }]}>🌿 Альтернативи</Text>
        <TouchableOpacity style={[s.btn, { backgroundColor: C.primary },
                                  loadAlts && { opacity: 0.6 }]}
                          onPress={findAlts} disabled={loadAlts} activeOpacity={0.85}>
          {loadAlts
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnTxt}>Знайти безпечні альтернативи</Text>}
        </TouchableOpacity>
        {alts.map((alt, i) => (
          <View key={i} style={[s.altCard,
                                { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={[s.altName, { color: C.text }]}>{alt.name}</Text>
            {alt.brand && (
              <Text style={[s.altBrand, { color: C.muted }]}>{alt.brand}</Text>
            )}
          </View>
        ))}
      </View>

      <TouchableOpacity style={[s.btn, s.btnOutline, { borderColor: C.border }]}
                        onPress={() => router.push("/(tabs)/scan")} activeOpacity={0.85}>
        <Text style={[s.btnTxt, { color: C.primary }]}>🔍 Нове сканування</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:      { flexGrow: 1, padding: 20, paddingTop: 60, paddingBottom: 40, width: "100%", maxWidth: 600,  alignSelf: "center" },
  empty:       { flex: 1, justifyContent: "center", alignItems: "center",
                 padding: 32, gap: 16 },
  emptyIcon:   { fontSize: 48 },
  emptyTxt:    { fontSize: 15, textAlign: "center", lineHeight: 22 },
  circleWrap:  { alignItems: "center", marginBottom: 20 },
  circle:      { width: 180, height: 180, borderRadius: 90, borderWidth: 2,
                 alignItems: "center", justifyContent: "center",
                 backgroundColor: "#fff" },
  scoreNum:    { fontSize: 56, fontWeight: "800", lineHeight: 60 },
  badge:       { paddingHorizontal: 10, paddingVertical: 4,
                 borderRadius: 20, marginTop: 6 },
  badgeTxt:    { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  productName: { fontSize: 20, fontWeight: "800", textAlign: "center",
                 marginBottom: 4 },
  skinNote:    { fontSize: 13, textAlign: "center", marginBottom: 24 },
  section:     { marginBottom: 24 },
  sectionTitle:{ fontSize: 16, fontWeight: "800", marginBottom: 10 },
  ingRow:      { borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 8 },
  ingName:     { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  ingMeta:     { fontSize: 12 },
  altCard:     { borderRadius: 10, borderWidth: 1, padding: 12,
                 marginTop: 8 },
  altName:     { fontSize: 14, fontWeight: "700" },
  altBrand:    { fontSize: 12, marginTop: 2 },
  btn:         { borderRadius: 12, padding: 16, alignItems: "center", marginBottom: 8 },
  btnOutline:  { backgroundColor: "transparent", borderWidth: 1.5 },
  btnTxt:      { color: "#fff", fontWeight: "700", fontSize: 15 },
});