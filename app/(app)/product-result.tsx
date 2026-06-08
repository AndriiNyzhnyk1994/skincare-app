import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Image } from 'react-native';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { ProductData } from '../../services/barcodeService';

export default function ProductResultScreen() {
        const { productData } = useLocalSearchParams<{ productData: string }>();

        if (!productData) {
                return (
                        <SafeAreaView className="flex-1 bg-black justify-center items-center">
                                <Text className="text-white text-lg">Помилка завантаження даних</Text>
                                <TouchableOpacity onPress={() => router.back()} className="mt-4 bg-white px-6 py-2 rounded-full">
                                        <Text className="font-bold">Назад</Text>
                                </TouchableOpacity>
                        </SafeAreaView>
                );
        }

        const product: ProductData = JSON.parse(productData);

        return (
                <>
                        <Stack.Screen options={{ headerShown: false }} />
                        <SafeAreaView className="flex-1 bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50 pt-12">
                                <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false}>

                                        {/* Заголовок */}
                                        <View className="mb-6 mt-4 items-center">
                                                <Text className="text-[10px] uppercase tracking-[0.3em] text-gray-400 font-semibold mb-2">Картка продукту</Text>
                                                <Text className="text-3xl font-light text-gray-900 tracking-tight text-center px-4">
                                                        {product.product_name || 'Невідомий продукт'}
                                                </Text>
                                                {product.brands && (
                                                        <View className="bg-white/60 px-4 py-1.5 rounded-full border border-white/80 shadow-sm mt-3">
                                                                <Text className="text-xs text-gray-600 font-bold uppercase tracking-wider">{product.brands}</Text>
                                                        </View>
                                                )}
                                                {product.scanned_barcode && (
                                                        <Text className="text-[11px] text-gray-400 font-mono mt-2">
                                                                ID: {product.scanned_barcode}
                                                        </Text>
                                                )}
                                        </View>

                                        {/* Фото продукта */}
                                        <View className="items-center mb-8">
                                                <View className="w-48 h-48 bg-white rounded-3xl shadow-xl shadow-gray-200/50 items-center justify-center border border-white/60 overflow-hidden">
                                                        {product.image_url ? (
                                                                <Image
                                                                        source={{ uri: product.image_url }}
                                                                        className="w-full h-full"
                                                                        resizeMode="contain"
                                                                />
                                                        ) : (
                                                                <Text className="text-6xl">🧴</Text>
                                                        )}
                                                </View>
                                        </View>

                                        {/* Детальная информация */}
                                        <View className="bg-white/60 border border-white/60 p-6 rounded-3xl shadow-xl shadow-gray-200/40 backdrop-blur-md mb-6">
                                                <View className="flex-row items-center mb-4 pb-3 border-b border-gray-200/50">
                                                        <Text className="text-2xl mr-3">📋</Text>
                                                        <Text className="text-xl font-light text-gray-800 tracking-wide flex-1">Характеристики</Text>
                                                </View>

                                                <View className="mb-4">
                                                        <Text className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-1">Категорії</Text>
                                                        <Text className="text-sm text-gray-700 leading-relaxed font-light">
                                                                {product.categories || 'Не вказано'}
                                                        </Text>
                                                </View>

                                                <View className="flex-row justify-between mb-4">
                                                        <View className="flex-1 pr-2">
                                                                <Text className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-1">Об'єм / Вага</Text>
                                                                <Text className="text-sm text-gray-700 font-light">{product.quantity || '—'}</Text>
                                                        </View>
                                                        <View className="flex-1 pl-2">
                                                                <Text className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-1">Країна</Text>
                                                                <Text className="text-sm text-gray-700 font-light" numberOfLines={2}>{product.countries || '—'}</Text>
                                                        </View>
                                                </View>

                                                {product.pao && (
                                                        <View className="mt-2 bg-blue-50/50 border border-blue-100/50 p-3 rounded-2xl flex-row items-center">
                                                                <Text className="text-xl mr-2">⏳</Text>
                                                                <Text className="text-xs text-blue-800 font-medium flex-1">
                                                                        Термін придатності після відкриття (PAO): <Text className="font-bold">{product.pao}</Text>
                                                                </Text>
                                                        </View>
                                                )}
                                        </View>

                                        {/* Аллергены (если есть в базе) */}
                                        {product.allergens && (
                                                <View className="bg-rose-50/90 border border-rose-200 p-5 rounded-3xl shadow-sm mb-6 flex-row items-start">
                                                        <Text className="text-xl mr-3 mt-0.5">⚠️</Text>
                                                        <View className="flex-1">
                                                                <Text className="text-rose-900 font-bold text-xs uppercase tracking-wider mb-1">Потенційні алергени:</Text>
                                                                <Text className="text-rose-800 text-sm leading-relaxed font-light">
                                                                        {product.allergens}
                                                                </Text>
                                                        </View>
                                                </View>
                                        )}

                                        {/* Сертификаты / Маркировка */}
                                        {product.labels && (
                                                <View className="bg-white/60 border border-white/60 p-6 rounded-3xl shadow-xl shadow-gray-200/40 backdrop-blur-md mb-6">
                                                        <Text className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-2">Сертифікація та знаки</Text>
                                                        <Text className="text-sm text-emerald-700 font-medium leading-relaxed">
                                                                🌱 {product.labels}
                                                        </Text>
                                                </View>
                                        )}

                                        {/* Ингредиенты */}
                                        <View className="bg-slate-900/95 border border-slate-700 p-6 rounded-3xl shadow-2xl shadow-slate-900/20 mb-10 overflow-hidden backdrop-blur-lg">
                                                <Text className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold mb-4">Склад (INCI)</Text>

                                                {product.ingredients_text ? (
                                                        <>
                                                                <Text className="text-slate-300 text-sm leading-relaxed font-light italic mb-6">
                                                                        {product.ingredients_text}
                                                                </Text>
                                                                {/* КНОПКА: Якщо текст є, передаємо його в ШІ */}
                                                                <TouchableOpacity
                                                                        onPress={() => router.push({ pathname: '/scan-ingredients', params: { ingredientsText: product.ingredients_text } })}
                                                                        className="bg-purple-600/90 py-4 rounded-xl flex-row justify-center items-center shadow-lg border border-purple-500/50"
                                                                >
                                                                        <Text className="text-white font-bold tracking-wide">🧠 Аналіз складу через ШІ</Text>
                                                                </TouchableOpacity>
                                                        </>
                                                ) : (
                                                        <>
                                                                <Text className="text-slate-400 text-sm leading-relaxed font-light mb-6">
                                                                        На жаль, склад цього продукту ще не додано до бази OpenBeautyFacts.
                                                                </Text>
                                                                {/* КНОПКА: Якщо тексту немає, пропонуємо сфоткати */}
                                                                <TouchableOpacity
                                                                        onPress={() => router.push('/scan-ingredients')}
                                                                        className="bg-blue-600/90 py-4 rounded-xl flex-row justify-center items-center shadow-lg border border-blue-500/50"
                                                                >
                                                                        <Text className="text-white font-bold tracking-wide">📸 Сфотографувати для ШІ</Text>
                                                                </TouchableOpacity>
                                                        </>
                                                )}
                                        </View>

                                </ScrollView>

                                {/* Кнопка "На главную" */}
                                <View className="px-6 py-4 bg-white/50 border-t border-white/40 backdrop-blur-md pb-12">
                                        <TouchableOpacity
                                                className="bg-gray-900 w-full py-4 rounded-full shadow-xl items-center justify-center"
                                                onPress={() => router.replace('/')}
                                        >
                                                <Text className="text-white text-sm font-semibold tracking-widest uppercase">На головну</Text>
                                        </TouchableOpacity>
                                </View>
                        </SafeAreaView>
                </>
        );
}