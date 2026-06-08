import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { router, Stack } from 'expo-router';
import { fetchProductByBarcode } from '../../services/barcodeService';

export default function ScanProductScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const scanBuffer = useRef<string[]>([]);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View className="flex-1 justify-center items-center bg-black">
        <Text className="text-white mb-4">Потрібен доступ до камери</Text>
        <TouchableOpacity onPress={requestPermission} className="bg-emerald-500 px-6 py-3 rounded-full">
          <Text className="text-white font-bold">Надати доступ</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (scanned || loading) return;
    const rawBarcode = result.data.trim();

    if (rawBarcode.length < 8 || !/^\d+$/.test(rawBarcode)) return;

    scanBuffer.current.push(rawBarcode);
    if (scanBuffer.current.length > 3) scanBuffer.current.shift();

    const allMatch = scanBuffer.current.length === 3 && scanBuffer.current.every(code => code === rawBarcode);
    if (!allMatch) return;

    scanBuffer.current = [];
    setScanned(true);
    setLoading(true);

    try {
      const product = await fetchProductByBarcode(rawBarcode);
      if (product) {
        router.replace({ pathname: '/product-result', params: { productData: JSON.stringify(product) } });
      } else {
        Alert.alert(
          'Не знайдено',
          'Цього продукту немає в базі. Але ви можете сфотографувати текст складу (INCI).',
          [
            { text: 'Сфотографувати склад 📸', onPress: () => router.replace('/scan-ingredients') },
            { text: 'Сканувати інший', onPress: () => setScanned(false), style: 'cancel' }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Помилка', 'Не вдалося з\'єднатися з сервером.', [{ text: 'OK', onPress: () => setScanned(false) }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-black">
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 relative">

        {/* Камера больше не содержит дочерних элементов! */}
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a"] }}
        />

        {/* Оверлей теперь лежит ПОВЕРХ камеры */}
        <View style={StyleSheet.absoluteFillObject} className="z-10 pointer-events-none items-center justify-center">
          <View className="w-64 h-32 border-2 border-emerald-500 rounded-xl items-center justify-center bg-emerald-500/10">
            <View className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl" />
            <View className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-500 rounded-tr-xl" />
            <View className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-500 rounded-bl-xl" />
            <View className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-500 rounded-br-xl" />
            <Text className="text-white/70 text-sm mt-16 font-medium tracking-wider">Наведіть на штрихкод</Text>
          </View>
        </View>

        {loading && (
          <View style={StyleSheet.absoluteFillObject} className="z-20 bg-black/60 items-center justify-center">
            <ActivityIndicator size="large" color="#10b981" />
            <Text className="text-white mt-4 font-medium tracking-widest uppercase">Пошук у базі...</Text>
          </View>
        )}

        <TouchableOpacity onPress={() => router.back()} className="absolute top-12 left-6 w-12 h-12 bg-black/40 rounded-full items-center justify-center z-30">
          <Text className="text-white text-2xl">✕</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}