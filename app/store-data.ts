export type ShippingMethod = "home" | "stopdesk";
export type OrderStatus = "pending" | "confirmed" | "shipping" | "delivered" | "cancelled";

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  description: string;
  images: string[];
  colors: string[];
  sizes: string[];
  stock: number;
}

export interface DairaInfo {
  name: string;
  communes: string[];
}

export interface WilayaInfo {
  code: string;
  name: string;
  homePrice: number;
  stopDeskPrice: number;
  stopDesks: string[];
  dairas: DairaInfo[];
}

export interface DeliveryCompanyConfig {
  providerName: string;
  apiUrl: string;
  apiId: string;
  apiToken: string;
  autoSync: boolean;
}

export interface PixelAndStoreSettings {
  storeName: string;
  storeTagline: string;
  announcementText: string;
  supportPhone: string;
  currency: string;
  facebookPixelId: string;
  tiktokPixelId: string;
  enableTestEvents: boolean;
}

export interface StoreOrder {
  orderCode: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  wilayaCode: string;
  wilayaName: string;
  daira: string;
  commune: string;
  address: string;
  shippingMethod: ShippingMethod;
  stopDeskName?: string;
  shippingCost: number;
  productId: string;
  productName: string;
  productImage: string;
  color: string;
  size: string;
  quantity: number;
  totalAmount: number;
  syncedWithCourier?: boolean;
  courierTracking?: string;
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-101",
    name: "حذاء رياضي جلدي كلاسيك",
    category: "أحذية",
    price: 5400,
    oldPrice: 6800,
    badge: "الأكثر مبيعاً",
    description:
      "حذاء يومي مريح بنعل طبي مرن وخامة عالية الجودة مناسبة للمشي الطويل والاستعمال اليومي في مختلف الفصول.",
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80",
    ],
    colors: ["أسود", "أبيض", "أحمر"],
    sizes: ["40", "41", "42", "43", "44"],
    stock: 24,
  },
  {
    id: "prod-102",
    name: "جاكيت شتوي مقاوم للرياح",
    category: "ملابس",
    price: 7200,
    oldPrice: 8500,
    badge: "تشكيلة جديدة",
    description:
      "تصميم عصري دافئ مع بطانة داخلية ناعمة وخياطة متينة وجيوب جانبية عملية لحماية مثالية في الأيام الباردة.",
    images: [
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
    ],
    colors: ["بيج", "أسود", "زيتي"],
    sizes: ["M", "L", "XL", "XXL"],
    stock: 15,
  },
  {
    id: "prod-103",
    name: "ساعة يد ذكية مقاومة للماء",
    category: "إكسسوارات",
    price: 4900,
    badge: "عرض خاص",
    description:
      "شاشة عالية الوضوح، بطارية تدوم حتى 7 أيام، ومتابعة يومية للنشاط واللياقة مع سوار مريح للاستخدام المستمر.",
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
    ],
    colors: ["فضي", "أسود"],
    sizes: ["قياس موحد"],
    stock: 30,
  },
];

export const WILAYAS_DATA: WilayaInfo[] = [
  {
    code: "14",
    name: "تيارت",
    homePrice: 600,
    stopDeskPrice: 350,
    stopDesks: ["مكتب وسط المدينة - تيارت", "مكتب فرندة", "مكتب السوقر"],
    dairas: [
      { name: "دائرة تيارت", communes: ["تيارت"] },
      { name: "دائرة فرندة", communes: ["فرندة", "عين الحديد", "تخمارت"] },
      { name: "دائرة السوقر", communes: ["السوقر", "فايجة", "سي عبد الغني"] },
      { name: "دائرة مهدية", communes: ["مهدية", "عين الذهب", "السبعين"] },
      { name: "دائرة قصر الشلالة", communes: ["قصر الشلالة", "سرغين", "زمالة الأمير عبد القادر"] },
    ],
  },
  {
    code: "16",
    name: "الجزائر",
    homePrice: 500,
    stopDeskPrice: 300,
    stopDesks: ["مكتب باب الزوار", "مكتب بئر مراد رايس", "مكتب الشراقة"],
    dairas: [
      { name: "دائرة سيدي امحمد", communes: ["الجزائر الوسطى", "سيدي امحمد", "المدنية", "المرادية"] },
      { name: "دائرة الدار البيضاء", communes: ["الدار البيضاء", "باب الزوار", "المحمدية", "برج الكيفان"] },
      { name: "دائرة الشراقة", communes: ["الشراقة", "دالي إبراهيم", "أولاد فايت", "عين البنيان"] },
    ],
  },
  {
    code: "31",
    name: "وهران",
    homePrice: 650,
    stopDeskPrice: 400,
    stopDesks: ["مكتب حي السلام - وهران", "مكتب السانيا", "مكتب بئر الجير"],
    dairas: [
      { name: "دائرة وهران", communes: ["وهران"] },
      { name: "دائرة بئر الجير", communes: ["بئر الجير", "حاسي بونيف", "حاسي بن عقبة"] },
      { name: "دائرة السانيا", communes: ["السانيا", "الكرمة", "سيدي الشحمي"] },
    ],
  },
  {
    code: "25",
    name: "قسنطينة",
    homePrice: 700,
    stopDeskPrice: 450,
    stopDesks: ["مكتب علي منجلي", "مكتب وسط المدينة - قسنطينة"],
    dairas: [
      { name: "دائرة قسنطينة", communes: ["قسنطينة"] },
      { name: "دائرة الخروب", communes: ["الخروب", "عين سمارة", "أولاد رحمون"] },
    ],
  },
  {
    code: "19",
    name: "سطيف",
    homePrice: 700,
    stopDeskPrice: 450,
    stopDesks: ["مكتب سطيف المركز", "مكتب العلمة"],
    dairas: [
      { name: "دائرة سطيف", communes: ["سطيف"] },
      { name: "دائرة العلمة", communes: ["العلمة", "بازر سكرة", "القلتة الزرقاء"] },
    ],
  },
];

export const DEFAULT_COURIER_CONFIG: DeliveryCompanyConfig = {
  providerName: "Yalidine Express",
  apiUrl: "https://api.yalidine.app/v1/parcels/",
  apiId: "",
  apiToken: "",
  autoSync: false,
};

export const DEFAULT_STORE_SETTINGS: PixelAndStoreSettings = {
  storeName: "متجر النخبة الجزائري",
  storeTagline: "جودة مضمونة · توصيل سريع للمنزل ومكاتب الشحن",
  announcementText: "الدفع عند الاستلام · توصيل سريع إلى باب المنزل أو Stop Desk",
  supportPhone: "0550 00 00 00",
  currency: "DZD",
  facebookPixelId: "",
  tiktokPixelId: "",
  enableTestEvents: true,
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; badge: string }> = {
  pending: { label: "قيد الانتظار", badge: "bg-amber-100 text-amber-800" },
  confirmed: { label: "مؤكدة", badge: "bg-blue-100 text-blue-800" },
  shipping: { label: "قيد التوصيل", badge: "bg-purple-100 text-purple-800" },
  delivered: { label: "تم التسليم", badge: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "ملغاة", badge: "bg-red-100 text-red-800" },
};
