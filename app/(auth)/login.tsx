import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { router } from 'expo-router';


export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState(''); // Стейт для 8-значного кода
  const [loading, setLoading] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false); // Режим "Ожидание кода"

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);


  const signUp = async () => {
    if (!email || !password) return Alert.alert('Увага', 'Будь ласка, введіть email та пароль');
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      Alert.alert('Помилка реєстрації', error.message);
    } else {
      // Если ошибок нет, переключаем интерфейс на ввод кода
      setPendingVerification(true);
      Alert.alert("Код відправлено", "Перевірте вашу пошту та введіть 8-значний код.");
    }
    setLoading(false);
  };

  const verifyCode = async () => {
    if (!code) return Alert.alert('Увага', 'Будь ласка, введіть код');
    setLoading(true);

    // Метод для проверки OTP кода
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'signup',
    });

    if (error) {
      Alert.alert('Помилка перевірки', error.message);
    } else {
      Alert.alert('Успіх!', 'Ваш email підтверджено.');
      // После успеха supabase сам обновит сессию, и _layout.tsx перекинет нас на главный экран
    }
    setLoading(false);
  };

  const signIn = async () => {
    if (!email || !password) return Alert.alert('Увага', 'Будь ласка, введіть email та пароль');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert('Помилка входу', error.message);
    setLoading(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-1 justify-center px-6 pb-12">

          <View className="items-center mb-12">
            <Text className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">Skincare AI</Text>
            <Text className="text-slate-500 text-base text-center">
              {pendingVerification ? "Підтвердження email" : "Авторизуйтеся для доступу до бази"}
            </Text>
          </View>

          {/* Если ждем код, показываем только поле для кода */}
          {pendingVerification ? (
            <View className="mb-8">
              <TextInput
                className="bg-white p-5 rounded-2xl border border-slate-200 mb-4 text-center text-2xl tracking-widest text-slate-800 shadow-sm"
                placeholder="12345678"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                onChangeText={setCode}
                maxLength={8}
              />
              <TouchableOpacity
                className={`bg-blue-600 w-full py-4 rounded-2xl shadow-md flex-row justify-center items-center ${loading ? 'opacity-70' : ''}`}
                onPress={verifyCode}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="white" /> : <Text className="text-white text-lg font-bold tracking-wide">Підтвердити</Text>}
              </TouchableOpacity>

              <TouchableOpacity
                className="mt-6 items-center"
                onPress={() => setPendingVerification(false)}
              >
                <Text className="text-slate-500 font-medium">Повернутися назад</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Стандартные поля логина */
            <>
              <View className="mb-8">
                <TextInput
                  className={`bg-white p-5 rounded-2xl border ${emailFocused ? 'border-blue-500' : 'border-slate-200'} mb-4 text-base text-slate-800 shadow-sm`}
                  placeholder="Email"
                  placeholderTextColor="#94a3b8"
                  cursorColor="#2563eb"
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onFocus={() => setEmailFocused(true)}  // Включаем синюю рамку
                  onBlur={() => setEmailFocused(false)}   // Выключаем рамку при уходе
                />
                <TextInput
                  className={`bg-white p-5 rounded-2xl border ${passwordFocused ? 'border-blue-500' : 'border-slate-200'} text-base text-slate-800 shadow-sm`}
                  placeholder="Пароль"
                  placeholderTextColor="#94a3b8"
                  cursorColor="white"
                  secureTextEntry
                  onChangeText={setPassword}
                  onFocus={() => setPasswordFocused(true)} // Включаем синюю рамку
                  onBlur={() => setPasswordFocused(false)}  // Выключаем рамку при уходе
                />
              </View>

              <View>
                <TouchableOpacity
                  className={`bg-blue-600 w-full py-4 rounded-2xl shadow-md flex-row justify-center items-center mb-4 ${loading ? 'opacity-70' : ''}`}
                  onPress={signIn}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color="white" /> : <Text className="text-white text-lg font-bold tracking-wide">Увійти</Text>}
                </TouchableOpacity>

              
                {/* Кнопка перехода на экран регистрации */}
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                  <Text className="text-blue-600 text-center mt-4 text-lg font-medium">Немає аккаунта? Створити</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}