import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (password !== confirmPassword) return Alert.alert('Помилка', 'Паролі не співпадають');
    
    setLoading(true);
    // 1. Регистрация в Auth
    const { data, error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: { data: { full_name: fullName, age: parseInt(age) } } // Сохраняем метаданные
    });

    if (error) Alert.alert('Помилка', error.message);
    else {
      Alert.alert("Успіх", "Код підтвердження відправлено на вашу пошту");
      // Перенаправляем на экран ввода кода (можно сделать отдельный, либо оставить логику подтверждения)
      router.push({ pathname: '/(auth)/verify', params: { email: email } }); 
    }
    setLoading(false);
  };

  return (
    <View className="flex-1 bg-white p-6 justify-center">
      <Text className="text-3xl font-bold mb-6">Створити аккаунт</Text>
      
      <TextInput placeholder="Ім'я" className="border p-4 rounded-xl mb-4" onChangeText={setFullName} />
      <TextInput placeholder="Email" className="border p-4 rounded-xl mb-4" onChangeText={setEmail} autoCapitalize="none" />
      <TextInput placeholder="Вік" className="border p-4 rounded-xl mb-4" keyboardType="number-pad" onChangeText={setAge} />
      <TextInput placeholder="Пароль" className="border p-4 rounded-xl mb-4" secureTextEntry onChangeText={setPassword} />
      <TextInput placeholder="Повторіть пароль" className="border p-4 rounded-xl mb-4" secureTextEntry onChangeText={setConfirmPassword} />

      <TouchableOpacity className="bg-blue-600 p-4 rounded-xl" onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="white"/> : <Text className="text-white text-center font-bold">Зареєструватися</Text>}
      </TouchableOpacity>
    </View>
  );
}