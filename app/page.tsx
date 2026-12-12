'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface WilayaItem {
  code: string;
  ar: string;
  en: string;
  home: number;
  desk: number;
  communes: string[];
}

export const WILAYAS_58: WilayaItem[] = [
  { code: "01", ar: "أدرار", en: "Adrar", home: 1200, desk: 800, communes: ["أدرار", "رقان", "تيميمون", "أولف", "زاوية كنتة", "أوقروت", "برج باجي مختار"] },
  { code: "02", ar: "الشلف", en: "Chlef", home: 750, desk: 450, communes: ["الشلف", "تنس", "أبو الحسن", "وادي الفضة", "بوقادير", "الزبوجة", "الكريمية", "تاوقريت"] },
  { code: "03", ar: "الأغواط", en: "Laghouat", home: 900, desk: 550, communes: ["الأغواط", "آفلو", "قصر الحيران", "بريدة", "سيدي مخلوف", "الحويطة"] },
  { code: "04", ar: "أم البواقي", en: "Oum El Bouaghi", home: 750, desk: 450, communes: ["أم البواقي", "عين البيضاء", "عين مليلة", "مسكيانة", "عين فكرون", "سيقوس"] },
  { code: "05", ar: "باتنة", en: "Batna", home: 750, desk: 450, communes: ["باتنة", "بريكة", "أريس", "مروانة", "عين التوتة", "تازولت", "نقاوس"] },
  { code: "06", ar: "بجاية", en: "Béjaïa", home: 750, desk: 450, communes: ["بجاية", "أقبو", "سيدي عيش", "خراطة", "تازملت", "أميزور", "إغيل علي"] },
  { code: "07", ar: "بسكرة", en: "Biskra", home: 850, desk: 500, communes: ["بسكرة", "طولقة", "سيدي عقبة", "أولاد جلال", "سيدي خالد", "القنطرة", "زريبة الوادي"] },
  { code: "08", ar: "بشار", en: "Béchar", home: 1150, desk: 750, communes: ["بشار", "القنادسة", "العبادلة", "تاغيت", "بني ونيف", "لحمر"] },
  { code: "09", ar: "البليدة", en: "Blida", home: 600, desk: 350, communes: ["البليدة", "بوفاريك", "موزاية", "الأربعاء", "وادي العلايق", "بوقرة", "العفرون"] },
  { code: "10", ar: "البويرة", en: "Bouïra", home: 700, desk: 450, communes: ["البويرة", "الأخضرية", "سور الغزلان", "مشدالة", "عين بسام", "برج أوخريص"] },
  { code: "11", ar: "تمنراست", en: "Tamanrasset", home: 1400, desk: 950, communes: ["تمنراست", "عين صالح", "إينغر", "تازروك", "أبلسة"] },
  { code: "12", ar: "تبسة", en: "Tébessa", home: 850, desk: 500, communes: ["تبسة", "الشريعة", "الونزة", "بئر العاتر", "العقلة", "مرسط"] },
  { code: "13", ar: "تلمسان", en: "Tlemcen", home: 750, desk: 450, communes: ["تلمسان", "مغنية", "الغزوات", "سبدو", "رمشي", "ندرومة", "الحناية"] },
  { code: "14", ar: "تيارت", en: "Tiaret", home: 750, desk: 450, communes: ["تيارت", "السوقر", "قصر الشلالة", "مهدية", "فرندة", "رحوية"] },
  { code: "15", ar: "تيزي وزو", en: "Tizi Ouzou", home: 700, desk: 450, communes: ["تيزي وزو", "عزازقة", "ذراع الميزان", "تيغزيرت", "الأربعاء ناث إيراثن", "بوغني", "مقلع"] },
  { code: "16", ar: "الجزائر", en: "Algiers", home: 500, desk: 300, communes: ["الجزائر الوسطى", "باب الوادي", "الحراش", "الدار البيضاء", "بئر مراد رايس", "الشراقة", "رويبة", "زرالدة", "بوزريعة"] },
  { code: "17", ar: "الجلفة", en: "Djelfa", home: 850, desk: 500, communes: ["الجلفة", "مسعد", "عين وسارة", "حاسي بحبح", "فيض البطمة", "دار الشيوخ"] },
  { code: "18", ar: "جيجل", en: "Jijel", home: 750, desk: 450, communes: ["جيجل", "الطاهير", "الميلية", "زيامة منصورية", "الشقفة", "سيدي معروف"] },
  { code: "19", ar: "سطيف", en: "Sétif", home: 700, desk: 450, communes: ["سطيف", "العلمة", "عين ولمان", "بوقاعة", "صالح باي", "بني عزيز", "عموشة"] },
  { code: "20", ar: "سعيدة", en: "Saïda", home: 800, desk: 500, communes: ["سعيدة", "الحساسنة", "يوب", "عين السخونة", "سيدي بوبكر"] },
  { code: "21", ar: "سكيكدة", en: "Skikda", home: 750, desk: 450, communes: ["سكيكدة", "عزابة", "القل", "تمالوس", "الحروش", "رمضان جمال"] },
  { code: "22", ar: "سيدي بلعباس", en: "Sidi Bel Abbès", home: 750, desk: 450, communes: ["سيدي بلعباس", "تلاغ", "بن باديس", "سفيزف", "مرحوم", "رأس الماء"] },
  { code: "23", ar: "عنابة", en: "Annaba", home: 750, desk: 450, communes: ["عنابة", "الحجار", "البوني", "برحال", "شطايبي", "عين الباردة"] },
  { code: "24", ar: "قالمة", en: "Guelma", home: 750, desk: 450, communes: ["قالمة", "وادي الزناتي", "بوشقوف", "هيليوبوليس", "قلعة بوصبع", "حمام دباغ"] },
  { code: "25", ar: "قسنطينة", en: "Constantine", home: 700, desk: 450, communes: ["قسنطينة", "الخروب", "حامة بوزيان", "عين السمارة", "ديدوش مراد", "زيغود يوسف"] },
  { code: "26", ar: "المدية", en: "Médéa", home: 700, desk: 450, communes: ["المدية", "البرواقية", "قصر البخاري", "بني سليمان", "تابلاط", "عزيز"] },
  { code: "27", ar: "مستغانم", en: "Mostaganem", home: 750, desk: 450, communes: ["مستغانم", "ماسرة", "سيدي علي", "عين تادلس", "حاسي ماماش", "عشعاشة"] },
  { code: "28", ar: "المسيلة", en: "M'Sila", home: 800, desk: 500, communes: ["المسيلة", "بوسعادة", "سيدي عيسى", "مقرة", "حمام الضلعة", "عين الملح"] },
  { code: "29", ar: "معسكر", en: "Mascara", home: 750, desk: 450, communes: ["معسكر", "المحمدية", "سيق", "تيغنيف", "غريس", "وادي الأبطال"] },
  { code: "30", ar: "ورقلة", en: "Ouargla", home: 1050, desk: 650, communes: ["ورقلة", "حاسي مسعود", "تقرت", "تماسين", "الطيبات", "البرمة"] },
  { code: "31", ar: "وهران", en: "Oran", home: 650, desk: 400, communes: ["وهران", "بئر الجير", "السانيا", "أرزيو", "عين الترك", "قديل", "بطيوة"] },
  { code: "32", ar: "البيض", en: "El Bayadh", home: 1050, desk: 650, communes: ["البيض", "الأبيض سيدي الشيخ", "بريزينة", "بوقطب", "الرقاصة"] },
  { code: "33", ar: "إليزي", en: "Illizi", home: 1450, desk: 950, communes: ["إليزي", "جانت", "إن أمناس", "برج عمر إدريس"] },
  { code: "34", ar: "برج بوعريريج", en: "Bordj Bou Arréridj", home: 700, desk: 450, communes: ["برج بوعريريج", "رأس الوادي", "المنصورة", "مجانة", "بئر قاصد علي", "الجعافرة"] },
  { code: "35", ar: "بومرداس", en: "Boumerdès", home: 650, desk: 400, communes: ["بومرداس", "الثنية", "برج منايل", "دلس", "خميستي", "بودواو", "يسر"] },
  { code: "36", ar: "الطارف", en: "El Tarf", home: 800, desk: 500, communes: ["الطارف", "القالة", "البسباس", "بن مهيدي", "بوثلجة", "الذرعان"] },
  { code: "37", ar: "تندوف", en: "Tindouf", home: 1400, desk: 900, communes: ["تندوف", "أم العسل"] },
  { code: "38", ar: "تيسمسيلت", en: "Tissemsilt", home: 800, desk: 500, communes: ["تيسمسيلت", "ثنية الأحد", "برج بونعامة", "خميستي", "لزهارية"] },
  { code: "39", ar: "الوادي", en: "El Oued", home: 1050, desk: 650, communes: ["الوادي", "الرباح", "الدبيلة", "جامعة", "المغير", "أم الطيور"] },
  { code: "40", ar: "خنشلة", en: "Khenchela", home: 800, desk: 500, communes: ["خنشلة", "قايس", "ششار", "بابار", "أولاد رشاش"] },
  { code: "41", ar: "سوق أهراس", en: "Souk Ahras", home: 800, desk: 500, communes: ["سوق أهراس", "سدراتة", "تاورة", "الحدادة", "ماداوروش"] },
  { code: "42", ar: "تيبازة", en: "Tipaza", home: 650, desk: 400, communes: ["تيبازة", "القليعة", "شرشال", "حجوط", "فوكة", "بواسماعيل", "قوراية"] },
  { code: "43", ar: "ميلة", en: "Mila", home: 750, desk: 450, communes: ["ميلة", "شلغوم العيد", "فرجيوة", "تاجنانت", "وادي النجاء", "تلاغمة"] },
  { code: "44", ar: "عين الدفلى", en: "Aïn Defla", home: 700, desk: 450, communes: ["عين الدفلى", "خميس مليانة", "العطاف", "مليانة", "جندل", "الروينة"] },
  { code: "45", ar: "النعامة", en: "Naâma", home: 1100, desk: 700, communes: ["النعامة", "المشرية", "عين الصفراء", "مغرار", "عسلة"] },
  { code: "46", ar: "عين تموشنت", en: "Aïn Témouchent", home: 750, desk: 450, communes: ["عين تموشنت", "بني صاف", "حمام بوحجر", "العامرية", "المالح"] },
  { code: "47", ar: "غرداية", en: "Ghardaïa", home: 1050, desk: 650, communes: ["غرداية", "متليلي", "المنيعة", "القرارة", "بريان", "العطف"] },
  { code: "48", ar: "غليزان", en: "Relizane", home: 750, desk: 450, communes: ["غليزان", "وادي رهيو", "زمورة", "مازونة", "يلل", "عمي موسى"] },
  { code: "49", ar: "تيميمون", en: "Timimoun", home: 1250, desk: 800, communes: ["تيميمون", "أولاد السعيد", "شروين", "تينركوك"] },
  { code: "50", ar: "برج باجي مختار", en: "Bordj Badji Mokhtar", home: 1500, desk: 1000, communes: ["برج باجي مختار", "تيمياوين"] },
  { code: "51", ar: "أولاد جلال", en: "Ouled Djellal", home: 900, desk: 550, communes: ["أولاد جلال", "سيدي خالد", "الدوسن", "رأس الميعاد"] },
  { code: "52", ar: "بني عباس", en: "Béni Abbès", home: 1250, desk: 800, communes: ["بني عباس", "إقلي", "كرزاز", "تبلبالة"] },
  { code: "53", ar: "عين صالح", en: "In Salah", home: 1400, desk: 900, communes: ["عين صالح", "فقارة الزوى", "إن غار"] },
  { code: "54", ar: "عين قزام", en: "In Guezzam", home: 1500, desk: 1000, communes: ["عين قزام", "تينزواتين"] },
  { code: "55", ar: "تقرت", en: "Touggourt", home: 1050, desk: 650, communes: ["تقرت", "تماسين", "المقارين", "الحجيرة"] },
  { code: "56", ar: "جانت", en: "Djanet", home: 1450, desk: 950, communes: ["جانت", "برج الحواس"] },
  { code: "57", ar: "المغير", en: "El M'Ghair", home: 1050, desk: 650, communes: ["المغير", "جامعة", "سيدي خليل", "تندلة"] },
  { code: "58", ar: "المنيعة", en: "El Meniaa", home: 1150, desk: 750, communes: ["المنيعة", "حاسي القارة", "حاسي الفحل"] }
];

export interface StoreProduct {
  id: string;
  nameAr: string;
  nameEn: string;
  catAr: string;
  catEn: string;
  priceDzd: number;
  oldPriceDzd?: number;
  badgeText?: string;
  descAr: string;
  descEn: string;
  sizes: string[];
  colors: string[];
  images: string[];
}

export interface ShippingRateRow {
  code: string;
  home: number;
  desk: number;
}

export interface OrderRecord {
  receiptId: string;
  createdAt: string;
  source: string;
  productId: string;
  productTitle: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  wilayaCode: string;
  wilayaName: string;
  commune: string;
  deliveryType: 'home' | 'desk';
  note: string;
  subtotalDzd: number;
  shippingDzd: number;
  totalDzd: number;
}

export interface AbandonedOrderRecord {
  id: string;
  updatedAt: string;
  source: string;
  productId: string;
  productTitle: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  wilayaCode: string;
  wilayaName: string;
  commune: string;
  deliveryType: 'home' | 'desk';
  estimatedTotalDzd: number;
}

export interface BlockedVisitorRule {
  id: string;
  phone: string;
  reason: string;
  blockedAt: string;
}

export interface VisitorStats {
  totalVisits: number;
  productViews: number;
  blockedAttempts: number;
  lastVisitAt: string;
  sources: Record<string, number>;
}

export interface StoreAdminConfig {
  storeNameAr: string;
  storeNameEn: string;
  heroTitle: string;
  heroSubtitle: string;
  adminPin: string;
  phone: string;
  whatsapp: string;
  carrier: 'yalidine' | 'zr' | 'noest' | 'ems';
  primaryColor: string;
  accentColor: string;
  bgColor: string;
  fbPixelId: string;
  fbAdsToken: string;
  ttPixelId: string;
  ttAdsToken: string;
}

const SNEAKER_ART =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">' +
      '<defs>' +
        '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#eff6ff"/>' +
          '<stop offset="55%" stop-color="#e0f2fe"/>' +
          '<stop offset="100%" stop-color="#dbeafe"/>' +
        '</linearGradient>' +
        '<linearGradient id="shoe" x1="0" y1="0" x2="1" y2="0.5">' +
          '<stop offset="0%" stop-color="#0f172a"/>' +
          '<stop offset="65%" stop-color="#1e293b"/>' +
          '<stop offset="100%" stop-color="#0284c7"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="800" height="800" fill="url(#bg)"/>' +
      '<circle cx="400" cy="390" r="245" fill="#ffffff" fill-opacity="0.72"/>' +
      '<ellipse cx="405" cy="545" rx="220" ry="26" fill="#0f172a" fill-opacity="0.12"/>' +
      '<path d="M185 485 Q200 535 265 538 L585 538 Q630 536 632 496 L628 472 L192 472 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>' +
      '<path d="M192 472 L245 315 Q255 295 282 302 L345 335 L425 385 Q505 425 612 442 Q634 446 632 475 Z" fill="url(#shoe)"/>' +
      '<path d="M350 340 L372 395 M382 358 L404 410 M414 375 L436 422" stroke="#f8fafc" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M295 452 Q410 432 535 462" stroke="#38bdf8" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<text x="400" y="650" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="800" fill="#0f172a">DAILY COMFORT EDITION</text>' +
    '</svg>'
  );

const WATCH_ART =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">' +
      '<defs>' +
        '<linearGradient id="bgw" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#f8fafc"/>' +
          '<stop offset="100%" stop-color="#e2e8f0"/>' +
        '</linearGradient>' +
        '<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#334155"/>' +
          '<stop offset="50%" stop-color="#0f172a"/>' +
          '<stop offset="100%" stop-color="#0284c7"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="800" height="800" fill="url(#bgw)"/>' +
      '<circle cx="400" cy="390" r="245" fill="#ffffff" fill-opacity="0.78"/>' +
      '<rect x="335" y="135" width="130" height="120" rx="22" fill="#1e293b"/>' +
      '<rect x="335" y="525" width="130" height="120" rx="22" fill="#1e293b"/>' +
      '<circle cx="400" cy="390" r="142" fill="url(#metal)" stroke="#cbd5e1" stroke-width="10"/>' +
      '<circle cx="400" cy="390" r="114" fill="#0f172a"/>' +
      '<circle cx="400" cy="390" r="102" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 10"/>' +
      '<line x1="400" y1="390" x2="400" y2="305" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>' +
      '<line x1="400" y1="390" x2="465" y2="355" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="400" cy="390" r="9" fill="#38bdf8"/>' +
      '<rect x="544" y="370" width="18" height="40" rx="5" fill="#475569"/>' +
      '<text x="400" y="685" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="25" font-weight="800" fill="#0f172a">SIGNATURE CHRONO</text>' +
    '</svg>'
  );

export const FALLBACK_PRODUCT_IMAGE = SNEAKER_ART;

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || FALLBACK_PRODUCT_IMAGE));
    reader.onerror = () => resolve(FALLBACK_PRODUCT_IMAGE);
    reader.readAsDataURL(file);
  });
}

export function normalizePhone(raw: string): string {
  return String(raw || '').replace(/\D/g, '');
}

export const INITIAL_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    nameAr: 'حذاء رياضي مريح للمشي اليومي',
    nameEn: 'Everyday Comfort Sneaker',
    catAr: 'أحذية',
    catEn: 'Footwear',
    priceDzd: 4800,
    oldPriceDzd: 5900,
    badgeText: 'الأكثر طلباً',
    descAr: 'تصميم خفيف ومريح بنعل مرن لثبات ممتاز طوال اليوم، مناسب للحركة اليومية والسفر مع إمكانية المعاينة قبل الدفع.',
    descEn: 'Lightweight cushioned sneaker for all-day comfort with cash on delivery after inspection.',
    sizes: ['40', '41', '42', '43', '44'],
    colors: ['أسود', 'أبيض', 'رمادي'],
    images: [SNEAKER_ART, WATCH_ART],
  },
  {
    id: 'prod-2',
    nameAr: 'ساعة يد كلاسيكية أنيقة',
    nameEn: 'Classic Wristwatch',
    catAr: 'إكسسوارات',
    catEn: 'Accessories',
    priceDzd: 6200,
    oldPriceDzd: 7500,
    badgeText: 'جديد',
    descAr: 'إطلالة راقية وعملية تجمع بين البساطة والمتانة، مثالية للعمل والمناسبات مع توصيل سريع إلى باب المنزل أو المكتب.',
    descEn: 'Refined everyday and formal watch with fast delivery.',
    sizes: ['قياسي'],
    colors: ['أسود', 'فضي'],
    images: [WATCH_ART, SNEAKER_ART],
  },
];

export const INITIAL_CONFIG: StoreAdminConfig = {
  storeNameAr: 'متجر النخبة',
  storeNameEn: 'Elite Store',
  heroTitle: 'تجربة تسوق عصرية وسريعة إلى 58 ولاية',
  heroSubtitle: 'اختر منتجك بوضوح، عاين الطرد عند الاستلام، وأكّد طلبك في ثوانٍ عبر النموذج المباشر أو واتساب.',
  adminPin: '1234',
  phone: '0550 00 00 00',
  whatsapp: '213550000000',
  carrier: 'yalidine',
  primaryColor: '#0f172a',
  accentColor: '#0284c7',
  bgColor: '#f1f5f9',
  fbPixelId: '',
  fbAdsToken: '',
  ttPixelId: '',
  ttAdsToken: '',
};

export const INITIAL_VISITOR_STATS: VisitorStats = {
  totalVisits: 1,
  productViews: 1,
  blockedAttempts: 0,
  lastVisitAt: new Date().toLocaleString('ar-DZ'),
  sources: { مباشر: 1 },
};

export const STORAGE_KEY = 'MY_STORE_V7_CLEAN_URLS';

function ProAdminSection({
  products,
  orders,
  abandonedOrders,
  blockedList,
  visitorStats,
  shippingRates,
  config,
  onSaveProduct,
  onDeleteProduct,
  onSaveShipping,
  onSaveConfig,
  onClearOrders,
  onConvertAbandonedToOrder,
  onRemoveAbandoned,
  onClearAbandoned,
  onAddBlocked,
  onRemoveBlocked,
  onResetDefaults,
}: {
  products: StoreProduct[];
  orders: OrderRecord[];
  abandonedOrders: AbandonedOrderRecord[];
  blockedList: BlockedVisitorRule[];
  visitorStats: VisitorStats;
  shippingRates: ShippingRateRow[];
  config: StoreAdminConfig;
  onSaveProduct: (prod: StoreProduct, isEdit: boolean) => void;
  onDeleteProduct: (id: string) => void;
  onSaveShipping: (carrier: StoreAdminConfig['carrier'], rates: ShippingRateRow[]) => void;
  onSaveConfig: (cfg: StoreAdminConfig) => void;
  onClearOrders: () => void;
  onConvertAbandonedToOrder: (ab: AbandonedOrderRecord) => void;
  onRemoveAbandoned: (id: string) => void;
  onClearAbandoned: () => void;
  onAddBlocked: (phone: string, reason: string) => void;
  onRemoveBlocked: (id: string) => void;
  onResetDefaults: () => void;
}) {
  const [unlocked, setUnlocked] = useState(!config.adminPin);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState<'overview' | 'orders' | 'abandoned' | 'blocked' | 'products' | 'shipping' | 'settings'>('overview');

  const [editId, setEditId] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [priceDzd, setPriceDzd] = useState(3500);
  const [oldPriceDzd, setOldPriceDzd] = useState<string>('');
  const [badgeText, setBadgeText] = useState('');
  const [catAr, setCatAr] = useState('عام');
  const [descAr, setDescAr] = useState('');
  const [sizesText, setSizesText] = useState('S, M, L');
  const [colorsText, setColorsText] = useState('أسود, أبيض');
  const [images, setImages] = useState<string[]>([]);

  const [blockPhone, setBlockPhone] = useState('');
  const [blockReason, setBlockReason] = useState('طلب وهمي / إزعاج متكرر');

  const [carrier, setCarrier] = useState<StoreAdminConfig['carrier']>(config.carrier);
  const [draftRates, setDraftRates] = useState<ShippingRateRow[]>(shippingRates);
  const [draftConfig, setDraftConfig] = useState<StoreAdminConfig>(config);

  const totalRevenue = useMemo(
    () => orders.reduce((acc, item) => acc + Number(item.totalDzd || 0), 0),
    [orders]
  );

  const conversionRate = useMemo(() => {
    if (!visitorStats.totalVisits) return '0.0';
    return ((orders.length / visitorStats.totalVisits) * 100).toFixed(1);
  }, [orders.length, visitorStats.totalVisits]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === (config.adminPin || '1234')) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('رمز المرور غير صحيح.');
    }
  };

  const handleExportOrdersCsv = () => {
    if (!orders.length) return;
    const headers = ['ReceiptID', 'Date', 'Source', 'Customer', 'Phone', 'Product', 'Size', 'Color', 'Qty', 'Wilaya', 'Commune', 'Delivery', 'TotalDZD'];
    const rows = orders.map((o) => [
      o.receiptId,
      o.createdAt,
      o.source,
      o.customerName,
      o.customerPhone,
      o.productTitle,
      o.selectedSize,
      o.selectedColor,
      o.quantity,
      o.wilayaName,
      o.commune,
      o.deliveryType,
      o.totalDzd,
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!unlocked) {
    return (
      <div style={{ maxWidth: 420, margin: '24px auto', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, display: 'grid', gap: 14 }}>
        <h2 style={{ fontSize: 19, fontWeight: 800 }}>دخول لوحة الإدارة</h2>
        <p style={{ fontSize: 13, color: '#64748b' }}>أدخل رمز المرور للوصول إلى الإحصائيات والطلبات والإعدادات (الافتراضي: 1234).</p>
        <form onSubmit={handleUnlock} style={{ display: 'grid', gap: 10 }}>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="رمز المرور"
            style={{ padding: 10, borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 15 }}
          />
          {pinError && <div style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 700 }}>{pinError}</div>}
          <button
            type="submit"
            style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: config.primaryColor, color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            فتح اللوحة
          </button>
        </form>
      </div>
    );
  }

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const loaded: string[] = [];
    for (const f of files) loaded.push(await readImageAsDataUrl(f));
    setImages((prev) => [...prev, ...loaded]);
    e.target.value = '';
  };

  const handleSaveProd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;
    const item: StoreProduct = {
      id: editId || `prod-${Date.now().toString(36)}`,
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      catAr: catAr.trim() || 'عام',
      catEn: 'General',
      priceDzd: Math.max(1, Number(priceDzd) || 1),
      oldPriceDzd: oldPriceDzd ? Math.max(0, Number(oldPriceDzd)) : undefined,
      badgeText: badgeText.trim() || undefined,
      descAr: descAr.trim(),
      descEn: descAr.trim(),
      sizes: sizesText.split(/[,،]/).map((s) => s.trim()).filter(Boolean),
      colors: colorsText.split(/[,،]/).map((c) => c.trim()).filter(Boolean),
      images: images.length > 0 ? images : [FALLBACK_PRODUCT_IMAGE],
    };
    onSaveProduct(item, Boolean(editId));
    setEditId('');
    setNameAr('');
    setNameEn('');
    setPriceDzd(3500);
    setOldPriceDzd('');
    setBadgeText('');
    setDescAr('');
    setImages([]);
  };

  const handleBlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizePhone(blockPhone)) return;
    onAddBlocked(blockPhone.trim(), blockReason.trim() || 'زائر مزعج');
    setBlockPhone('');
  };

  const remoteCodes = ['01', '08', '11', '33', '37', '49', '50', '52', '53', '54', '56'];

  return (
    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 22, padding: 24, display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>لوحة إدارة المتجر والزوار</h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>
            آخر زيارة: {visitorStats.lastVisitAt} • نسبة التحويل: {conversionRate}%
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setUnlocked(false)}
            style={{ padding: '7px 12px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
          >
            قفل اللوحة
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            style={{ padding: '7px 12px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
          >
            استعادة الافتراضي
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
        {(
          [
            ['overview', 'الزوار والمصادر'],
            ['orders', `الطلبات (${orders.length})`],
            ['abandoned', `الطلبات المتروكة (${abandonedOrders.length})`],
            ['blocked', `المحظورون (${blockedList.length})`],
            ['products', `المنتجات (${products.length})`],
            ['shipping', 'الشحن (58 ولاية)'],
            ['settings', 'الهوية والبيكسلات'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 13,
              background: tab === k ? config.primaryColor : '#ffffff',
              color: tab === k ? '#ffffff' : '#0f172a',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>إجمالي الزيارات</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{visitorStats.totalVisits}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>مشاهدات المنتجات</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{visitorStats.productViews}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>الطلبات المؤكدة</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#16a34a' }}>{orders.length}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>الطلبات المتروكة</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#d97706' }}>{abandonedOrders.length}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>محاولات محظورة</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#dc2626' }}>{visitorStats.blockedAttempts}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
              <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 700 }}>قيمة الطلبات المؤكدة</div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>{totalRevenue.toLocaleString('en-US')} د.ج</div>
            </div>
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, display: 'grid', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 14.5 }}>مصادر الزيارات (حسب رابط الإعلان أو UTM)</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {Object.entries(visitorStats.sources || {}).map(([src, count]) => (
                <span key={src} style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '6px 12px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>
                  {src}: {count} زيارة
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {orders.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportOrdersCsv}
                  style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
                >
                  تصدير CSV
                </button>
                <button
                  type="button"
                  onClick={onClearOrders}
                  style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  مسح سجل الطلبات
                </button>
              </>
            )}
          </div>

          {orders.length === 0 ? (
            <p style={{ color: '#64748b' }}>لا توجد طلبات مؤكدة بعد.</p>
          ) : (
            orders.map((o) => {
              const highAlert = o.totalDzd >= 10000 || remoteCodes.includes(o.wilayaCode);
              return (
                <div key={o.receiptId} style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 14, display: 'grid', gap: 6, fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <strong>{o.receiptId}</strong> • <span style={{ color: '#0284c7', fontWeight: 700 }}>المصدر: {o.source}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {highAlert && (
                        <span style={{ background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 8, fontSize: 11.5, fontWeight: 700 }}>
                          يُنصح بالتأكيد الهاتفي أولاً
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onAddBlocked(o.customerPhone, `محظور من طلب ${o.receiptId}`)}
                        style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                      >
                        حظر الرقم
                      </button>
                    </div>
                  </div>
                  <div>الزبون: {o.customerName} ({o.customerPhone})</div>
                  <div>المنتج: {o.productTitle} × {o.quantity} ({o.selectedSize} / {o.selectedColor})</div>
                  <div>الوجهة: {o.wilayaName} / {o.commune} — <strong>{o.totalDzd.toLocaleString('en-US')} د.ج</strong></div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'abandoned' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              يظهر هنا كل زائر بدأ بإدخال بياناته في نموذج الطلب ولم يكمل التأكيد بعد.
            </p>
            {abandonedOrders.length > 0 && (
              <button
                type="button"
                onClick={onClearAbandoned}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                مسح المتروكة
              </button>
            )}
          </div>

          {abandonedOrders.length === 0 ? (
            <p style={{ color: '#64748b' }}>لا توجد طلبات متروكة حالياً.</p>
          ) : (
            abandonedOrders.map((ab) => (
              <div key={ab.id} style={{ padding: 12, border: '1px solid #fde68a', background: '#fffbeb', borderRadius: 14, display: 'grid', gap: 5, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong>{ab.customerName} — <span dir="ltr">{ab.customerPhone}</span></strong> • <span style={{ color: '#92400e', fontWeight: 700 }}>المصدر: {ab.source}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {normalizePhone(ab.customerPhone) && (
                      <>
                        <button
                          type="button"
                          onClick={() => onConvertAbandonedToOrder(ab)}
                          style={{ padding: '4px 10px', borderRadius: 8, border: 'none', background: '#0284c7', color: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          تحويل لطلب مؤكد
                        </button>
                        <a
                          href={`https://wa.me/${normalizePhone(ab.customerPhone)}?text=${encodeURIComponent(
                            `مرحباً ${ab.customerName}، لاحظنا اهتمامك بـ (${ab.productTitle}) في ${config.storeNameAr}، هل نساعدك في إتمام طلبك؟`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ padding: '4px 10px', borderRadius: 8, background: '#16a34a', color: '#fff', textDecoration: 'none', fontSize: 11.5, fontWeight: 700 }}
                        >
                          متابعة واتساب
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveAbandoned(ab.id)}
                      style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, cursor: 'pointer' }}
                    >
                      حذف
                    </button>
                  </div>
                </div>
                <div>المنتج: {ab.productTitle} × {ab.quantity} ({ab.selectedSize} / {ab.selectedColor})</div>
                <div>الولاية: {ab.wilayaName} / {ab.commune} • القيمة التقديرية: <strong>{ab.estimatedTotalDzd.toLocaleString('en-US')} د.ج</strong> • {ab.updatedAt}</div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'blocked' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <form onSubmit={handleBlockSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 14 }}>
            <input
              type="text"
              required
              value={blockPhone}
              onChange={(e) => setBlockPhone(e.target.value)}
              placeholder="رقم الهاتف المزعج (مثال: 0550...)"
              style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', minWidth: 200 }}
            />
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="سبب الحظر"
              style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', flex: 1, minWidth: 200 }}
            />
            <button
              type="submit"
              style={{ padding: '9px 16px', borderRadius: 10, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              حظر الزائر
            </button>
          </form>

          {blockedList.length === 0 ? (
            <p style={{ color: '#64748b' }}>لا توجد أرقام محظورة حالياً.</p>
          ) : (
            blockedList.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 12, border: '1px solid #fecaca', background: '#fef2f2', borderRadius: 12, fontSize: 13 }}>
                <div>
                  <strong dir="ltr">{b.phone}</strong> — <span style={{ color: '#991b1b' }}>{b.reason}</span>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>تاريخ الحظر: {b.blockedAt}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveBlocked(b.id)}
                  style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 700 }}
                >
                  إلغاء الحظر
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'products' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <form onSubmit={handleSaveProd} style={{ display: 'grid', gap: 12, background: '#f8fafc', padding: 16, borderRadius: 16, border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>
              {editId ? 'تعديل المنتج المحدد' : 'إضافة منتج جديد إلى المتجر'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <input type="text" required placeholder="اسم المنتج (عربي) *" value={nameAr} onChange={(e) => setNameAr(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
              <input type="number" required min={1} placeholder="السعر الحالي (د.ج)" value={priceDzd} onChange={(e) => setPriceDzd(Number(e.target.value))} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
              <input type="number" min={0} placeholder="السعر قبل الخصم (اختياري)" value={oldPriceDzd} onChange={(e) => setOldPriceDzd(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="شارة (مثال: عرض خاص)" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <input type="text" placeholder="الفئة" value={catAr} onChange={(e) => setCatAr(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="المقاسات (مثال: 40, 41, 42)" value={sizesText} onChange={(e) => setSizesText(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="الألوان (مثال: أسود, أبيض)" value={colorsText} onChange={(e) => setColorsText(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            </div>
            <input type="text" placeholder="وصف تفصيلي للمنتج" value={descAr} onChange={(e) => setDescAr(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>صور المنتج (يمكن اختيار أكثر من صورة)</label>
              <input type="file" accept="image/*" multiple onChange={handleFiles} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: config.accentColor, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                {editId ? 'حفظ التعديلات' : 'نشر المنتج'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={() => { setEditId(''); setNameAr(''); setDescAr(''); setImages([]); }}
                  style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  إلغاء
                </button>
              )}
            </div>
          </form>

          {products.map((p) => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, border: '1px solid #e2e8f0', borderRadius: 14 }}>
              <div>
                <strong>{p.nameAr}</strong> <span style={{ color: '#64748b', fontSize: 12.5 }}>({p.catAr})</span>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{p.priceDzd.toLocaleString('en-US')} د.ج</div>
                <div style={{ fontSize: 12, color: '#0284c7' }}>الرابط المباشر: /product/{p.id}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a
                  href={`/product/${p.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #bae6fd', background: '#f0f9ff', color: '#0369a1', textDecoration: 'none', fontSize: 12.5, fontWeight: 700 }}
                >
                  فتح الرابط
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setEditId(p.id);
                    setNameAr(p.nameAr);
                    setNameEn(p.nameEn);
                    setPriceDzd(p.priceDzd);
                    setOldPriceDzd(p.oldPriceDzd ? String(p.oldPriceDzd) : '');
                    setBadgeText(p.badgeText || '');
                    setCatAr(p.catAr);
                    setDescAr(p.descAr);
                    setSizesText(p.sizes.join(', '));
                    setColorsText(p.colors.join(', '));
                    setImages(p.images || []);
                  }}
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteProduct(p.id)}
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontWeight: 600 }}
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'shipping' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ fontWeight: 700, fontSize: 13 }}>شركة التوصيل:</label>
            <select value={carrier} onChange={(e) => setCarrier(e.target.value as StoreAdminConfig['carrier'])} style={{ padding: 8, borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff' }}>
              <option value="yalidine">Yalidine Express</option>
              <option value="zr">ZR Express</option>
              <option value="noest">Noest Express</option>
              <option value="ems">EMS</option>
            </select>
          </div>
          <div style={{ maxHeight: 340, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={{ padding: 8, textAlign: 'start' }}>الولاية</th>
                  <th style={{ padding: 8, textAlign: 'start' }}>المنزل (د.ج)</th>
                  <th style={{ padding: 8, textAlign: 'start' }}>المكتب (د.ج)</th>
                </tr>
              </thead>
              <tbody>
                {WILAYAS_58.map((w) => {
                  const row = draftRates.find((r) => r.code === w.code) || { code: w.code, home: w.home, desk: w.desk };
                  return (
                    <tr key={w.code}>
                      <td style={{ padding: 8 }}>{w.code} - {w.ar}</td>
                      <td style={{ padding: 8 }}>
                        <input
                          type="number"
                          value={row.home}
                          onChange={(e) => setDraftRates((prev) => prev.map((r) => (r.code === w.code ? { ...r, home: Number(e.target.value) } : r)))}
                          style={{ width: 95, padding: 6, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: 8 }}>
                        <input
                          type="number"
                          value={row.desk}
                          onChange={(e) => setDraftRates((prev) => prev.map((r) => (r.code === w.code ? { ...r, desk: Number(e.target.value) } : r)))}
                          style={{ width: 95, padding: 6, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => onSaveShipping(carrier, draftRates)}
            style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: config.accentColor, color: '#fff', fontWeight: 700, cursor: 'pointer', width: 'fit-content' }}
          >
            حفظ أسعار الشحن
          </button>
        </div>
      )}

      {tab === 'settings' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            <input type="text" placeholder="اسم المتجر" value={draftConfig.storeNameAr} onChange={(e) => setDraftConfig({ ...draftConfig, storeNameAr: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <input type="text" placeholder="عنوان الواجهة الرئيسي" value={draftConfig.heroTitle} onChange={(e) => setDraftConfig({ ...draftConfig, heroTitle: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <input type="text" placeholder="رقم واتساب الطلبات" value={draftConfig.whatsapp} onChange={(e) => setDraftConfig({ ...draftConfig, whatsapp: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <input type="text" placeholder="رمز مرور لوحة الإدارة" value={draftConfig.adminPin} onChange={(e) => setDraftConfig({ ...draftConfig, adminPin: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <input type="text" placeholder="Meta Pixel ID" value={draftConfig.fbPixelId} onChange={(e) => setDraftConfig({ ...draftConfig, fbPixelId: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
            <input type="text" placeholder="TikTok Pixel ID" value={draftConfig.ttPixelId} onChange={(e) => setDraftConfig({ ...draftConfig, ttPixelId: e.target.value })} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }} />
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ fontSize: 13, fontWeight: 700 }}>أساسي: <input type="color" value={draftConfig.primaryColor} onChange={(e) => setDraftConfig({ ...draftConfig, primaryColor: e.target.value })} /></label>
            <label style={{ fontSize: 13, fontWeight: 700 }}>تمييز: <input type="color" value={draftConfig.accentColor} onChange={(e) => setDraftConfig({ ...draftConfig, accentColor: e.target.value })} /></label>
            <label style={{ fontSize: 13, fontWeight: 700 }}>خلفية: <input type="color" value={draftConfig.bgColor} onChange={(e) => setDraftConfig({ ...draftConfig, bgColor: e.target.value })} /></label>
          </div>
          <button
            type="button"
            onClick={() => onSaveConfig(draftConfig)}
            style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: config.accentColor, color: '#fff', fontWeight: 700, cursor: 'pointer', width: 'fit-content' }}
          >
            حفظ الهوية والإعدادات
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [products, setProducts] = useState<StoreProduct[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [abandonedOrders, setAbandonedOrders] = useState<AbandonedOrderRecord[]>([]);
  const [blockedList, setBlockedList] = useState<BlockedVisitorRule[]>([]);
  const [visitorStats, setVisitorStats] = useState<VisitorStats>(INITIAL_VISITOR_STATS);
  const [shippingRates, setShippingRates] = useState<ShippingRateRow[]>(
    WILAYAS_58.map((w) => ({ code: w.code, home: w.home, desk: w.desk }))
  );
  const [config, setConfig] = useState<StoreAdminConfig>(INITIAL_CONFIG);

  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAdmin, setShowAdmin] = useState<boolean>(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const detectedSource = (params.get('utm_source') || params.get('src') || 'مباشر').trim() || 'مباشر';

      const raw = localStorage.getItem(STORAGE_KEY);
      let loadedVisits = 0;
      let loadedViews = 0;
      let loadedBlockedAttempts = 0;
      let loadedSources: Record<string, number> = {};

      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) setProducts(parsed.products);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.abandonedOrders)) setAbandonedOrders(parsed.abandonedOrders);
        if (Array.isArray(parsed.blockedList)) setBlockedList(parsed.blockedList);
        if (Array.isArray(parsed.shippingRates) && parsed.shippingRates.length === 58) setShippingRates(parsed.shippingRates);
        if (parsed.config) setConfig((prev) => ({ ...prev, ...parsed.config }));
        if (parsed.visitorStats) {
          loadedVisits = Number(parsed.visitorStats.totalVisits || 0);
          loadedViews = Number(parsed.visitorStats.productViews || 0);
          loadedBlockedAttempts = Number(parsed.visitorStats.blockedAttempts || 0);
          if (parsed.visitorStats.sources && typeof parsed.visitorStats.sources === 'object') {
            loadedSources = { ...parsed.visitorStats.sources };
          }
        }
      }

      loadedSources[detectedSource] = Number(loadedSources[detectedSource] || 0) + 1;

      setVisitorStats({
        totalVisits: loadedVisits + 1,
        productViews: loadedViews,
        blockedAttempts: loadedBlockedAttempts,
        lastVisitAt: new Date().toLocaleString('ar-DZ'),
        sources: loadedSources,
      });
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          products,
          orders,
          abandonedOrders,
          blockedList,
          shippingRates,
          config,
          visitorStats,
        })
      );
    } catch {}
  }, [products, orders, abandonedOrders, blockedList, shippingRates, config, visitorStats]);

  const categories = useMemo(() => {
    const set = new Set<string>(['الكل']);
    products.forEach((p) => p.catAr && set.add(p.catAr));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = selectedCategory === 'الكل' || p.catAr === selectedCategory;
      const qMatch = !q || p.nameAr.toLowerCase().includes(q) || p.catAr.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, selectedCategory, searchQuery]);

  const openProductPage = (prodId: string) => {
    setVisitorStats((prev) => ({ ...prev, productViews: prev.productViews + 1 }));
    window.open(`/product/${encodeURIComponent(prodId)}`, '_blank', 'noopener,noreferrer');
  };

  const handleConvertAbandonedToOrder = (ab: AbandonedOrderRecord) => {
    const rateRow = shippingRates.find((r) => r.code === ab.wilayaCode);
    const wilayaObj = WILAYAS_58.find((w) => w.code === ab.wilayaCode) || WILAYAS_58[15];
    const shippingDzd =
      ab.deliveryType === 'desk'
        ? Number(rateRow?.desk ?? wilayaObj.desk ?? 0)
        : Number(rateRow?.home ?? wilayaObj.home ?? 0);
    const prod = products.find((p) => p.id === ab.productId);
    const subtotalDzd = Number(prod?.priceDzd ?? Math.max(0, ab.estimatedTotalDzd - shippingDzd)) * Math.max(1, ab.quantity);

    const converted: OrderRecord = {
      receiptId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toLocaleString('ar-DZ'),
      source: ab.source,
      productId: ab.productId,
      productTitle: ab.productTitle,
      selectedSize: ab.selectedSize,
      selectedColor: ab.selectedColor,
      quantity: ab.quantity,
      customerName: ab.customerName,
      customerPhone: ab.customerPhone,
      wilayaCode: wilayaObj.code,
      wilayaName: ab.wilayaName,
      commune: ab.commune,
      deliveryType: ab.deliveryType,
      note: 'محوّل من طلب متروك',
      subtotalDzd,
      shippingDzd,
      totalDzd: subtotalDzd + shippingDzd,
    };

    setOrders((prev) => [converted, ...prev]);
    setAbandonedOrders((prev) => prev.filter((item) => item.id !== ab.id));
  };

  const handleAddBlocked = (phone: string, reason: string) => {
    const clean = normalizePhone(phone);
    if (!clean) return;
    setBlockedList((prev) => {
      if (prev.some((item) => normalizePhone(item.phone) === clean)) return prev;
      return [
        {
          id: 'BLK-' + Date.now().toString(36),
          phone,
          reason,
          blockedAt: new Date().toLocaleString('ar-DZ'),
        },
        ...prev,
      ];
    });
  };

  const handleRemoveBlocked = (id: string) => {
    setBlockedList((prev) => prev.filter((item) => item.id !== id));
  };

  const resetDefaults = () => {
    setProducts(INITIAL_PRODUCTS);
    setOrders([]);
    setAbandonedOrders([]);
    setBlockedList([]);
    setVisitorStats(INITIAL_VISITOR_STATS);
    setShippingRates(WILAYAS_58.map((w) => ({ code: w.code, home: w.home, desk: w.desk })));
    setConfig(INITIAL_CONFIG);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: `radial-gradient(circle at top right, ${config.accentColor}14 0%, ${config.bgColor} 45%, #e2e8f0 100%)`,
        color: '#0f172a',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Kufi Arabic", sans-serif',
      }}
    >
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #e2e8f0',
          padding: '12px 20px',
        }}
      >
        <div
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                background: `linear-gradient(135deg, ${config.primaryColor}, ${config.accentColor})`,
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 18,
              }}
            >
              {config.storeNameAr.trim().charAt(0) || 'م'}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, color: config.primaryColor, lineHeight: 1.2 }}>
                {config.storeNameAr}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                متجر إلكتروني • توصيل 58 ولاية
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAdmin((v) => !v)}
            style={{
              padding: '8px 14px',
              borderRadius: 11,
              border: '1px solid #cbd5e1',
              background: showAdmin ? config.primaryColor : '#ffffff',
              color: showAdmin ? '#ffffff' : '#0f172a',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {showAdmin ? 'العودة إلى المتجر' : 'لوحة الإدارة'}
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '24px 20px 56px', display: 'grid', gap: 22 }}>
        {showAdmin ? (
          <ProAdminSection
            products={products}
            orders={orders}
            abandonedOrders={abandonedOrders}
            blockedList={blockedList}
            visitorStats={visitorStats}
            shippingRates={shippingRates}
            config={config}
            onSaveProduct={(item, isEdit) =>
              setProducts((prev) => (isEdit ? prev.map((p) => (p.id === item.id ? item : p)) : [item, ...prev]))
            }
            onDeleteProduct={(id) =>
              setProducts((prev) => {
                const next = prev.filter((p) => p.id !== id);
                return next.length > 0 ? next : INITIAL_PRODUCTS;
              })
            }
            onSaveShipping={(carrier, rates) => {
              setConfig((prev) => ({ ...prev, carrier }));
              setShippingRates(rates);
            }}
            onSaveConfig={setConfig}
            onClearOrders={() => setOrders([])}
            onConvertAbandonedToOrder={handleConvertAbandonedToOrder}
            onRemoveAbandoned={(id) => setAbandonedOrders((prev) => prev.filter((a) => a.id !== id))}
            onClearAbandoned={() => setAbandonedOrders([])}
            onAddBlocked={handleAddBlocked}
            onRemoveBlocked={handleRemoveBlocked}
            onResetDefaults={resetDefaults}
          />
        ) : (
          <>
            <section
              style={{
                background: `linear-gradient(125deg, ${config.primaryColor} 0%, #1e293b 58%, ${config.accentColor} 140%)`,
                color: '#ffffff',
                borderRadius: 26,
                padding: 'clamp(22px, 4vw, 34px)',
                display: 'grid',
                gap: 12,
                boxShadow: '0 18px 40px rgba(15,23,42,0.16)',
              }}
            >
              <span
                style={{
                  width: 'fit-content',
                  background: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  padding: '5px 13px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                انقر على أي منتج لفتح صفحته ورابطه الخاص
              </span>
              <h1 style={{ fontSize: 'clamp(24px, 3.2vw, 35px)', fontWeight: 800, lineHeight: 1.28 }}>
                {config.heroTitle}
              </h1>
              <p style={{ color: '#e2e8f0', fontSize: 14.5, lineHeight: 1.7, maxWidth: 680 }}>
                {config.heroSubtitle}
              </p>
            </section>

            <section
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 18,
                padding: '14px 18px',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن منتج أو فئة..."
                style={{
                  flex: '1 1 240px',
                  maxWidth: 380,
                  padding: '9px 14px',
                  borderRadius: 12,
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  fontSize: 13.5,
                }}
              />

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        padding: '7px 15px',
                        borderRadius: 999,
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: 12.5,
                        border: active ? `1px solid ${config.accentColor}` : '1px solid #cbd5e1',
                        background: active ? config.accentColor : '#ffffff',
                        color: active ? '#ffffff' : '#0f172a',
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </section>

            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: 18 }}>
              {filteredProducts.map((item) => {
                const thumb = item.images?.[0] || FALLBACK_PRODUCT_IMAGE;
                return (
                  <div
                    key={item.id}
                    onClick={() => openProductPage(item.id)}
                    style={{
                      cursor: 'pointer',
                      padding: 14,
                      borderRadius: 20,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 6px 18px rgba(15,23,42,0.05)',
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#f8fafc' }}>
                      {item.badgeText && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            zIndex: 2,
                            background: config.primaryColor,
                            color: '#ffffff',
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {item.badgeText}
                        </span>
                      )}
                      <img
                        src={thumb}
                        alt={item.nameAr}
                        style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackDone !== '1') {
                            img.dataset.fallbackDone = '1';
                            img.src = FALLBACK_PRODUCT_IMAGE;
                          }
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 11.5, color: config.accentColor, fontWeight: 800 }}>{item.catAr}</div>
                    <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>{item.nameAr}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 16, fontWeight: 800, color: config.primaryColor }}>
                          {item.priceDzd.toLocaleString('en-US')} د.ج
                        </span>
                        {item.oldPriceDzd && item.oldPriceDzd > item.priceDzd && (
                          <span style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through' }}>
                            {item.oldPriceDzd.toLocaleString('en-US')} د.ج
                          </span>
                        )}
                      </div>
                      <a
                        href={`/product/${encodeURIComponent(item.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          color: config.accentColor,
                          textDecoration: 'none',
                        }}
                      >
                        فتح صفحة المنتج ↗
                      </a>
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
