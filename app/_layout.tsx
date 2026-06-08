import '../global.css';
import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { supabase } from '../lib/supabase';
import { Appearance } from 'react-native';
import { ThemeProvider, DefaultTheme } from '@react-navigation/native';



export default function RootLayout() {
  const [session, setSession] = useState<any>(null);
  const [isReady, setIsReady] = useState(false); // Добавили флаг готовности Supabase

  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState(); // Добавили проверку готовности Роутера

  // Принудительно блокируем темную тему на уровне React Native
  // Примусово блокуємо темну тему
  useEffect(() => {
    Appearance.setColorScheme('light');

    // Додатковий контроль
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme === 'dark') {
        Appearance.setColorScheme('light');
      }
    });

    return () => subscription.remove();
  }, []);;

  useEffect(() => {
    // 1. Проверяем статус сессии при старте
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsReady(true); // Supabase закончил проверку!
    });

    // 2. Слушаем изменения (вход/выход)
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    // ЗАЩИТА 1: Ждем, пока роутер Expo будет готов к переходам
    if (!navigationState?.key) return;

    // ЗАЩИТА 2: Ждем, пока Supabase проверит кэш
    if (!isReady) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/login'); // Перекидываем на логин, если не вошел
    } else if (session && inAuthGroup) {
      router.replace('/'); // Пускаем в приложение, если вошел
    }
  }, [session, segments, isReady, navigationState]);

  return (
    <ThemeProvider value={DefaultTheme}>
      <Slot />
    </ThemeProvider>
  );
}