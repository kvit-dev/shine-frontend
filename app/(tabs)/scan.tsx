import { useState, useEffect, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, useColorScheme, ActivityIndicator, Alert, Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { Colors } from "../../constants/Colors";
import { api, scanAPI } from "../../services/api";
import { useScan } from "../../context/ScanContext";
import { useAuth } from "../../context/AuthContext";

type Tab = "barcode" | "photo" | "manual";

export default function Scan() {
  const C = Colors[useColorScheme() ?? "light"];
  const { setResult } = useScan();
  const { user } = useAuth();

  const [tab,        setTab]        = useState<Tab>("barcode");
  const [barcode,    setBarcode]    = useState("");
  const [manualTxt,  setManualTxt]  = useState("");
  const [prodName,   setProdName]   = useState("");
  const [ocrText,    setOcrText]    = useState("");
  const [isReading,   setIsReading]   = useState(false); 
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [product,    setProduct]    = useState<any>(null);
  const [scanning,   setScanning]   = useState(false);

  const isScanningRef = useRef(false);

  const [permission, requestPermission] = useCameraPermissions();

  //Barcode via camera
  const openScanner = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Підказка", "На веб-версії введіть штрих-код вручну");
      return;
    }
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert("Немає доступу до камери");
        return;
      }
    }
    setScanning(true);
    isScanningRef.current = true;
  };

  const onBarcodeScanned = ({ data }: { data: string }) => {
    //Якщо замок закритий - ігноруємо всі наступні кадри
    if (!isScanningRef.current) return; 
    
    //Одразу синхронно закриваємо замок, щоб заблокувати камеру
    isScanningRef.current = false; 

    setScanning(false);
    setBarcode(data);
    lookupBarcode(data);
  };

  //Barcode lookup via Open Beauty Facts 
  const lookupBarcode = async (code: string) => {
    if (!code.trim()) return;
    setIsReading(true); // <--- ЗМІНЕНО ТУТ
    try {
      const { data } = await scanAPI.barcode(code.trim());
      setProduct(data);
      setManualTxt(data.ingredients_text || "");
      Alert.alert(
        "✅ Знайдено",
        `${data.name}${data.brand ? " — " + data.brand : ""}`
      );
    } catch (e: any) {
      if (e?.response?.status === 404) {
        Alert.alert(
          "Не знайдено",
          "Продукт відсутній у базі Open Beauty Facts.\nВведіть склад вручну."
        );
        setTab("manual");
      } else {
        Alert.alert("Помилка", "Перевірте підключення до інтернету");
      }
    } finally {
      setIsReading(false);
    }
  };

  //OCR  
  const pickAndRecognize = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality:    0.8,
      base64:     true,
    });

    if (res.canceled || !res.assets?.[0]) return;

    const asset  = res.assets[0];
    let   base64 = asset.base64;

    if (!base64) {
      Alert.alert("Помилка", "Не вдалося прочитати фото. Введіть склад вручну.");
      return;
    }

    // Прибираємо data URL prefix якщо є
    if (base64.includes(",")) {
      base64 = base64.split(",")[1];
    }

    console.log("[OCR] base64 довжина:", base64.length);
    setIsReading(true);

    try {
      const { data } = await api.post(
        "/scan/ocr",
        { image_base64: base64 },
        { headers: { "Content-Type": "application/json" } }
      );

      console.log("[OCR] Відповідь:", data);

      if (data.success && data.text?.trim()) {
        setOcrText(data.text);
        Alert.alert("✅ Текст розпізнано", "Перевірте та відредагуйте при потребі");
      } else {
        // Текст не знайдено — показуємо порожнє поле для ручного вводу
        setOcrText("");
        Alert.alert(
          "Текст не розпізнано",
          "OCR не зміг прочитати текст.\n\n" +
          "Поради:\n• Зробіть чіткіше фото\n• Хороше освітлення\n" +
          "• Тримайте телефон рівно\n\nАбо введіть склад вручну нижче.",
          [{ text: "Зрозуміло" }]
        );
      }
    } catch (e: any) {
      console.log("[OCR] Помилка:", e?.response?.status, e?.response?.data);

      const detail = e?.response?.data?.detail;
      let msg = "Перевірте підключення до сервера";

      if (typeof detail === "string") {
        msg = detail;
      } else if (Array.isArray(detail)) {
        msg = detail.map((d: any) => `${d.loc?.slice(-1)}: ${d.msg}`).join("\n");
      }

      Alert.alert("Помилка OCR", msg);
    } finally {
      setIsReading(false);
    }
  };

  //Analyze ingredients
  const analyze = async () => {
    const raw =
      tab === "manual" ? manualTxt :
      tab === "photo"  ? ocrText || manualTxt :
      manualTxt; //barcode – склад з Open Beauty Facts

    if (!raw.trim()) {
      Alert.alert(
        "Немає складу",
        "Відскануйте штрих-код, фото або введіть склад вручну"
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      //Перевіряємо, чи ми знаходимося на вкладці штрих-коду
      const isBarcodeTab = tab === "barcode";
      
      //Формуємо запит, суворо враховуючи поточну вкладку
      const { data } = await scanAPI.analyze({
        ingredients_raw: raw,
        product_name:    isBarcodeTab ? (product?.name || undefined) : (prodName || undefined),
        product_brand:   isBarcodeTab ? (product?.brand || undefined) : undefined,
        barcode:         isBarcodeTab ? (barcode || undefined) : undefined,
        scan_type:       tab, 
      });

      //Передаємо у результати правильний об'єкт продукту
      setResult({
        ...data,
        product: isBarcodeTab && product ? product : { name: prodName },
      });
      
      router.push("/(tabs)/results");
    } catch (e: any) {
      Alert.alert(
        "Помилка аналізу",
        e?.response?.data?.detail || "Перевірте підключення до сервера"
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const inp = [
    s.input,
    { backgroundColor: C.inputBg, borderColor: C.border, color: C.text },
  ];

  // Camera scanner view
  if (scanning) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center" }}>
        {/* Контейнер-обгортка для відцентрування на великих екранах */}
        <View style={{ flex: 1, width: "100%", maxWidth: 600 }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            onBarcodeScanned={onBarcodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"],
            }}
          />
          
          <View style={s.scanOverlay}>
            <View style={s.scanFrame} />
            <Text style={s.scanHint}>Наведіть на штрих-код</Text>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={() => setScanning(false)}
            >
              <Text style={s.cancelTxt}>Скасувати</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={s.scroll}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[s.title, { color: C.text }]}>Сканування засобу</Text>
      <Text style={[s.sub, { color: C.muted }]}>
        Знайдіть або введіть склад косметичного засобу
      </Text>

      {/* Tab switcher */}
      <View style={[s.tabs, { backgroundColor: C.inputBg }]}>
        {([
          { key: "barcode", label: "Штрих-код" },
          { key: "photo",   label: "Фото" },
          { key: "manual",  label: "Вручну" },
        ] as { key: Tab; label: string }[]).map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, tab === t.key && { backgroundColor: C.card }]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[s.tabTxt, { color: tab === t.key ? C.primary : C.muted }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/*  BARCODE TAB */}
      {tab === "barcode" && (
        <View style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.cardTitle, { color: C.text }]}>📦 Штрих-код</Text>
          <Text style={[s.cardSub, { color: C.muted }]}>
            Відскануйте камерою або введіть вручну
          </Text>

          {/* Camera scan button */}
          {Platform.OS !== "web" && (
            <TouchableOpacity
              style={[s.cameraBtn, { backgroundColor: C.primary }]}
              onPress={openScanner}
              activeOpacity={0.85}
            >
              <Text style={s.cameraBtnTxt}>📷  Сканувати камерою</Text>
            </TouchableOpacity>
          )}

          <Text style={[s.orLabel, { color: C.muted }]}>ввести вручну</Text>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              style={[inp, { flex: 1 }]}
              value={barcode}
              onChangeText={setBarcode}
              placeholder="3337875597913"
              placeholderTextColor={C.muted}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[s.findBtn, { backgroundColor: C.primary }]}
              onPress={() => lookupBarcode(barcode)}
              disabled={isReading}
            >
              {isReading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.findBtnTxt}>Знайти</Text>}
            </TouchableOpacity>
          </View>

          {product && (
            <View style={[s.foundBox, { backgroundColor: C.goodBg }]}>
              <Text style={[s.foundName, { color: C.good }]}>
                ✅ {product.name}
              </Text>
              {product.brand && (
                <Text style={[s.foundBrand, { color: C.muted }]}>
                  {product.brand}
                </Text>
              )}
              {manualTxt ? (
                <Text style={[s.foundIng, { color: C.muted }]}>
                  Знайдено {manualTxt.split(",").length} інгредієнтів
                </Text>
              ) : (
                <Text style={[s.foundIng, { color: C.caution }]}>
                  ⚠️ Склад не вказаний у базі – введіть вручну
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      {/* PHOTO TAB */}
      {tab === "photo" && (
        <View style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.cardTitle, { color: C.text }]}>📸 Фото етикетки</Text>
          <Text style={[s.cardSub, { color: C.muted }]}>
            Сфотографуйте або завантажте список інгредієнтів
          </Text>

          <TouchableOpacity
            style={[s.photoBtn, { borderColor: C.primary }]}
            onPress={pickAndRecognize}
            disabled={isReading}
            activeOpacity={0.85}
          >
            {isReading ? (
              <ActivityIndicator color={C.primary} />
            ) : (
              <>
                <Text style={s.photoIcon}>🖼️</Text>
                <Text style={[s.photoTxt, { color: C.primary }]}>
                  Вибрати фото з галереї
                </Text>
                <Text style={[s.photoHint, { color: C.muted }]}>
                  Розпізнавання через OCR.space
                </Text>
              </>
            )}
          </TouchableOpacity>

          {ocrText !== "" && (
            <>
              <Text style={[s.label, { color: C.muted }]}>
                Розпізнаний текст (відредагуте при потребі)
              </Text>
              <TextInput
                style={[inp, { height: 130, textAlignVertical: "top" }]}
                value={ocrText}
                onChangeText={setOcrText}
                multiline
                placeholder="Aqua, Glycerin, Niacinamide, ..."
                placeholderTextColor={C.muted}
              />
            </>
          )}
        </View>
      )}

      {/* MANUAL TAB */}
      {tab === "manual" && (
        <View style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[s.cardTitle, { color: C.text }]}>✏️ Ввести вручну</Text>
          <Text style={[s.cardSub, { color: C.muted }]}>
            Скопіюйте склад з упаковки або сайту
          </Text>

          <Text style={[s.label, { color: C.muted }]}>НАЗВА ЗАСОБУ</Text>
          <TextInput
            style={inp}
            value={prodName}
            onChangeText={setProdName}
            placeholder="CeraVe Moisturizing Cream"
            placeholderTextColor={C.muted}
          />

          <Text style={[s.label, { color: C.muted }]}>СКЛАД (INCI)</Text>
          <TextInput
            style={[inp, { height: 160, textAlignVertical: "top" }]}
            value={manualTxt}
            onChangeText={setManualTxt}
            multiline
            placeholder={
              "Aqua, Glycerin, Niacinamide, Ceramide NP,\n" +
              "Ceramide AP, Ceramide EOP, Carbomer, ..."
            }
            placeholderTextColor={C.muted}
          />
          <Text style={[s.hint, { color: C.muted }]}>
            * Інгредієнти розділені комами, у порядку спадання концентрації
          </Text>
        </View>
      )}

      {/* Analyze button */}
      <TouchableOpacity
        style={[
          s.analyzeBtn,
          { backgroundColor: C.primary },
          isAnalyzing && { opacity: 0.6 },
        ]}
        onPress={analyze}
        disabled={isReading || isAnalyzing} 
        activeOpacity={0.85}
      >
        {isAnalyzing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.analyzeBtnTxt}>🧬  Аналізувати склад</Text>
        )}
      </TouchableOpacity>

      <Text style={[s.powered, { color: C.muted }]}>
        Дані: Open Beauty Facts · OCR: OCR.space
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll:       { flexGrow: 1, padding: 20, paddingTop: 60, paddingBottom: 32, width: "100%", maxWidth: 600,  alignSelf: "center" },
  title:        { fontSize: 26, fontWeight: "800", marginBottom: 4 },
  sub:          { fontSize: 14, marginBottom: 20, lineHeight: 20 },
  tabs:         { flexDirection: "row", borderRadius: 10,
                  padding: 4, marginBottom: 16 },
  tab:          { flex: 1, paddingVertical: 10,
                  alignItems: "center", borderRadius: 8 },
  tabTxt:       { fontWeight: "700", fontSize: 13 },
  card:         { borderRadius: 16, padding: 16,
                  borderWidth: 1, marginBottom: 16 },
  cardTitle:    { fontSize: 16, fontWeight: "800", marginBottom: 4 },
  cardSub:      { fontSize: 13, marginBottom: 16, lineHeight: 18 },
  label:        { fontSize: 11, fontWeight: "700", letterSpacing: 1.2,
                  textTransform: "uppercase", marginBottom: 6, marginTop: 12 },
  input:        { borderRadius: 8, borderWidth: 1,
                  padding: 12, fontSize: 14, marginBottom: 4 },
  cameraBtn:    { borderRadius: 10, padding: 14,
                  alignItems: "center", marginBottom: 12 },
  cameraBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
  orLabel:      { textAlign: "center", fontSize: 12,
                  marginVertical: 10, fontWeight: "600" },
  findBtn:      { borderRadius: 8, paddingHorizontal: 16,
                  justifyContent: "center", height: 46 },
  findBtnTxt:   { color: "#fff", fontWeight: "700", fontSize: 13 },
  foundBox:     { borderRadius: 10, padding: 12, marginTop: 12 },
  foundName:    { fontWeight: "800", fontSize: 14, marginBottom: 2 },
  foundBrand:   { fontSize: 12, marginBottom: 4 },
  foundIng:     { fontSize: 12 },
  photoBtn:     { borderWidth: 1.5, borderStyle: "dashed",
                  borderRadius: 12, padding: 24,
                  alignItems: "center", gap: 6, marginBottom: 12 },
  photoIcon:    { fontSize: 32 },
  photoTxt:     { fontSize: 14, fontWeight: "700" },
  photoHint:    { fontSize: 12 },
  hint:         { fontSize: 12, marginTop: 4, fontStyle: "italic" },
  analyzeBtn:   { borderRadius: 12, padding: 16,
                  alignItems: "center", marginBottom: 12 },
  analyzeBtnTxt:{ color: "#fff", fontWeight: "700", fontSize: 15 },
  powered:      { textAlign: "center", fontSize: 11, marginTop: 4 },
  // Camera overlay
  scanOverlay:  { position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                  justifyContent: "center", alignItems: "center" },
  scanFrame:    { width: 250, height: 150, borderWidth: 2,
                  borderColor: "#fff", borderRadius: 12, marginBottom: 20 },
  scanHint:     { color: "#fff", fontSize: 16,
                  fontWeight: "700", marginBottom: 30 },
  cancelBtn:    { backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 10,
                  paddingHorizontal: 24, paddingVertical: 12 },
  cancelTxt:    { color: "#fff", fontWeight: "700", fontSize: 14 },
});