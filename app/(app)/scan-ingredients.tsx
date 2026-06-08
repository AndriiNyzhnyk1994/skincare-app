import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(API_KEY);

interface KeyIngredient {
  name: string;
  purpose: string;
  safety_score: number;
}

interface IngredientsAnalysis {
  product_type_guess: string;
  summary: string;
  key_ingredients: KeyIngredient[];
  has_allergens: boolean;
  verdict: string;
}

export default function ScanIngredientsScreen() {
  const { ingredientsText } = useLocalSearchParams<{ ingredientsText?: string }>();

  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<IngredientsAnalysis | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);

  // Якщо ми передали сюди готовий текст складу, запускаємо аналіз одразу!
  useEffect(() => {
    if (ingredientsText) {
      runAI('text', ingredientsText);
    }
  }, [ingredientsText]);

  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Увага', 'Потрібен дозвіл на використання камери.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0].uri) {
        setImageUri(result.assets[0].uri);
        const base64Data = await FileSystem.readAsStringAsync(result.assets[0].uri, { encoding: 'base64' });
        runAI('image', base64Data);
      }
    } catch (error) {
      Alert.alert('Помилка', 'Не вдалося відкрити камеру.');
    }
  };

  // Єдина функція для тексту та фото
  const runAI = async (type: 'text' | 'image', payload: string) => {
    setLoading(true);
    setAnalysis(null);

    try {
      const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite" });
      const promptSchema = `Act as an elite cosmetic chemist. Analyze the formulation and return ONLY a strict JSON object (no markdown, no backticks) exactly matching this schema:
      { 
        "product_type_guess": "string (guess what kind of product this is based on ingredients)", 
        "summary": "string (overall summary of the formulation)", 
        "key_ingredients": [
          { "name": "string", "purpose": "string", "safety_score": number (1-10) }
        ], 
        "has_allergens": boolean, 
        "verdict": "string (final short verdict)" 
      }. 
      All text values MUST be in Ukrainian.`;

      let responseText = "";

      if (type === 'image') {
        const imagePart = { inlineData: { data: payload, mimeType: "image/jpeg" } };
        const result = await model.generateContent([`Read the INCI ingredients from this image. ${promptSchema}`, imagePart]);
        responseText = result.response.text();
      } else {
        const result = await model.generateContent([`Here is the ingredients list: "${payload}". ${promptSchema}`]);
        responseText = result.response.text();
      }

      const cleanedJSON = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      setAnalysis(JSON.parse(cleanedJSON) as IngredientsAnalysis);

    } catch (error) {
      Alert.alert('Помилка аналізу', 'Не вдалося проаналізувати склад. Спробуйте ще раз.', [{ text: 'OK' }]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50 pt-12 justify-center items-center">
          <ActivityIndicator size="large" color="#a855f7" className="mb-6" />
          <Text className="text-xl font-light text-gray-800 tracking-wider mb-2">ШІ вивчає склад...</Text>
        </SafeAreaView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50 pt-12">
        <View className="flex-row items-center justify-between px-6 mb-4">
          <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-white/80 rounded-full items-center justify-center shadow-sm">
            <Text className="text-xl">←</Text>
          </TouchableOpacity>
          <Text className="text-sm uppercase tracking-widest text-gray-500 font-semibold">Розбір складу</Text>
          <View className="w-10" />
        </View>

        <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false}>

          {!analysis && !ingredientsText && (
            <View className="flex-1 justify-center items-center mt-20">
              <Text className="text-6xl mb-6">📸</Text>
              <Text className="text-2xl font-light text-gray-800 mb-4 text-center">ШІ-аналіз складу</Text>
              <Text className="text-gray-500 text-center px-4 leading-relaxed font-light mb-10">
                Сфотографуйте текст зі складом на баночці. Наш ШІ розбере всі інгредієнти.
              </Text>
              <TouchableOpacity onPress={takePhoto} className="bg-purple-600 w-full py-5 rounded-2xl shadow-lg items-center">
                <Text className="text-white text-lg font-bold">Зробити фото</Text>
              </TouchableOpacity>
            </View>
          )}

          {analysis && (
            <View className="pb-10 mt-4">
              <View className="items-center mb-8">
                <Text className="text-[10px] uppercase tracking-[0.3em] text-gray-400 font-semibold mb-2">Ймовірно, це</Text>
                <Text className="text-3xl font-light text-gray-900 tracking-tight text-center px-4">{analysis.product_type_guess}</Text>
              </View>

              <View className="bg-white/60 border border-white/60 p-6 rounded-3xl shadow-xl shadow-gray-200/40 mb-6">
                <Text className="text-sm text-gray-700 font-light italic">"{analysis.summary}"</Text>
              </View>

              {analysis.has_allergens && (
                <View className="bg-rose-50 border border-rose-200 p-5 rounded-3xl mb-6 flex-row items-center">
                  <Text className="text-xl mr-3">⚠️</Text>
                  <Text className="text-rose-900 font-medium text-sm flex-1">Виявлено потенційні алергени або подразники.</Text>
                </View>
              )}

              {analysis.key_ingredients.map((ing, idx) => (
                <View key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-3 flex-row items-center">
                  <View className={`w-10 h-10 rounded-full items-center justify-center mr-4 ${ing.safety_score >= 8 ? 'bg-emerald-100' : ing.safety_score >= 5 ? 'bg-amber-100' : 'bg-rose-100'}`}>
                    <Text className={`font-bold ${ing.safety_score >= 8 ? 'text-emerald-700' : ing.safety_score >= 5 ? 'text-amber-700' : 'text-rose-700'}`}>{ing.safety_score}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-900">{ing.name}</Text>
                    <Text className="text-xs text-gray-500 font-light">{ing.purpose}</Text>
                  </View>
                </View>
              ))}

              <View className="bg-slate-900 p-6 rounded-3xl mt-6 mb-10">
                <Text className="text-[10px] uppercase text-slate-400 font-bold mb-3">Вердикт ШІ</Text>
                <Text className="text-slate-300 text-sm font-light">{analysis.verdict}</Text>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </>
  );
}