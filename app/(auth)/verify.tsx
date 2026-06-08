import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router'; // <-- Добавили useLocalSearchParams
import { supabase } from '../../lib/supabase';

export default function VerifyScreen() {
  // Вытягиваем email, который мы передали с экрана регистрации
  const { email } = useLocalSearchParams<{ email: string }>();
  
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (!code) return Alert.alert('Помилка', 'Введіть код');
    if (!email) return Alert.alert('Помилка', 'Email не знайдено, спробуйте ще раз'); // Защита от ошибок
    
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email, // <-- Используем полученный email
      token: code,
      type: 'signup',
    });

    if (error) {
      Alert.alert('Помилка перевірки', error.message);
    } else {
      Alert.alert('Успіх!', 'Ваш email підтверджено.');
    }
    setLoading(false);
  };

  return (
    <View className="flex-1 bg-white p-6 justify-center">
      <Text className="text-3xl font-extrabold text-slate-900 mb-2">Підтвердження</Text>
      
      {/* Красиво выводим email прямо в тексте */}
      <Text className="text-slate-500 text-base mb-8">
        Введіть 8-значний код, який ми відправили на <Text className="font-bold text-slate-700">{email}</Text>
      </Text>
      
      <TextInput 
        placeholder="12345678" 
        className="bg-slate-50 border border-slate-200 p-4 rounded-2xl mb-8 text-center text-3xl tracking-widest text-slate-800" 
        onChangeText={setCode} 
        keyboardType="number-pad"
        maxLength={8}
      />

      <TouchableOpacity 
        className={`bg-blue-600 p-4 rounded-2xl shadow-md flex-row justify-center ${loading ? 'opacity-70' : ''}`} 
        onPress={handleVerify} 
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="white"/> : <Text className="text-white text-lg font-bold">Підтвердити код</Text>}
      </TouchableOpacity>

      <TouchableOpacity className="mt-8" onPress={() => router.replace('/(auth)/login')}>
        <Text className="text-slate-500 text-center font-medium">Повернутися до входу</Text>
      </TouchableOpacity>
    </View>
  );
}