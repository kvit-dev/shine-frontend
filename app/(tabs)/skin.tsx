import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView,
         StyleSheet, useColorScheme, ActivityIndicator, Alert, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../context/AuthContext";
import { api, skinAPI, authAPI } from "../../services/api";

const QUESTIONS = [
  { key: "oily_evening", label: "До вечора шкіра жирніє",        group: "Жирність" },
  { key: "shiny_t",      label: "Блищить T-зона",                group: "Жирність" },
  { key: "pores",        label: "Помітно розширені пори",         group: "Жирність" },
  { key: "tight",        label: "Стягнення після вмивання",       group: "Сухість" },
  { key: "flaking",      label: "Буває лущення",                  group: "Сухість" },
  { key: "redness_new",  label: "Червоніє від нових засобів",     group: "Чутливість" },
  { key: "fragrance",    label: "Реагує на парфуми у складі",     group: "Чутливість" },
  { key: "acne",         label: "Акне",                           group: "Проблеми" },
  { key: "pigmentation", label: "Пігментація/плями",            group: "Проблеми" },
  { key: "redness",      label: "Почервоніння",                   group: "Проблеми" },
  { key: "wrinkles",     label: "Зморшки",                        group: "Проблеми" },
];

const SKIN_LABELS: Record<string, string> = {
  oily: "Жирна", dry: "Суха", normal: "Нормальна",
  sensitive: "Чутлива", combination: "Комбінована",
};

type Tab = "quiz" | "photo";

export default function Skin() {
  const C = Colors[useColorScheme() ?? "light"];
  const { user, refreshUser } = useAuth();
  
  const [tab, setTab] = useState<Tab>("quiz");
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [result,  setResult]  = useState<any>(null);
  const [busy,    setBusy]    = useState(false);

  const toggle = (key: string) =>
    setAnswers(prev => ({ ...prev, [key]: !prev[key] }));

  // Аналіз через Анкету
  const submitQuiz = async () => {
    setBusy(true);
    try {
      const { data } = await skinAPI.quiz(answers);
      await authAPI.updateSkin(data.skin_type);
      await refreshUser();
      setResult(data);
    } catch {
      Alert.alert("Помилка", "Спробуйте ще раз");
    } finally { setBusy(false); }
  };

  // Аналіз через Фото 
  const pickAndAnalyzePhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });
    if (res.canceled || !res.assets[0]) return;

    setBusy(true);
    try {
      const asset = res.assets[0];
      const formData = new FormData();

      if (Platform.OS === "web") {
        const b64 = asset.base64 || "";
        const bytes = atob(b64);
        const arr = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
        const blob = new Blob([arr], { type: "image/jpeg" });
        formData.append("file", blob, "photo.jpg");
      } else {
        formData.append("file", {
          uri:  asset.uri,
          name:"photo.jpg",
          type:"image/jpeg",
        } as any);
      }

      const { data } = await api.post("/skin/photo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await authAPI.updateSkin(data.skin_type);
      await refreshUser();
      setResult(data);

    } catch (e: any) {
      const msg = e?.response?.data?.detail || "Не вдалося проаналізувати";
      Alert.alert("Помилка", msg + "\n\nСпробуйте анкету.");
      setTab("quiz");
    } finally {
      setBusy(false);
    }
  };

  const groups = [...new Set(QUESTIONS.map(q => q.group))];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}
                contentContainerStyle={s.scroll}
                keyboardShouldPersistTaps="handled">

      <Text style={[s.title, { color: C.text }]}>Тип шкіри</Text>
      <Text style={[s.sub, { color: C.muted }]}>
        Визначте свій тип для ідеальних рекомендацій
      </Text>

      {user?.skin_type && !result && (
        <View style={[s.currentBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.currentLabel, { color: C.muted }]}>ВАШ ТИП ШКІРИ</Text>
          <Text style={[s.currentVal, { color: C.primary }]}>
            {SKIN_LABELS[user.skin_type] ?? user.skin_type}
          </Text>
        </View>
      )}

      {!result ? (
        <>
          {/* Tab switcher */}
          <View style={[s.tabs, { backgroundColor: C.inputBg }]}>
            <TouchableOpacity style={[s.tab, tab === "quiz" && { backgroundColor: C.card }]}
                              onPress={() => setTab("quiz")}>
              <Text style={[s.tabTxt, { color: tab === "quiz" ? C.primary : C.muted }]}>Анкета</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.tab, tab === "photo" && { backgroundColor: C.card }]}
                              onPress={() => setTab("photo")}>
              <Text style={[s.tabTxt, { color: tab === "photo" ? C.primary : C.muted }]}>По фотографії</Text>
            </TouchableOpacity>
          </View>

          {/*  PHOTO TAB  */}
          {tab === "photo" && (
            <View style={[s.photoCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <Text style={[s.photoTitle, { color: C.text }]}>Аналіз обличчя через ШІ</Text>
              <Text style={[s.photoSub, { color: C.muted }]}>
                Завантажте чітке фото обличчя без макіяжу при денному освітленні.
              </Text>
              
              <TouchableOpacity style={[s.photoBtn, { borderColor: C.primary }]}
                                onPress={pickAndAnalyzePhoto} disabled={busy} activeOpacity={0.85}>
                {busy ? (
                  <ActivityIndicator color={C.primary} size="large" />
                ) : (
                  <>
                    <Text style={s.photoIcon}>📸</Text>
                    <Text style={[s.photoTxt, { color: C.primary }]}>Завантажити фото</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* QUIZ TAB */}
          {tab === "quiz" && (
            <>
              {groups.map(group => (
                <View key={group} style={s.group}>
                  <Text style={[s.groupTitle, { color: C.text }]}>{group}</Text>
                  {QUESTIONS.filter(q => q.group === group).map(q => (
                    <TouchableOpacity key={q.key}
                      style={[s.checkRow,
                              { backgroundColor: C.card, borderColor: C.border },
                              answers[q.key] && { borderColor: C.primary, backgroundColor: C.primary + "11" }]}
                      onPress={() => toggle(q.key)} activeOpacity={0.7}>
                      <View style={[s.checkbox,
                                    { borderColor: answers[q.key] ? C.primary : C.border },
                                    answers[q.key] && { backgroundColor: C.primary }]}>
                        {answers[q.key] && <Text style={{ color: "#fff", fontSize: 12 }}>✓</Text>}
                      </View>
                      <Text style={[s.checkLabel, { color: C.text }]}>{q.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}

              <TouchableOpacity style={[s.btn, { backgroundColor: C.primary }, busy && { opacity: 0.6 }]}
                                onPress={submitQuiz} disabled={busy} activeOpacity={0.85}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Визначити тип шкіри</Text>}
              </TouchableOpacity>
            </>
          )}
        </>
      ) : (
        /*  RESULT BOX */
        <View style={[s.resultBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.resultEmoji]}>✨</Text>
          <Text style={[s.currentLabel, { color: C.muted }]}>АНАЛІЗ ЗАВЕРШЕНО</Text>
          <Text style={[s.resultType, { color: C.primary }]}>
            {SKIN_LABELS[result.skin_type] ?? result.skin_type}
          </Text>
          {result.concerns?.length > 0 && (
            <Text style={[s.concerns, { color: C.muted }]}>
              Виявлено: {result.concerns.join(", ")}
            </Text>
          )}
          <TouchableOpacity style={[s.btn, { backgroundColor: C.primary, marginTop: 24, paddingHorizontal: 30 }]}
                            onPress={() => setResult(null)} activeOpacity={0.85}>
            <Text style={s.btnTxt}>Пройти ще раз</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:       { flexGrow: 1, padding: 20, paddingTop: 60, paddingBottom: 40, width: "100%", maxWidth: 600,  alignSelf: "center" },
  title:        { fontSize: 26, fontWeight: "800", marginBottom: 6 },
  sub:          { fontSize: 14, lineHeight: 20, marginBottom: 20 },
  currentBox:   { borderRadius: 14, borderWidth: 1, padding: 16, alignItems: "center", marginBottom: 20 },
  currentLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 4 },
  currentVal:   { fontSize: 22, fontWeight: "800" },
  tabs:         { flexDirection: "row", borderRadius: 10, padding: 4, marginBottom: 20 },
  tab:          { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  tabTxt:       { fontWeight: "700", fontSize: 13 },
  group:        { marginBottom: 20 },
  groupTitle:   { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  checkRow:     { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 8 },
  checkbox:     { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  checkLabel:   { fontSize: 14, flex: 1 },
  btn:          { borderRadius: 12, padding: 16, alignItems: "center", marginTop: 8 },
  btnTxt:       { color: "#fff", fontWeight: "700", fontSize: 15 },
  photoCard:    { borderRadius: 16, borderWidth: 1, padding: 20, alignItems: "center" },
  photoTitle:   { fontSize: 18, fontWeight: "800", marginBottom: 8 },
  photoSub:     { fontSize: 13, textAlign: "center", lineHeight: 18, marginBottom: 20 },
  photoBtn:     { borderWidth: 1.5, borderStyle: "dashed", borderRadius: 14, padding: 30, alignItems: "center", width: "100%" },
  photoIcon:    { fontSize: 40, marginBottom: 8 },
  photoTxt:     { fontSize: 15, fontWeight: "700" },
  resultBox:    { borderRadius: 16, borderWidth: 1, padding: 30, alignItems: "center", marginTop: 20 },
  resultEmoji:  { fontSize: 56, marginBottom: 16 },
  resultType:   { fontSize: 32, fontWeight: "800", marginBottom: 12, textAlign: "center" },
  concerns:     { fontSize: 15, textAlign: "center", lineHeight: 22 },
});