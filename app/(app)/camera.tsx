import { CameraView, useCameraPermissions } from 'expo-camera';
import { View, Text, TouchableOpacity, SafeAreaView, StyleSheet, Dimensions, ActivityIndicator } from 'react-native';
// ДОБАВИЛИ useLocalSearchParams
import { router, Stack, useLocalSearchParams } from 'expo-router'; 
import { useState, useRef } from 'react';

const { width } = Dimensions.get('window');

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);

  // ЛОВИМ ПАРАМЕТР ИЗ ГЛАВНОГО МЕНЮ
  const { useNanoBanana } = useLocalSearchParams<{ useNanoBanana?: string }>();

  const handleCapture = async () => {
    if (!cameraRef.current || isTakingPhoto) return;
    try {
      setIsTakingPhoto(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      console.log('Photo Captured:', photo?.uri);

      // ПЕРЕДАЕМ ПАРАМЕТР ДАЛЬШЕ В RESULTS
      setTimeout(() => {
        router.replace({ 
          pathname: '/results', 
          params: { 
            uri: photo?.uri, 
            useNanoBanana: useNanoBanana // <-- Вот это ключевое добавление
          } 
        });
      }, 800);
    } catch (e) {
      console.error(e);
      setIsTakingPhoto(false);
    }
  };

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 flex-col">
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-xl font-medium text-gray-900 mb-6 text-center">
            We need your permission to analyze your face
          </Text>
          <TouchableOpacity
            className="bg-blue-600 px-8 py-4 rounded-xl shadow-md w-full"
            onPress={requestPermission}
          >
            <Text className="text-white font-bold text-lg text-center">Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-black">
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFillObject}
          facing="front"
          autofocus="on"
          onCameraReady={() => setIsCameraReady(true)}
        >
          {/* Futuristic Scanner Overlay */}
          <View className="absolute inset-0 items-center justify-center pointer-events-none mt-[-80px]">
            <View className="bg-black/50 px-5 py-2.5 rounded-full border border-white/10 mb-8 pointer-events-auto">
              <Text className="text-sm font-medium text-white tracking-wide text-center">
                Помістіть обличчя в овал та переконайтеся у гарному освітленні
              </Text>
            </View>

            <View className="border-2 border-dashed border-cyan-400 rounded-[150px] w-[280px] h-[380px] shadow-[0_0_15px_rgba(34,211,238,0.6)] items-center justify-center relative">
              {isTakingPhoto && (
                <ActivityIndicator size="large" color="#22d3ee" />
              )}
            </View>
          </View>

          {/* Floating Back Arrow */}
          <SafeAreaView className="absolute top-12 left-0 w-full" pointerEvents="box-none">
            <View className="px-6 pt-4 items-start" pointerEvents="box-none">
              <TouchableOpacity
                className="bg-white/20 w-12 h-12 rounded-full flex-row items-center justify-center border border-white/30 z-50 backdrop-blur-md"
                onPress={() => router.back()}
              >
                <Text className="text-white text-3xl font-extrabold">←</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          {/* Clean Up Capture Button */}
          <SafeAreaView className="absolute bottom-12 w-full items-center pb-8" pointerEvents="box-none">
            <TouchableOpacity
              className="w-20 h-20 rounded-full bg-white/30 items-center justify-center active:scale-95 border border-white/50 backdrop-blur-md"
              onPress={handleCapture}
              disabled={isTakingPhoto}
            >
              <View className="w-16 h-16 rounded-full bg-white shadow-xl" />
            </TouchableOpacity>
          </SafeAreaView>
        </CameraView>
      </View>
    </>
  );
}