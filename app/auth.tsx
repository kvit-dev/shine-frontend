import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView, useColorScheme, ActivityIndicator,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { Colors } from "../constants/Colors";

export default function Auth() {
  const { login, register } = useAuth();
  const C = Colors[useColorScheme() ?? "light"];

  const [tab, setTab] = useState<"login" | "register">("login");

  //Окремий стан для кожної форми
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass]  = useState("");

  const [regName, setRegName]  = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPass, setRegPass]  = useState("");

  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    if (!loginEmail || !loginPass) {
      Alert.alert("Заповніть email та пароль");
      return;
    }
    setBusy(true);
    try {
      await login(loginEmail, loginPass);
    } catch (e: any) {
      Alert.alert(
        "Помилка входу",
        e?.response?.data?.detail || "Невірний email або пароль"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    if (!regName || !regEmail || !regPass) {
      Alert.alert("Заповніть усі поля");
      return;
    }
    if (regPass.length < 6) {
      Alert.alert("Пароль має бути мінімум 6 символів");
      return;
    }
    setBusy(true);
    try {
      await register(regName, regEmail, regPass);
    } catch (e: any) {
      Alert.alert(
        "Помилка реєстрації",
        e?.response?.data?.detail || "Спробуйте інший email"
      );
    } finally {
      setBusy(false);
    }
  };

  const inp = (extra?: object) => [
    s.input,
    { backgroundColor: C.inputBg, borderColor: C.border, color: C.text },
    extra,
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={s.scroll}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[s.logo, { color: C.primary }]}>✦ SHINE</Text>

      {/* Tab switcher */}
      <View style={[s.tabs, { backgroundColor: C.inputBg }]}>
        <TouchableOpacity
          style={[s.tab, tab === "login" && { backgroundColor: C.card }]}
          onPress={() => setTab("login")}
        >
          <Text style={[s.tabTxt, { color: tab === "login" ? C.primary : C.muted }]}>
            Увійти
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, tab === "register" && { backgroundColor: C.card }]}
          onPress={() => setTab("register")}
        >
          <Text style={[s.tabTxt, { color: tab === "register" ? C.primary : C.muted }]}>
            Реєстрація
          </Text>
        </TouchableOpacity>
      </View>

      {/*  Login form */}
      {tab === "login" && (
        <View style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.formTitle, { color: C.text }]}>Вітаємо!</Text>

          <Text style={[s.label, { color: C.muted }]}>EMAIL</Text>
          <TextInput
            style={inp()}
            value={loginEmail}
            onChangeText={setLoginEmail}
            placeholder="your@email.com"
            placeholderTextColor={C.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={[s.label, { color: C.muted }]}>ПАРОЛЬ</Text>
          <TextInput
            style={inp({ marginBottom: 0 })}
            value={loginPass}
            onChangeText={setLoginPass}
            placeholder="••••••••"
            placeholderTextColor={C.muted}
            secureTextEntry
          />

          <TouchableOpacity
            style={[s.btn, { backgroundColor: C.primary }, busy && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnTxt}>Увійти</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setTab("register")} style={s.switchRow}>
            <Text style={[s.switchTxt, { color: C.muted }]}>
              Ще немає акаунту?{" "}
              <Text style={{ color: C.primary, fontWeight: "700" }}>
                Зареєструватись
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/*  Register form */}
      {tab === "register" && (
        <View style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.formTitle, { color: C.text }]}>Створити акаунт</Text>

          <Text style={[s.label, { color: C.muted }]}>ІМ'Я</Text>
          <TextInput
            style={inp()}
            value={regName}
            onChangeText={setRegName}
            placeholder="Ваше ім'я"
            placeholderTextColor={C.muted}
            autoCapitalize="words"
          />

          <Text style={[s.label, { color: C.muted }]}>EMAIL</Text>
          <TextInput
            style={inp()}
            value={regEmail}
            onChangeText={setRegEmail}
            placeholder="your@email.com"
            placeholderTextColor={C.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={[s.label, { color: C.muted }]}>ПАРОЛЬ</Text>
          <TextInput
            style={inp({ marginBottom: 0 })}
            value={regPass}
            onChangeText={setRegPass}
            placeholder="Мінімум 6 символів"
            placeholderTextColor={C.muted}
            secureTextEntry
          />

          <TouchableOpacity
            style={[s.btn, { backgroundColor: C.primary }, busy && { opacity: 0.6 }]}
            onPress={handleRegister}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnTxt}>Створити акаунт</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setTab("login")} style={s.switchRow}>
            <Text style={[s.switchTxt, { color: C.muted }]}>
              Вже є акаунт?{" "}
              <Text style={{ color: C.primary, fontWeight: "700" }}>
                Увійти
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:     { flexGrow: 1, padding: 24, paddingTop: 80 },
  logo:       { fontSize: 22, fontWeight: "800", letterSpacing: 4,
                textAlign: "center", marginBottom: 32 },
  tabs:       { flexDirection: "row", borderRadius: 10,
                padding: 4, marginBottom: 20 },
  tab:        { flex: 1, paddingVertical: 10,
                alignItems: "center", borderRadius: 8 },
  tabTxt:     { fontWeight: "700", fontSize: 14 },
  card:       { borderRadius: 16, padding: 20, borderWidth: 1 },
  formTitle:  { fontSize: 20, fontWeight: "800", marginBottom: 16 },
  label:      { fontSize: 11, fontWeight: "700", letterSpacing: 1.2,
                textTransform: "uppercase", marginBottom: 6, marginTop: 14 },
  input:      { borderRadius: 8, borderWidth: 1, padding: 13,
                fontSize: 15, marginBottom: 4 },
  btn:        { borderRadius: 10, padding: 15,
                alignItems: "center", marginTop: 22 },
  btnTxt:     { color: "#fff", fontWeight: "700", fontSize: 15 },
  switchRow:  { alignItems: "center", marginTop: 16 },
  switchTxt:  { fontSize: 14 },
});