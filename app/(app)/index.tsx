import { View, Text, TouchableOpacity, SafeAreaView, Switch } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';


export default function Home() {
  const [useNanoBanana, setUseNanoBanana] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const pickImage = async () => {
    // Запрашиваем разрешение на доступ к галерее
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      alert("Нам потрібен дозвіл на доступ до фото!");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, // Позволяет пользователю обрезать фото
      aspect: [3, 4],      // Удобный формат для портрета
      quality: 0.8,
    });

    if (!result.canceled) {
      // Переходим на результаты, передавая выбранное фото
      router.push({ pathname: '/results', params: { uri: result.assets[0].uri, useNanoBanana: String(useNanoBanana) } });
    }
  };

// Получаем данные юзера при загрузке экрана
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email ?? '');
      }
    };
    fetchUser();
  }, []);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Помилка виходу:", error.message);
    }
    // После signout, наш _layout.tsx (где мы слушаем authStateChange) 
    // сам поймет, что сессии больше нет, и перекинет юзера на логин!
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-1 px-6 pb-12 pt-8 justify-between">
        {/* Блок з Email та кнопкою Вийти */}
        <View className="flex-row justify-between items-center">
          {userEmail && (
            <Text className="text-slate-500 text-sm font-medium mr-4">{userEmail}</Text>
          )}
          <TouchableOpacity 
            onPress={handleSignOut}
            className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm active:bg-slate-50"
          >
            <Text className="text-slate-600 font-bold text-xs uppercase tracking-wider">Вийти</Text>
          </TouchableOpacity>
        </View>
        
        <View className="mt-8">
          <Text className="text-4xl font-extrabold text-gray-900 tracking-tight">AI Skincare</Text>
          <Text className="text-gray-500 mt-2 text-base">Твій персональний дерматолог у кишені</Text>
        </View>

        <View className="flex-1 justify-center mt-6">

          {/* Блок: Аналіз обличчя */}
          <View className="mb-10">
            <Text className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">Аналіз обличчя</Text>
            <View className="gap-y-4">
              <TouchableOpacity
                className="bg-blue-600 w-full py-4 rounded-2xl shadow-md flex-row justify-center items-center"
                onPress={() => router.push({ pathname: '/camera', params: { useNanoBanana: String(useNanoBanana) } })}
              >
                <Text className="text-white text-lg font-bold">📸 Сфотографувати лице</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="bg-white w-full py-4 rounded-2xl border border-gray-200 flex-row justify-center items-center shadow-sm"
                onPress={pickImage}
              >
                <Text className="text-gray-700 text-lg font-bold">🖼️ Обрати з галереї</Text>
              </TouchableOpacity>
            </View>

            {/* Тогл Преміум ШІ-Скан */}
            <View className="mt-6 bg-purple-50/50 p-4 rounded-2xl border border-purple-100 flex-row justify-between items-center">
              <View className="flex-1 pr-4">
                <Text className="text-gray-900 font-bold text-base">Преміум ШІ-Скан (Nano Banana)</Text>
                <Text className="text-purple-600 text-xs mt-1 font-medium bg-purple-100 self-start px-2 py-0.5 rounded-md">Платна функція 💎</Text>
                <Text className="text-gray-500 text-xs mt-1 leading-tight">Згенерувати персоналізований візуальний звіт</Text>
              </View>
              <Switch
                value={useNanoBanana}
                onValueChange={setUseNanoBanana}
                trackColor={{ false: '#d1d5db', true: '#a855f7' }}
                thumbColor={useNanoBanana ? '#ffffff' : '#f3f4f6'}
              />
            </View>
          </View>

          {/* Блок: Аналіз косметики */}
          <View className="gap-y-4">
            <TouchableOpacity
              className="bg-emerald-500 w-full py-4 rounded-2xl shadow-md flex-row justify-center items-center"
              onPress={() => router.push('/scan-product')}
            >
              <Text className="text-white text-lg font-bold">🔍 Сканувати штрихкод</Text>
            </TouchableOpacity>

            {/* НОВА КНОПКА */}
            <TouchableOpacity
              className="bg-purple-500 w-full py-4 rounded-2xl shadow-md flex-row justify-center items-center"
              onPress={() => router.push('/scan-ingredients')}
            >
              <Text className="text-white text-lg font-bold">🧪 Читати склад (AI)</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </SafeAreaView>
  );
}