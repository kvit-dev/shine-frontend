import { useCallback, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView,
         StyleSheet, useColorScheme, Alert, Modal, TextInput, Image, Platform, ActivityIndicator } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/Colors";
import { api, skinAPI } from "../../services/api";

export default function Home() {
  const { user, logout, refreshUser } = useAuth(); 
  const C = Colors[useColorScheme() ?? "light"];
  const [history, setHistory] = useState<any[]>([]);

  //Стейт для редагування профілю та завантаження фото
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  //Оновлення історії при фокусі на екран
  useFocusEffect(
    useCallback(() => {
      skinAPI.history().then(r => setHistory(r.data.history || [])).catch(() => {});
    }, [])
  );
  
  const statusColor = (s: string) =>
    s === "good" ? C.good : s === "caution" ? C.caution : C.danger;
  const statusLabel = (s: string) =>
    ({ good: "Підходить", caution: "Обережно", avoid: "Уникати" }[s] ?? s);

  const getInitials = () => {
    if (!user?.name) return "✦";
    return user.name.charAt(0).toUpperCase();
  };

  const SKIN_LABELS: Record<string, string> = {
    oily: "Жирна", dry: "Суха", normal: "Нормальна",
    sensitive: "Чутлива", combination: "Комбінована",
  };

  //Визначення назви для рядка історії
  const getHistoryTitle = (item: any) => {
    if (item.product_name) return item.product_name; 
    if (item.type_of_analysis === "skin_photo") return "📸 Аналіз шкіри (Фото)";
    if (item.type_of_analysis === "manual_input") return "📝 Аналіз шкіри (Анкета)";
    
    // Декодуємо текстовий рядок JSON в об'єкт JavaScript
    let details = item.result_details;
    if (typeof details === "string") {
      try {
        details = JSON.parse(details);
      } catch (e) {
        details = null;
      }
    }

    //Читаємо збережений тип сканування
    const scanType = details?.scan_type;
    
    if (scanType === "photo") return "📸 Аналіз етикетки (Фото)"; 
    if (scanType === "barcode") return "📦 Сканування штрих-коду";
    
    return "✍️ Склад введено вручну"; 
  };

  //Автоматичне формування правильного URL аватарки без дублювання слешів
  const getAvatarUri = () => {
    if (!user?.avatar_url) return null;
    const base = api.defaults.baseURL || "";
    const cleanBase = base.endsWith("/") ? base.slice(0, -1) : base;
    const cleanUrl = user.avatar_url.startsWith("/") ? user.avatar_url : "/" + user.avatar_url;
    return `${cleanBase}${cleanUrl}`;
  };

  //Збереження нового імені
  const saveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert("Помилка", "Ім'я не може бути порожнім");
      return;
    }
    setIsSaving(true);
    try {
      await api.put("/auth/me", { name: editName.trim() });
      await refreshUser(); 
      setIsEditing(false);
    } catch (e) {
      Alert.alert("Помилка", "Не вдалося оновити профіль");
    } finally {
      setIsSaving(false);
    }
  };

  //Вибір та завантаження аватарки на сервер
  const uploadAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (res.canceled || !res.assets[0]) return;

    setIsUploading(true);
    try {
      const asset = res.assets[0];
      const formData = new FormData();

      if (Platform.OS === "web") {
        const fetchRes = await fetch(asset.uri);
        const blob = await fetchRes.blob();
        formData.append("file", blob, "avatar.jpg");
      } else {
        formData.append("file", {
          uri: asset.uri,
          name: "avatar.jpg",
          type: "image/jpeg",
        } as any);
      }

      await api.post("/auth/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await refreshUser(); 
      Alert.alert("Успіх", "Аватарку оновлено!");
    } catch (e) {
      Alert.alert("Помилка", "Не вдалося завантажити аватарку");
    } finally {
      setIsUploading(false);
    }
  };

  const openEditModal = () => {
    setEditName(user?.name || "");
    setIsEditing(true);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}
                contentContainerStyle={s.scroll}>
      
      {/*БЛОК ПРОФІЛЮ*/}
      <View style={[s.profileHeader, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={s.profileMain}>
          
          {/*Клікабельна аватарка*/}
          <TouchableOpacity 
            onPress={uploadAvatar} 
            disabled={isUploading}
            activeOpacity={0.8}
            style={[s.avatar, { backgroundColor: C.primary + "15", overflow: "hidden" }]}
          >
            {isUploading ? (
              <ActivityIndicator color={C.primary} size="small" />
            ) : getAvatarUri() ? (
              <Image 
                source={{ uri: getAvatarUri()! }} 
                style={{ width: "100%", height: "100%" }} 
              />
            ) : (
              <Text style={[s.avatarText, { color: C.primary }]}>{getInitials()}</Text>
            )}
          </TouchableOpacity>
          
          <View style={s.userInfo}>
            <Text style={[s.welcomeLabel, { color: C.muted }]}>Особистий кабінет</Text>
            
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={[s.name, { color: C.text }]} numberOfLines={1}>
                {user?.name || "Користувач"}
              </Text>
              <TouchableOpacity onPress={openEditModal} style={s.editIcon} hitSlop={10}>
                <Text style={{ fontSize: 14 }}>✏️</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={[s.email, { color: C.muted }]}>{user?.email || "your@email.com"}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[s.logoutButton, { borderColor: C.border }]} 
          onPress={() => Alert.alert("Вийти з акаунту?", "Вам доведеться знову ввести логін та пароль.", [
            { text: "Скасувати", style: "cancel" },
            { text: "Вийти", style: "destructive", onPress: logout },
          ])}
        >
          <Text style={[s.logoutText, { color: C.danger || "#FF3B30" }]}>Вийти</Text>
        </TouchableOpacity>
      </View>

      {/*СТАТИСТИКА*/}
      <View style={s.statRow}>
        <View style={[s.stat, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.statLabel, { color: C.muted }]}>ТИП ШКІРИ</Text>
          <Text style={[s.statVal, { color: C.primary }]}>
            {user?.skin_type ? (SKIN_LABELS[user.skin_type] || user.skin_type) : "—"}
          </Text>
        </View>
        <View style={[s.stat, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.statLabel, { color: C.muted }]}>АНАЛІЗІВ</Text>
          <Text style={[s.statVal, { color: C.primary }]}>{history.length}</Text>
        </View>
      </View>

      {/*ШВИДКІ ДІЇ*/}
      <View style={s.actions}>
        <TouchableOpacity style={[s.btn, { backgroundColor: C.primary }]}
                          onPress={() => router.push("/(tabs)/scan")}
                          activeOpacity={0.85}>
          <Text style={s.btnTxt}>🔍  Сканувати засіб</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.btnOutline,
                                  { borderColor: C.primary }]}
                          onPress={() => router.push("/(tabs)/skin")}
                          activeOpacity={0.85}>
          <Text style={[s.btnTxt, { color: C.primary }]}>🌿  Аналіз шкіри</Text>
        </TouchableOpacity>
      </View>

      {/*ІСТОРІЯ АНАЛІЗІВ*/}
      {history.length > 0 && (
        <>
          <Text style={[s.section, { color: C.text }]}>Останні аналізи</Text>
          <View style={[s.histCard, { backgroundColor: C.card, borderColor: C.border }]}>
            {history.slice(0, 5).map((item, i) => (
              <View key={item.analysis_id}
                    style={[s.histRow,
                            i < Math.min(history.length, 5) - 1
                              && { borderBottomWidth: 1, borderBottomColor: C.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.histName, { color: C.text }]}>
                    {getHistoryTitle(item)}
                  </Text>
                  <Text style={[s.histDate, { color: C.muted }]}>
                    {new Date(item.date).toLocaleDateString("uk-UA")}
                  </Text>
                </View>
                <View style={[s.badge,
                              { backgroundColor: statusColor(item.result_status) + "22" }]}>
                  <Text style={[s.badgeTxt,
                                { color: statusColor(item.result_status) }]}>
                    {statusLabel(item.result_status).toUpperCase()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/*МОДАЛЬНЕ ВІКНО РЕДАГУВАННЯ*/}
      <Modal visible={isEditing} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={[s.modalContent, { backgroundColor: C.card }]}>
            <Text style={[s.modalTitle, { color: C.text }]}>Редагувати профіль</Text>
            
            <Text style={[s.modalLabel, { color: C.muted }]}>ІМ'Я</Text>
            <TextInput 
              style={[s.input, { backgroundColor: C.inputBg, borderColor: C.border, color: C.text }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="Ваше ім'я"
              placeholderTextColor={C.muted}
            />

            <View style={s.modalActions}>
              <TouchableOpacity style={[s.modalBtn, { backgroundColor: C.border }]} 
                                onPress={() => setIsEditing(false)}>
                <Text style={[s.modalBtnTxt, { color: C.text }]}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.modalBtn, { backgroundColor: C.primary }]} 
                                onPress={saveProfile} disabled={isSaving}>
                <Text style={s.modalBtnTxt}>{isSaving ? "Збереження..." : "Зберегти"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:       { flexGrow: 1, padding: 20, paddingTop: 50, paddingBottom: 30, width: "100%", maxWidth: 600,  alignSelf: "center" },
  profileHeader:{ borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 24, gap: 14 },
  profileMain:  { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar:       { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  avatarText:   { fontSize: 24, fontWeight: "800" },
  userInfo:     { flex: 1, gap: 2 },
  welcomeLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  name:         { fontSize: 20, fontWeight: "800", flexShrink: 1 },
  editIcon:     { padding: 4 },
  email:        { fontSize: 13, fontWeight: "500" },
  logoutButton: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, alignItems: "center", width: "100%" },
  logoutText:   { fontSize: 13, fontWeight: "700" },
  statRow:      { flexDirection: "row", gap: 12, marginBottom: 24 },
  stat:         { flex: 1, borderRadius: 14, borderWidth: 1, padding: 16, alignItems: "center" },
  statLabel:    { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 6 },
  statVal:      { fontSize: 22, fontWeight: "800" },
  actions:      { gap: 12, marginBottom: 32 },
  btn:          { borderRadius: 12, padding: 16, alignItems: "center" },
  btnOutline:   { backgroundColor: "transparent", borderWidth: 1.5 },
  btnTxt:       { color: "#fff", fontWeight: "700", fontSize: 15 },
  section:      { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  histCard:     { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  histRow:      { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  histName:     { fontSize: 14, fontWeight: "700" },
  histDate:     { fontSize: 12, marginTop: 2 },
  badge:        { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeTxt:     { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 20 },
  modalContent: { width: "100%", borderRadius: 16, padding: 20, elevation: 5 },
  modalTitle:   { fontSize: 18, fontWeight: "800", marginBottom: 16 },
  modalLabel:   { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, marginBottom: 6 },
  input:        { borderWidth: 1, borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 24 },
  modalActions: { flexDirection: "row", gap: 12 },
  modalBtn:     { flex: 1, padding: 14, borderRadius: 10, alignItems: "center" },
  modalBtnTxt:  { fontWeight: "700", fontSize: 14, color: "#fff" },
});