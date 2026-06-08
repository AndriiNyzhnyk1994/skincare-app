import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, ActivityIndicator, Linking, Image, Alert } from 'react-native';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../lib/supabase';





interface Product {
  brand_and_name: string;
  category: string;
  purpose: string;
}

interface ZoneAnalysis {
  label: string;
  expert_opinion: string;
  metrics: { hydration: number; sebum: number; redness: number };
  products: Product[];
}

interface SkinAnalysis {
  global_skin_type: string;
  undertone: string;
  zones: {
    forehead: ZoneAnalysis;
    t_zone: ZoneAnalysis;
    cheeks: ZoneAnalysis;
    eyes_area: ZoneAnalysis;
  };
  final_review: {
    summary: string;
    detected_features: string[];
    recommendations: string;
  };
  safety: { requires_specialist: boolean; reason: string | null };
}

export default function ResultsScreen() {
  const { uri, useNanoBanana } = useLocalSearchParams<{ uri: string, useNanoBanana?: string }>();
  const [analysis, setAnalysis] = useState<SkinAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [premiumImageBase64, setPremiumImageBase64] = useState<string | null>(null);
  const [premiumImageLoading, setPremiumImageLoading] = useState(false);
  const [premiumError, setPremiumError] = useState<string | null>(null);

  useEffect(() => {
    if (uri) {
      analyzeSkin(uri);
    } else {
      setError("No image provided. Please scan your face first.");
      setLoading(false);
    }
  }, [uri]);

  const saveScanToSupabase = async (parsedData: SkinAnalysis) => {
    try {
      // 1. Получаем текущего авторизованного пользователя
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("Помилка: Користувач не знайдений", userError);
        return;
      }

      // 2. Отправляем данные в нашу новую таблицу
      const { error: dbError } = await supabase
        .from('scan_results')
        .insert([
          {
            user_id: user.id,            // Подставляем реальный ID юзера
            analysis_data: parsedData    // Отправляем весь JSON с результатами
          }
        ]);

      if (dbError) {
        console.error("Помилка збереження в Supabase:", dbError.message);
      } else {
        console.log("✅ Результат успішно збережено в БД!");
      }
    } catch (err) {
      console.error("Критична помилка збереження:", err);
    }
  };

  const analyzeSkin = async (imageUri: string) => {
    setLoading(true);
    setPremiumError(null);
    setPremiumImageBase64(null);

    try {
      const base64Data = await FileSystem.readAsStringAsync(imageUri, { encoding: 'base64' });
      const isPremium = useNanoBanana === 'true';

      // 1. НАДІЙНИЙ ТЕКСТОВИЙ АНАЛІЗ ЧЕРЕЗ EDGE FUNCTION (ВИКЛЮЧНО УКРАЇНСЬКОЮ)
      const generateTextAnalysis = async () => {
        console.log("Відправляємо фото на наш безпечний сервер...");
        // Викликаємо функцію 'analyze-skin' у Supabase
        const { data, error } = await supabase.functions.invoke('analyze-skin', {
          body: { imageBase64: base64Data }
        });

        // 2. Проверяем, не сломался ли наш сервер или сам AI
        if (error) throw new Error(`Помилка сервера Supabase: ${error.message}`);
        if (data.error) throw new Error(`Помилка ШІ: ${JSON.stringify(data.error)}`);

        // 3. Достаем текст ответа. 
        // Поскольку Edge Function возвращает "сырой" ответ от Google, путь к тексту выглядит так:
        const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!responseText) throw new Error("Порожня відповідь від ШІ");

        const jsonStart = responseText.indexOf('{');
        const jsonEnd = responseText.lastIndexOf('}');
        if (jsonStart === -1 || jsonEnd === -1) throw new Error("Invalid JSON from AI");

        const cleanedJSON = responseText.substring(jsonStart, jsonEnd + 1);
        const rawParsed = JSON.parse(cleanedJSON);

        // АБСОЛЮТНИЙ ЗАХИСТ ВІД ПРОПУЩЕНИХ КЛЮЧІВ (Гібридне заповнення дефолтами)
        const parsedData: SkinAnalysis = {
          global_skin_type: rawParsed.global_skin_type || 'комбінована',
          undertone: rawParsed.undertone || 'нейтральний',
          zones: {
            forehead: {
              label: rawParsed.zones?.forehead?.label || "Чоло",
              expert_opinion: rawParsed.zones?.forehead?.expert_opinion || "Стан стабільний.",
              metrics: {
                hydration: rawParsed.zones?.forehead?.metrics?.hydration ?? 50,
                sebum: rawParsed.zones?.forehead?.metrics?.sebum ?? 50,
                redness: rawParsed.zones?.forehead?.metrics?.redness ?? 20,
              },
              products: rawParsed.zones?.forehead?.products || []
            },
            t_zone: {
              label: rawParsed.zones?.t_zone?.label || "Т-Зона (ніс та підборіддя)",
              expert_opinion: rawParsed.zones?.t_zone?.expert_opinion || "Потребує базового догляду.",
              metrics: {
                hydration: rawParsed.zones?.t_zone?.metrics?.hydration ?? 45,
                sebum: rawParsed.zones?.t_zone?.metrics?.sebum ?? 60,
                redness: rawParsed.zones?.t_zone?.metrics?.redness ?? 25,
              },
              products: rawParsed.zones?.t_zone?.products || []
            },
            cheeks: {
              label: rawParsed.zones?.cheeks?.label || "Щоки та вилиці",
              expert_opinion: rawParsed.zones?.cheeks?.expert_opinion || "Нормальний стан.",
              metrics: {
                hydration: rawParsed.zones?.cheeks?.metrics?.hydration ?? 55,
                sebum: rawParsed.zones?.cheeks?.metrics?.sebum ?? 40,
                redness: rawParsed.zones?.cheeks?.metrics?.redness ?? 15,
              },
              products: rawParsed.zones?.cheeks?.products || []
            },
            eyes_area: {
              label: rawParsed.zones?.eyes_area?.label || "Зона навколо очей",
              expert_opinion: rawParsed.zones?.eyes_area?.expert_opinion || "Потребує делікатного зволоження.",
              metrics: {
                hydration: rawParsed.zones?.eyes_area?.metrics?.hydration ?? 40,
                sebum: rawParsed.zones?.eyes_area?.metrics?.sebum ?? 20,
                redness: rawParsed.zones?.eyes_area?.metrics?.redness ?? 10,
              },
              products: rawParsed.zones?.eyes_area?.products || []
            }
          },
          final_review: {
            summary: rawParsed.final_review?.summary || "Аналіз завершено успішно.",
            detected_features: rawParsed.final_review?.detected_features || [],
            recommendations: rawParsed.final_review?.recommendations || "Дотримуйтесь базового догляду."
          },
          safety: {
            requires_specialist: !!rawParsed.safety?.requires_specialist,
            reason: rawParsed.safety?.reason || null
          }
        };

        setAnalysis(parsedData);
        await saveScanToSupabase(parsedData);
      };

      // Спочатку виконуємо медичний звіт
      await generateTextAnalysis();

      // 2. ПРЕМІУМ ГЕНЕРАЦІЯ ЗОБРАЖЕННЯ (Справжній Nano Banana / Gemini 2.5 Flash Image)
      // if (isPremium) {
      //   setPremiumImageLoading(true);
      //   try {
      //     const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";

      //     const imgResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${API_KEY}`, {
      //       method: 'POST',
      //       headers: { 'Content-Type': 'application/json' },
      //       body: JSON.stringify({
      //         contents: [{
      //           parts: [
      //             {
      //               text: "Create a standardized clinical skin analysis scan based on the provided portrait. Strictly follow these rules with zero artistic variation: 1. Composition: Strict frontal close-up (en face, head and neck only). Maintain the exact original facial proportions and angle. 2. Base Image: Render the face and skin in high-detail black and white (monochrome). Preserve exactly all original skin textures, pores, and micro-details without smoothing. 3. Zone Overlays: Apply clean, semi-transparent solid color masks directly onto the facial zones: Forehead (Blue), Cheeks (Amber), Eye area (Red), Nose and Chin (Green). 4. Background: Pure, flat white (#FFFFFF). 5. Constraints: Flat clinical lighting. No text, no UI labels, no arrows, no background elements. The result must be a purely objective, perfectly reproducible diagnostic overlay. Output ONLY the raw base64 string."
      //             },

      //             { inlineData: { mimeType: "image/jpeg", data: base64Data } }
      //           ]
      //         }]
      //       })
      //     });

      //     if (!imgResponse.ok) {
      //       const errText = await imgResponse.text();
      //       throw new Error(`API Error ${imgResponse.status}: ${errText}`);
      //     }

      //     const imgData = await imgResponse.json();
      //     const generatedPart = imgData.candidates?.[0]?.content?.parts?.[0];

      //     let generatedB64 = "";
      //     if (generatedPart?.inlineData?.data) {
      //       generatedB64 = generatedPart.inlineData.data;
      //     } else if (generatedPart?.text) {
      //       generatedB64 = generatedPart.text.replace(/```[a-z]*\n?/gi, '').replace(/```/g, '').trim();
      //     }

      //     if (generatedB64 && generatedB64.length > 100) {
      //       setPremiumImageBase64(`data:image/jpeg;base64,${generatedB64}`);
      //     } else {
      //       throw new Error("Отримано пусту відповідь від моделі");
      //     }
      //   } catch (err) {
      //     console.error("Nano Banana Generation Error:", err);
      //     setPremiumError("Не вдалося згенерувати преміум ШІ-скан обличчя.");
      //   } finally {
      //     setPremiumImageLoading(false);
      //   }
      // }

      // ВАЖНО: Вот эти строки потерялись при копировании!
    } catch (err: any) {
      console.error("Global Analysis Error:", err);
      setError("Не вдалося виконати аналіз шкіри. Будь ласка, спробуйте зробити інше фото.");
    } finally {
      try { await FileSystem.deleteAsync(imageUri, { idempotent: true }); } catch (e) { }
      setLoading(false);
    }
  };

  // КРАСИВІ ІКОНКИ КАТЕГОРІЙ КОСМЕТИКИ (Повний набір)
  const getProductIcon = (category?: string) => {
    if (!category) return '✨';
    const cat = category.toLowerCase();
    if (cat.includes('очищення') || cat.includes('вмивання') || cat.includes('гель') || cat.includes('пінка')) return '🫧';
    if (cat.includes('сироватка') || cat.includes('кислот') || cat.includes('актив') || cat.includes('тонік') || cat.includes('пілінг')) return '🧪';
    if (cat.includes('зволоження') || cat.includes('крем') || cat.includes('флюїд') || cat.includes('емульсія')) return '💧';
    if (cat.includes('сонцезахист') || cat.includes('spf') || cat.includes('сонц')) return '☀️';
    if (cat.includes('маска')) return '🎭';
    if (cat.includes('очі') || cat.includes('навколо очей')) return '👁️';
    return '✨';
  };

  const getUndertonePosition = (undertone?: string) => {
    if (!undertone) return '50%';
    const lower = undertone.toLowerCase();
    if (lower.includes('холод')) return '16%';
    if (lower.includes('тепл')) return '84%';
    return '50%';
  };

  const saveBase64ToTempFile = async (base64DataUri: string, filename: string) => {
    const base64Code = base64DataUri.replace(/^data:image\/\w+;base64,/, '');
    const fileUri = FileSystem.cacheDirectory + filename;
    await FileSystem.writeAsStringAsync(fileUri, base64Code, { encoding: FileSystem.EncodingType.Base64 });
    return fileUri;
  };

  const handleDownload = async () => {
    if (!premiumImageBase64) return;
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Помилка', 'Надайте доступ до галереї.'); return; }
      const fileUri = await saveBase64ToTempFile(premiumImageBase64, 'premium-scan.jpg');
      await MediaLibrary.saveToLibraryAsync(fileUri);
      Alert.alert('Успіх', 'Зображення збережено до вашої галереї! 🎉');
    } catch (e) { Alert.alert('Помилка', 'Не вдалося зберегти зображення.'); }
  };

  const handleShare = async () => {
    if (!premiumImageBase64) return;
    try {
      if (!(await Sharing.isAvailableAsync())) { Alert.alert('Помилка', 'Шеринг недоступний.'); return; }
      const fileUri = await saveBase64ToTempFile(premiumImageBase64, 'premium-scan-share.jpg');
      await Sharing.shareAsync(fileUri, { dialogTitle: 'Мій Преміум ШІ-Скан 💎' });
    } catch (e) { Alert.alert('Помилка', 'Не вдалося поширити зображення.'); }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 pt-12 justify-center items-center">
        <ActivityIndicator size="large" color="#3b82f6" className="mb-6" />
        <Text className="text-xl font-light text-gray-800 tracking-wider mb-2">Професійний ШІ-аналіз...</Text>
        <Text className="text-gray-400 text-center font-light px-6">Досліджуємо зони обличчя та формуємо клінічний звіт.</Text>
      </SafeAreaView>
    );
  }

  if (error || !analysis) {
    return (
      <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 pt-12 justify-center items-center px-6">
        <Text className="text-lg text-center text-gray-600 mb-8 px-4 leading-relaxed">{error}</Text>
        <TouchableOpacity className="bg-slate-900 py-4 px-8 rounded-2xl shadow-lg" onPress={() => router.replace('/')}>
          <Text className="text-white font-bold tracking-wide">Повернутися назад</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const ProgressBar = ({ label, value = 0, colorClass }: { label: string, value?: number, colorClass: string }) => (
    <View className="mb-4">
      <View className="flex-row justify-between mb-1 items-center">
        <Text className="text-gray-500 font-medium tracking-wide uppercase text-[9px]">{label}</Text>
        <Text className="text-gray-800 font-medium text-xs">{value}%</Text>
      </View>
      <View className="w-full h-1.5 bg-black/5 rounded-full overflow-hidden border border-white/20 shadow-inner">
        <View className={`h-full ${colorClass} rounded-full`} style={{ width: `${value}%` }} />
      </View>
    </View>
  );

  const ZoneCard = ({ zone, icon }: { zone?: ZoneAnalysis, icon: string }) => {
    if (!zone || !zone.metrics) return null;
    return (
      <View className="bg-white/60 border border-white/60 p-6 rounded-3xl shadow-xl shadow-gray-200/40 backdrop-blur-md mb-6 overflow-hidden">
        <View className="flex-row items-center mb-4 pb-3 border-b border-gray-200/50">
          <Text className="text-2xl mr-3">{icon}</Text>
          <Text className="text-xl font-light text-gray-800 tracking-wide flex-1">{zone.label}</Text>
        </View>
        <Text className="text-sm text-gray-700 leading-relaxed mb-6 font-light italic">"{zone.expert_opinion}"</Text>
        <ProgressBar label="Гідратація" value={zone.metrics.hydration} colorClass="bg-blue-400" />
        <ProgressBar label="Себум" value={zone.metrics.sebum} colorClass="bg-emerald-400" />
        <ProgressBar label="Почервоніння" value={zone.metrics.redness} colorClass="bg-rose-400" />

        {zone.products && zone.products.length > 0 && (
          <>
            <Text className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-3 mt-4">Рекомендовані засоби</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row -mx-2 px-2 pb-2">
              {zone.products.map((product, idx) => (
                <View key={idx} className="w-48 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mr-4 flex-col justify-between">
                  <View>
                    <View className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center mb-3">
                      <Text className="text-xl">{getProductIcon(product.category)}</Text>
                    </View>
                    <Text className="text-sm font-bold text-gray-900 mb-1" numberOfLines={2}>{product.brand_and_name}</Text>
                    <Text className="text-xs text-blue-600 font-semibold mb-2">{product.category}</Text>
                    <Text className="text-xs text-gray-500 leading-relaxed" numberOfLines={3}>{product.purpose}</Text>
                  </View>
                  <View className="mt-4 pt-3 border-t border-gray-100">
                    <TouchableOpacity
                      className="w-full bg-blue-500 rounded-lg py-2 items-center justify-center shadow-sm"
                      onPress={() => Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(product.brand_and_name + ' купити Україна')}`)}
                    >
                      <Text className="text-[10px] font-bold text-white uppercase tracking-wider">Знайти в Google 🔍</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </>
        )}
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50 pt-12">
        <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false}>

          {/* ПОКАЗ ПРЕМИУМ КАРТИНКИ (Строго когда сгенерировано) */}
          {premiumImageBase64 && (
            <View className="mb-6 mt-2 items-center w-full">
              <View className="w-full bg-slate-900 rounded-3xl overflow-hidden border-2 border-purple-500/30 shadow-2xl shadow-purple-500/20">
                <Image source={{ uri: premiumImageBase64 }} className="w-full h-80 bg-slate-800" resizeMode="cover" />
                <View className="p-4 bg-slate-900/95 flex-row justify-between items-center backdrop-blur-md">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-purple-400 font-bold tracking-widest text-xs uppercase">Преміум ШІ-Скан</Text>
                    <Text className="text-white">💎</Text>
                  </View>
                  <View className="flex-row gap-x-3">
                    <TouchableOpacity onPress={handleDownload} className="bg-slate-800 p-2 rounded-full border border-slate-700">
                      <Text className="text-white text-lg">💾</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleShare} className="bg-purple-600/80 p-2 rounded-full border border-purple-500">
                      <Text className="text-white text-lg">📤</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* ЛОАДЕР ДЛЯ КАРТИНКИ */}
          {premiumImageLoading && (
            <View className="mb-6 mt-2 items-center w-full">
              <View className="w-full h-80 bg-slate-900/5 rounded-3xl overflow-hidden justify-center items-center border border-dashed border-purple-300">
                <ActivityIndicator size="large" color="#a855f7" />
                <Text className="mt-4 text-purple-600 font-medium text-xs tracking-wider uppercase">Генерація преміум скану...</Text>
              </View>
            </View>
          )}

          {/* ОШИБКА ПРЕМИУМА */}
          {premiumError && (
            <View className="mb-6 mt-2 bg-amber-50 border border-amber-200 rounded-3xl p-4 flex-row items-center">
              <Text className="text-xl mr-3">⚠️</Text>
              <Text className="text-amber-900 font-medium flex-1 text-xs leading-relaxed">{premiumError}</Text>
            </View>
          )}

          {/* МЕДИЦИНСКОЕ ПРЕДУПРЕЖДЕНИЕ */}
          {analysis.safety?.requires_specialist && (
            <View className="bg-red-50/90 border border-red-200 p-5 rounded-3xl shadow-sm mb-6 mt-2 flex-row items-center">
              <Text className="text-xl mr-3">⚠️</Text>
              <Text className="text-red-900 font-medium flex-1 text-sm leading-relaxed">{analysis.safety.reason}</Text>
            </View>
          )}

          {/* ТИП КОЖИ */}
          <View className="mb-8 mt-6 items-center">
            <Text className="text-[10px] uppercase tracking-[0.3em] text-gray-400 font-semibold mb-2">Зоновий аналіз</Text>
            <Text className="text-4xl font-light text-gray-900 tracking-tight capitalize mb-6 text-center">
              {analysis.global_skin_type} Шкіра
            </Text>
            <View className="items-center w-full max-w-[240px]">
              <View className="bg-white/60 px-4 py-1.5 rounded-full border border-white/80 shadow-sm mb-3">
                <Text className="text-[10px] text-gray-600 font-bold uppercase tracking-wider">Підтон: {analysis.undertone}</Text>
              </View>
              <View className="w-full h-1.5 rounded-full flex-row overflow-hidden relative shadow-inner border border-gray-200/50">
                <View className="flex-1 bg-blue-300" /><View className="flex-1 bg-teal-200" /><View className="flex-1 bg-amber-200" /><View className="flex-1 bg-orange-300" />
                <View className="absolute top-0 bottom-0 w-1.5 bg-white border border-gray-400 rounded-full shadow-sm" style={{ left: getUndertonePosition(analysis.undertone), marginLeft: -3 }} />
              </View>
              <View className="w-full flex-row justify-between mt-2 px-1">
                <Text className="text-[9px] text-gray-400 uppercase tracking-widest font-medium">Холод</Text>
                <Text className="text-[9px] text-gray-400 uppercase tracking-widest font-medium">Тепло</Text>
              </View>
            </View>
          </View>

          {/* КАРТОЧКИ ЗОН */}
          <ZoneCard zone={analysis.zones?.forehead} icon="📍" />
          <ZoneCard zone={analysis.zones?.t_zone} icon="👃" />
          <ZoneCard zone={analysis.zones?.cheeks} icon="😊" />
          <ZoneCard zone={analysis.zones?.eyes_area} icon="👁️" />

          {/* ФИНАЛЬНЫЙ СВОДНЫЙ ОТЧЕТ */}
          <View className="bg-slate-900/95 border border-slate-700 p-6 rounded-3xl shadow-2xl shadow-slate-900/20 mb-10 overflow-hidden backdrop-blur-lg">
            <Text className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold mb-4">Фінальний огляд</Text>
            <Text className="text-white text-base leading-relaxed mb-6 font-light">{analysis.final_review?.summary}</Text>

            {analysis.final_review?.detected_features && analysis.final_review.detected_features.length > 0 && (
              <View className="mb-6">
                <Text className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-3">Виявлені особливості</Text>
                {analysis.final_review.detected_features.map((feature, idx) => (
                  <View key={idx} className="flex-row items-start mb-3">
                    <Text className="text-amber-400 mr-3 mt-0.5">•</Text>
                    <Text className="text-slate-300 text-sm flex-1 leading-relaxed">{feature}</Text>
                  </View>
                ))}
              </View>
            )}

            <View className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/50">
              <Text className="text-[10px] uppercase tracking-[0.2em] text-blue-400 font-bold mb-3">Загальні рекомендації</Text>
              <Text className="text-slate-300 text-sm leading-relaxed">{analysis.final_review?.recommendations}</Text>
            </View>
          </View>
        </ScrollView>

        <View className="px-6 py-4 bg-white/50 border-t border-white/40 backdrop-blur-md pb-12">
          <TouchableOpacity className="bg-gray-900 w-full py-4 rounded-full shadow-xl items-center justify-center" onPress={() => router.replace('/')}>
            <Text className="text-white text-sm font-semibold tracking-widest uppercase">Готово</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </>
  );
}