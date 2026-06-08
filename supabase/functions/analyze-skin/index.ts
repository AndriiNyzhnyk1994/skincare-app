import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// 1. Настройки CORS: "Фейс-контроль" для браузеров и телефонов
// Это нужно, чтобы мобильное приложение имело право обращаться к этому серверу.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Обработка предварительного запроса (браузеры всегда спрашивают "Можно ли?")
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 2. Получаем "посылку" от телефона (наша картинка в формате base64 и, возможно, текст)
    const { imageBase64, promptText } = await req.json()

    if (!imageBase64) {
      throw new Error("Не передано изображение для анализа")
    }

    // 3. ДОСТАЕМ КЛЮЧ ИЗ СЕЙФА! (Никаких .env файлов)
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) {
      throw new Error('Ключ Gemini не найден в секретах сервера')
    }

    // 4. Формируем запрос к Гуглу (Gemini 1.5 Flash - он быстрый и видит картинки)
    
const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`
    
    // Тот самый текст, который мы скажем нейросети.
    // Если приложение передало свой текст (promptText), используем его. 
    // Если нет - используем дефолтный.
const defaultPrompt = `Act as an elite cosmetic dermatologist. Analyze this facial image and return a JSON object.
CRITICAL MANDATE: All text values (global_skin_type, undertone, label, expert_opinion, category, purpose, summary, detected_features, recommendations, reason) MUST be written in fluent, professional, elite Ukrainian language. Do not mix English and Ukrainian words under any circumstances.

Include exactly these fields matching this schema:
- global_skin_type (e.g., 'комбінована', 'суха', 'жирна', 'нормальна')
- undertone (e.g., 'теплий', 'холодний', 'нейтральний')
- zones: object containing 'forehead', 't_zone', 'cheeks', and 'eyes_area'. Each must be an object:
  - label: string (e.g., "Чоло", "Т-Зона (ніс та підборіддя)", "Щоки та вилиці", "Зона навколо очей")
  - expert_opinion: string (detailed quadrant insight in Ukrainian)
  - metrics: object with integer scores (0-100) for hydration, sebum, and redness.
  - products: array of objects { brand_and_name: string, category: string, purpose: string }. Recommend only safe cosmetic brands available in Ukraine (e.g., La Roche-Posay, CeraVe, Bioderma, Vichy).
- final_review: object:
  - summary: string (overall professional verdict)
  - detected_features: array of strings (cosmetic observations like circles under eyes, flaking, couperose). If none, return empty array [].
  - recommendations: string (general guidance)
- safety: object { requires_specialist: boolean, reason: string | null }`;

    const finalPrompt = promptText || defaultPrompt;

    
    // 5. Отправляем курьера от Supabase к Google
    const geminiResponse = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: finalPrompt },
              {
                inline_data: {
                  mime_type: "image/jpeg", // Предполагаем, что шлем jpeg
                  data: imageBase64
                }
              }
            ]
          }
        ]
      })
    })

    // Ждем ответ от Google
    const geminiData = await geminiResponse.json()

    // 6. Упаковываем ответ Гугла и отправляем обратно на телефон!
    return new Response(
      JSON.stringify(geminiData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )

  } catch (error) {
    // Если на любом этапе (отсутствие картинки, сбой гугла) произошла ошибка:
    console.error("Ошибка в Edge Function:", error.message)
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
    )
  }
})