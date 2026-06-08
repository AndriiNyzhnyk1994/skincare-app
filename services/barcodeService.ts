export interface ProductData {
  product_name?: string;
  brands?: string;
  ingredients_text?: string;
  image_url?: string;
  categories?: string;
  quantity?: string;

  // Новые расширенные поля
  countries?: string;
  labels?: string;
  pao?: string;
  allergens?: string;
  scanned_barcode?: string;
}

export interface ProductResponse {
  code: string;
  product?: any; // Используем any для гибкого парсинга вложенных полей
  status: string;
  status_verbose: string;
}

export const fetchProductByBarcode = async (barcode: string): Promise<ProductData | null> => {
  try {
    const response = await fetch(`https://world.openbeautyfacts.org/api/v3/product/${barcode}.json`);
    // ДОБАВЛЕНО: Если API возвращает 404, значит продукта просто нет в базе. Возвращаем null.
    if (response.status === 404) {
      console.log(`Продукт зі штрихкодом ${barcode} відсутній у базі OpenBeautyFacts.`);
      return null;
    }

    if (!response.ok) {
      throw new Error(`Network response was not ok: ${response.status}`);
    }

    const data: ProductResponse = await response.json();

    if (data.status !== 'success' || !data.product) {
      return null;
    }

    // Обрабатываем массивы тегов, если прямые строки пустые
    const formatTags = (tags: any) => Array.isArray(tags) ? tags.join(', ') : tags;

    return {
      product_name: data.product.product_name,
      brands: data.product.brands,
      ingredients_text: data.product.ingredients_text,
      image_url: data.product.image_url,
      categories: data.product.categories,
      quantity: data.product.quantity,

      // Маппинг новых полей
      countries: data.product.countries || formatTags(data.product.countries_tags),
      labels: data.product.labels || formatTags(data.product.labels_tags),
      pao: data.product.period_after_opening,
      allergens: data.product.allergens_from_ingredients || data.product.allergens,
      scanned_barcode: barcode,
    };
  } catch (error) {
    console.error('Error fetching product by barcode:', error);
    throw error;
  }
};