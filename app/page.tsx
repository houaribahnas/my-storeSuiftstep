"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";

type LangCode = "ar" | "fr" | "en";
type ThemeKey = "royal" | "emerald" | "burgundy" | "midnight";
type StatsRange = "7d" | "15d" | "all";
type ContactTimePref = "any" | "morning" | "evening" | "whatsapp";
type OrderFilterKey =
  | "all"
  | "pending"
  | "confirmed"
  | "dispatched"
  | "phone"
  | "cancelled";

interface Product {
  id: string;
  name: string;
  category?: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  description?: string;
  images?: string[];
  colors?: string[];
  sizes?: string[];
  stock?: number;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  color: string;
  size: string;
  qty: number;
  image?: string;
}

interface Order {
  id: string;
  createdAt: string;
  customer: {
    name: string;
    phone: string;
    wilaya: string;
    wilayaCode?: string;
    commune?: string;
    deliveryType: "home" | "stopdesk";
    contactTime?: ContactTimePref;
  };
  items: CartItem[];
  subtotal: number;
  discount?: number;
  promoCode?: string;
  shipping: number;
  total: number;
  status: "pending" | "confirmed" | "cancelled";
  dispatchedCourier?: string;
  dispatchedAt?: string;
  trackingCode?: string;
  adminNote?: string;
  source?: "phone" | "web";
}

interface SocialLinks {
  facebook: string;
  instagram: string;
  tiktok: string;
  youtube: string;
  whatsapp: string;
}

interface MarketingSettings {
  facebookPixelId: string;
  tiktokPixelId: string;
  metaAdsToken: string;
  tiktokAdsToken: string;
  whatsappNumber: string;
  orderSoundEnabled: boolean;
}

interface CourierCompany {
  id: string;
  providerName: string;
  apiUrl: string;
  apiId: string;
  apiToken: string;
  autoSync: boolean;
}

interface StorePolicies {
  returnPolicy: string;
  shippingNote: string;
  privacyPolicy?: string;
  codEnabled: boolean;
  freeShippingThreshold: number;
  pauseOrders: boolean;
  promoCode?: string;
  promoDiscountPercent?: number;
  adminPin?: string;
}

interface WilayaPriceOverride {
  home?: number;
  desk?: number;
}

interface WilayaEntry {
  code: string;
  ar: string;
  fr: string;
  home: number;
  desk: number;
  communes: string[];
  isCustomCountry?: boolean;
}

interface StoreData {
  exportedAt: string;
  products: Product[];
  orders: Order[];
  courier: CourierCompany;
  couriers?: CourierCompany[];
  wilayaPrices?: Record<string, WilayaPriceOverride>;
  customDestinations?: WilayaEntry[];
  settings: {
    storeName: string;
    storeTagline: string;
    announcementText: string;
    supportPhone: string;
    currency: string;
    storeLanguage?: LangCode;
    theme?: ThemeKey;
    logoUrl?: string;
    heroBackgroundUrl?: string;
    socialLinks?: SocialLinks;
    marketing?: MarketingSettings;
    policies?: StorePolicies;
  };
}

interface FeedbackCard {
  id: number;
  type: "success" | "error";
  title: string;
  message: string;
}

const FALLBACK_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1400&q=92";

function isValidImageSource(src: unknown): boolean {
  if (typeof src !== "string") return false;
  const value = src.trim();
  if (!value) return false;

  if (value.startsWith("data:image/")) {
    const commaIndex = value.indexOf(",");
    if (commaIndex === -1) return false;
    const header = value.slice(0, commaIndex);
    const body = value.slice(commaIndex + 1).replace(/\s+/g, "");
    return (
      /^data:image\/(png|jpeg|jpg|webp|gif);base64$/i.test(header) &&
      body.length > 40
    );
  }

  return (
    value.startsWith("https://") ||
    value.startsWith("http://") ||
    value.startsWith("/")
  );
}

function normalizeImageUrl(src: unknown): string {
  if (!isValidImageSource(src)) return "";
  const value = String(src).trim();
  if (value.startsWith("data:image/")) {
    const commaIndex = value.indexOf(",");
    return `${value.slice(0, commaIndex + 1)}${value
      .slice(commaIndex + 1)
      .replace(/\s+/g, "")}`;
  }
  return value;
}

function getSafeProductImages(images: unknown): string[] {
  if (!Array.isArray(images)) return [FALLBACK_PRODUCT_IMAGE];
  const validList = Array.from(
    new Set(
      images
        .map((item) => normalizeImageUrl(item))
        .filter((url): url is string => Boolean(url))
    )
  );
  return validList.length > 0 ? validList : [FALLBACK_PRODUCT_IMAGE];
}

function sanitizeImageSrc(
  src: unknown,
  fallback: string = FALLBACK_PRODUCT_IMAGE
): string {
  const normalized = normalizeImageUrl(src);
  return normalized || fallback;
}

function sanitizeProductImages(
  images: unknown,
  fallback: string = FALLBACK_PRODUCT_IMAGE
): string[] {
  if (!Array.isArray(images) || images.length === 0) {
    return [fallback];
  }
  const cleaned = Array.from(
    new Set(
      images
        .map((img) => normalizeImageUrl(img))
        .filter((img): img is string => Boolean(img))
    )
  );
  return cleaned.length > 0 ? cleaned : [fallback];
}

function fileToCompressedImage(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("الملف المختار ليس صورة صالحة"));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width || 1;
        const height = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, maxDimension / Math.max(width, height));

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("تعذر تجهيز مساحة الرسم"));
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const resultUrl = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(objectUrl);

        if (!isValidImageSource(resultUrl)) {
          reject(new Error("الصورة الناتجة غير صالحة"));
          return;
        }

        resolve(resultUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("تعذر قراءة الصورة أو أنها تالفة"));
    };

    img.src = objectUrl;
  });
}

const THEMES: Record<
  ThemeKey,
  {
    labelAr: string;
    accent: string;
    accentDark: string;
    accentSoft: string;
    heroGradient: string;
    bannerGradient: string;
  }
> = {
  royal: {
    labelAr: "أزرق ملكي",
    accent: "#1d4ed8",
    accentDark: "#0f172a",
    accentSoft: "#eff6ff",
    heroGradient:
      "linear-gradient(125deg, #090d16 0%, #172554 55%, #1d4ed8 100%)",
    bannerGradient: "linear-gradient(90deg, #0f172a 0%, #1d4ed8 100%)",
  },
  emerald: {
    labelAr: "زمردي عصري",
    accent: "#047857",
    accentDark: "#064e3b",
    accentSoft: "#ecfdf5",
    heroGradient:
      "linear-gradient(125deg, #061511 0%, #064e3b 55%, #047857 100%)",
    bannerGradient: "linear-gradient(90deg, #064e3b 0%, #059669 100%)",
  },
  burgundy: {
    labelAr: "عنابي أنيق",
    accent: "#9f1239",
    accentDark: "#4c0519",
    accentSoft: "#fff1f2",
    heroGradient:
      "linear-gradient(125deg, #16060b 0%, #4c0519 55%, #9f1239 100%)",
    bannerGradient: "linear-gradient(90deg, #4c0519 0%, #be123c 100%)",
  },
  midnight: {
    labelAr: "داكن حديث",
    accent: "#4f46e5",
    accentDark: "#1e1b4b",
    accentSoft: "#eef2ff",
    heroGradient:
      "linear-gradient(125deg, #080b14 0%, #1e1b4b 55%, #4338ca 100%)",
    bannerGradient: "linear-gradient(90deg, #1e1b4b 0%, #4f46e5 100%)",
  },
};

const I18N: Record<
  LangCode,
  {
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    cart: string;
    settings: string;
    allCategories: string;
    buyNow: string;
    addToCart: string;
    backToStore: string;
    stock: string;
    outOfStock: string;
    lowStock: string;
    color: string;
    size: string;
    qty: string;
    fullName: string;
    phone: string;
    wilayaLabel: string;
    communeLabel: string;
    homeDelivery: string;
    stopDesk: string;
    contactTimeLabel: string;
    contactAny: string;
    contactMorning: string;
    contactEvening: string;
    contactWhatsapp: string;
    promoPlaceholder: string;
    applyPromo: string;
    discountLabel: string;
    subtotal: string;
    shipping: string;
    freeShipping: string;
    freeShippingUnlocked: string;
    freeShippingRemaining: string;
    total: string;
    confirmPurchase: string;
    orderViaWhatsapp: string;
    copyPhone: string;
    copied: string;
    emptyCart: string;
    checkoutCart: string;
    ordersPaused: string;
    orderSuccessTitle: string;
    orderSuccessSub: string;
    trustCod: string;
    trustDelivery: string;
    trustQuality: string;
    faqTitle: string;
    faqSizeQ: string;
    faqSizeA: string;
    faqColorQ: string;
    faqColorA: string;
    faqCodQ: string;
    faqCodA: string;
    privacyLink: string;
    privacyTitle: string;
  }
> = {
  ar: {
    heroKicker: "تشكيلة مختارة من الأحذية والملابس العصرية",
    heroTitle: "اطلب منتجاتك بسهولة مع توصيل مباشر إلى باب منزلك",
    heroSubtitle:
      "اختر المنتج واللون والمقاس المناسب، وأكد طلبك خلال ثوانٍ مع خدمة الدفع عند الاستلام وتوصيل منظم إلى مختلف الولايات.",
    searchPlaceholder: "ابحث عن حذاء أو قطعة ملابس...",
    cart: "السلة",
    settings: "الإعدادات",
    allCategories: "جميع المنتجات",
    buyNow: "اطلب الآن",
    addToCart: "أضف إلى السلة",
    backToStore: "العودة إلى المتجر",
    stock: "متوفر",
    outOfStock: "نفد المخزون",
    lowStock: "كمية محدودة",
    color: "اللون",
    size: "المقاس",
    qty: "الكمية",
    fullName: "الاسم الكامل *",
    phone: "رقم الهاتف *",
    wilayaLabel: "اختر الولاية أو البلد",
    communeLabel: "البلدية / المدينة / المنطقة",
    homeDelivery: "توصيل للمنزل",
    stopDesk: "مكتب Stop Desk",
    contactTimeLabel: "أفضل وقت للتواصل والتأكيد",
    contactAny: "أي وقت مناسب",
    contactMorning: "صباحاً (9:00 - 13:00)",
    contactEvening: "مساءً (14:00 - 20:00)",
    contactWhatsapp: "رسالة واتساب أولاً",
    promoPlaceholder: "كود الخصم (اختياري)",
    applyPromo: "تطبيق",
    discountLabel: "الخصم",
    subtotal: "مجموع المنتجات",
    shipping: "تكلفة التوصيل",
    freeShipping: "شحن مجاني",
    freeShippingUnlocked: "🎉 رائع! لقد حصلت على شحن مجاني.",
    freeShippingRemaining: "أضف بقيمة {amount} {currency} للحصول على شحن مجاني.",
    total: "الإجمالي المستحق",
    confirmPurchase: "تأكيد الطلب الآن",
    orderViaWhatsapp: "إرسال تفاصيل الطلب عبر واتساب",
    copyPhone: "نسخ الرقم",
    copied: "✓ تم النسخ",
    emptyCart: "سلة التسوق فارغة حالياً؛ أضف منتجاتك للبدء.",
    checkoutCart: "إتمام طلب السلة",
    ordersPaused: "تم إيقاف استقبال الطلبات مؤقتاً من إعدادات المتجر.",
    orderSuccessTitle: "تم تسجيل طلبك بنجاح",
    orderSuccessSub:
      "شكراً لتسوقك معنا. سيتواصل معك فريقنا قريباً لتأكيد المقاس والعنوان وموعد التوصيل.",
    trustCod: "الدفع عند الاستلام",
    trustDelivery: "توصيل سريع ومنظم",
    trustQuality: "جودة مضمونة وسهولة الاستبدال",
    faqTitle: "أسئلة شائعة",
    faqSizeQ: "ماذا أفعل إذا لم يكن المقاس مناسباً بعد الاستلام؟",
    faqSizeA:
      "يمكنك طلب استبدال المقاس خلال 48 ساعة من الاستلام بشرط أن يكون المنتج بحالته الأصلية وغير مستعمل.",
    faqColorQ: "هل ألوان ومقاسات المنتجات واضحة ومطابقة للواقع؟",
    faqColorA:
      "نعرض الألوان والمقاسات المتاحة لكل منتج بوضوح، وقد يظهر اختلاف بسيط في درجة اللون حسب شاشة العرض.",
    faqCodQ: "كيف يتم الدفع وشحن الطلب؟",
    faqCodA:
      "يتم تأكيد طلبك أولاً ثم إرساله عبر شركة التوصيل إلى المنزل أو مكتب Stop Desk مع الدفع عند الاستلام.",
    privacyLink: "سياسة الخصوصية والاستبدال والشحن",
    privacyTitle: "سياسة الخصوصية والاستبدال والشحن",
  },
  fr: {
    heroKicker: "Chaussures & vêtements sélectionnés avec soin",
    heroTitle: "Commandez facilement, livré directement chez vous",
    heroSubtitle:
      "Choisissez votre produit, couleur et taille, et confirmez votre commande en quelques secondes avec paiement à la livraison.",
    searchPlaceholder: "Rechercher une chaussure ou un vêtement...",
    cart: "Panier",
    settings: "Paramètres",
    allCategories: "Tout voir",
    buyNow: "Acheter",
    addToCart: "Ajouter au panier",
    backToStore: "Retour à la boutique",
    stock: "En stock",
    outOfStock: "Rupture de stock",
    lowStock: "Stock limité",
    color: "Couleur",
    size: "Taille",
    qty: "Quantité",
    fullName: "Nom complet *",
    phone: "Numéro de téléphone *",
    wilayaLabel: "Choisir la wilaya ou le pays",
    communeLabel: "Commune / Ville / Localité",
    homeDelivery: "Livraison à domicile",
    stopDesk: "Agence Stop Desk",
    contactTimeLabel: "Meilleur moment pour vous appeler",
    contactAny: "À tout moment",
    contactMorning: "Matin (9h - 13h)",
    contactEvening: "Soir (14h - 20h)",
    contactWhatsapp: "Message WhatsApp d'abord",
    promoPlaceholder: "Code promo (optionnel)",
    applyPromo: "Appliquer",
    discountLabel: "Remise",
    subtotal: "Sous-total",
    shipping: "Frais de livraison",
    freeShipping: "Offert",
    freeShippingUnlocked: "🎉 Livraison gratuite débloquée !",
    freeShippingRemaining:
      "Ajoutez {amount} {currency} pour la livraison gratuite.",
    total: "Total à régler",
    confirmPurchase: "Confirmer ma commande",
    orderViaWhatsapp: "Envoyer via WhatsApp",
    copyPhone: "Copier",
    copied: "✓ Copié",
    emptyCart: "Votre panier est vide pour le moment.",
    checkoutCart: "Finaliser le panier",
    ordersPaused: "La prise de commandes est temporairement suspendue.",
    orderSuccessTitle: "Votre commande est confirmée",
    orderSuccessSub:
      "Merci pour votre confiance. Notre équipe vous contactera prochainement pour confirmer la taille et l'expédition.",
    trustCod: "Paiement à la livraison",
    trustDelivery: "Livraison rapide et soignée",
    trustQuality: "Échange simple & qualité",
    faqTitle: "Questions fréquentes",
    faqSizeQ: "Que faire si la taille ne convient pas ?",
    faqSizeA:
      "Vous pouvez demander un échange de taille sous 48h après réception si l'article est intact et non porté.",
    faqColorQ: "Les couleurs et matières sont-elles conformes ?",
    faqColorA:
      "Les matières, couleurs et tailles sont indiquées sur chaque fiche ; une légère variation d'affichage reste possible.",
    faqCodQ: "Comment se passe le paiement et la livraison ?",
    faqCodA:
      "Après confirmation téléphonique, le colis est expédié à domicile ou en Stop Desk avec paiement à la réception.",
    privacyLink: "Confidentialité, échange & livraison",
    privacyTitle: "Confidentialité, échange & livraison",
  },
  en: {
    heroKicker: "Curated footwear & apparel crafted for comfort",
    heroTitle: "Shop effortlessly with direct delivery to your door",
    heroSubtitle:
      "Pick your item, color, and size, and confirm your order in seconds with cash on delivery and organized shipping.",
    searchPlaceholder: "Search shoes or clothing...",
    cart: "Cart",
    settings: "Settings",
    allCategories: "All Products",
    buyNow: "Buy Now",
    addToCart: "Add to Cart",
    backToStore: "Back to Store",
    stock: "In stock",
    outOfStock: "Out of stock",
    lowStock: "Low stock",
    color: "Color",
    size: "Size",
    qty: "Quantity",
    fullName: "Full Name *",
    phone: "Phone Number *",
    wilayaLabel: "Select Wilaya or Country",
    communeLabel: "Commune / City / Area",
    homeDelivery: "Home Delivery",
    stopDesk: "Stop Desk",
    contactTimeLabel: "Best time to contact you",
    contactAny: "Any time",
    contactMorning: "Morning (9am - 1pm)",
    contactEvening: "Evening (2pm - 8pm)",
    contactWhatsapp: "WhatsApp message first",
    promoPlaceholder: "Promo code (optional)",
    applyPromo: "Apply",
    discountLabel: "Discount",
    subtotal: "Subtotal",
    shipping: "Shipping",
    freeShipping: "Free",
    freeShippingUnlocked: "🎉 Free shipping unlocked!",
    freeShippingRemaining:
      "Add {amount} {currency} more to unlock free shipping.",
    total: "Total Due",
    confirmPurchase: "Confirm Order Now",
    orderViaWhatsapp: "Send Details on WhatsApp",
    copyPhone: "Copy",
    copied: "✓ Copied",
    emptyCart: "Your cart is currently empty.",
    checkoutCart: "Checkout Cart",
    ordersPaused: "New orders are temporarily paused in store settings.",
    orderSuccessTitle: "Your Order Is Confirmed",
    orderSuccessSub:
      "Thank you for shopping with us. Our team will reach out shortly to confirm your size and shipment.",
    trustCod: "Cash on Delivery",
    trustDelivery: "Fast & Reliable Delivery",
    trustQuality: "Easy Size Exchange",
    faqTitle: "Frequently Asked Questions",
    faqSizeQ: "What if the size does not fit after delivery?",
    faqSizeA:
      "You can request a size exchange within 48 hours of delivery as long as the item is unworn and in its original condition.",
    faqColorQ: "Are colors and materials accurately described?",
    faqColorA:
      "Each product lists its available colors, sizes, and material details; minor screen shade differences may occur.",
    faqCodQ: "How do payment and delivery work?",
    faqCodA:
      "Once confirmed, your order ships to your home or Stop Desk with cash payment upon delivery.",
    privacyLink: "Privacy, exchange & shipping policy",
    privacyTitle: "Privacy, Exchange & Shipping Policy",
  },
};

const ALGERIA_69_WILAYAS: WilayaEntry[] = [
  { code: "01", ar: "أدرار", fr: "Adrar", home: 1200, desk: 850, communes: ["أدرار", "رقان", "تسابيت", "أولف", "أوقروت", "فنوغيل", "تيمي"] },
  { code: "02", ar: "الشلف", fr: "Chlef", home: 700, desk: 450, communes: ["الشلف", "تنس", "أبو الحسن", "وادي الفضة", "بوقادير", "الزبوجة", "الكريمية", "تاوقريت"] },
  { code: "03", ar: "الأغواط", fr: "Laghouat", home: 850, desk: 550, communes: ["الأغواط", "حاسي الرمل", "عين ماضي", "قصر الحيران", "سيدي مخلوف", "تاجموت", "بريدة"] },
  { code: "04", ar: "أم البواقي", fr: "Oum El Bouaghi", home: 750, desk: 450, communes: ["أم البواقي", "عين مليلة", "عين البيضاء", "عين كرشة", "مسكيانة", "فكيرينة", "سيڨوس"] },
  { code: "05", ar: "باتنة", fr: "Batna", home: 750, desk: 450, communes: ["باتنة", "مروانة", "عين التوتة", "أريس", "نقاوس", "تازولت", "سريانة", "رأس العيون"] },
  { code: "06", ar: "بجاية", fr: "Béjaïa", home: 750, desk: 450, communes: ["بجاية", "أقبو", "سيدي عيش", "خراطة", "أميزور", "تازملت", "تيشي", "صدوق"] },
  { code: "07", ar: "بسكرة", fr: "Biskra", home: 850, desk: 550, communes: ["بسكرة", "طولقة", "سيدي عقبة", "أولاد جلال", "زريبة الوادي", "فوغالة", "مشونش"] },
  { code: "08", ar: "بشار", fr: "Béchar", home: 1100, desk: 750, communes: ["بشار", "القنادسة", "العبادلة", "بني ونيف", "تاغيت", "لحمر", "مشرع هواري بومدين"] },
  { code: "09", ar: "البليدة", fr: "Blida", home: 600, desk: 350, communes: ["البليدة", "بوفاريك", "الأربعاء", "مفتاح", "بني مراد", "وادي العلايق", "العفرون", "موزاية"] },
  { code: "10", ar: "البويرة", fr: "Bouira", home: 700, desk: 450, communes: ["البويرة", "الأخضرية", "سور الغزلان", "بشلول", "مشدالة", "عين بسام", "الهاشمية"] },
  { code: "11", ar: "تمنراست", fr: "Tamanrasset", home: 1400, desk: 1000, communes: ["تمنراست", "تازروك", "إدلس", "أبلسة", "عين أمقل"] },
  { code: "12", ar: "تبسة", fr: "Tébessa", home: 850, desk: 550, communes: ["تبسة", "الشريعة", "الونزة", "مرسط", "الماء الأبيض", "العقلة", "حمامات"] },
  { code: "13", ar: "تلمسان", fr: "Tlemcen", home: 800, desk: 500, communes: ["تلمسان", "مغنية", "الغزوات", "سبدو", "رمشي", "الحناية", "ندرومة", "المنصورة"] },
  { code: "14", ar: "تيارت", fr: "Tiaret", home: 750, desk: 450, communes: ["تيارت", "سوقر", "مهدية", "فرندة", "رحوية", "عين الذهب", "دحموني", "السوعية"] },
  { code: "15", ar: "تيزي وزو", fr: "Tizi Ouzou", home: 750, desk: 450, communes: ["تيزي وزو", "عزازقة", "الأربعاء ناث إيراثن", "ذراع الميزان", "بوغني", "مقلع", "تيقزيرت", "عين الحمام"] },
  {
    code: "16",
    ar: "الجزائر",
    fr: "Alger",
    home: 550,
    desk: 300,
    communes: [
      "الجزائر الوسطى", "سيدي امحمد", "المدنية", "بلوزداد", "حسين داي", "القبة", "المقراني", "باش جراح",
      "الحراش", "وادي السمار", "المحمدية", "برج الكيفان", "الدار البيضاء", "باب الزوار", "عين طاية", "برج البحري",
      "المرسى", "رويبة", "رغاية", "بئر مراد رايس", "جسر قسنطينة", "حيدرة", "بئر توتة", "تسالة المرجة",
      "أولاد فايت", "الشراقة", "دالي إبراهيم", "الحمامات", "الرايس حميدو", "بوزريعة", "بن عكنون", "الأبيار",
      "باب الوادي", "بولوغين", "وادي قريش", "القصبة", "المرادية", "بئر خادم", "سيدي موسى", "الكاليتوس",
      "براقي", "هراوة", "السويدانية", "السطاوالي", "زرالدة", "معالمة", "الرحمانية", "خرايسية",
      "دويرة", "بابا حسن", "عمرية", "العاشور",
    ],
  },
  { code: "17", ar: "الجلفة", fr: "Djelfa", home: 850, desk: 550, communes: ["الجلفة", "حاسي بحبح", "الشارف", "الإدريسية", "دار الشيوخ", "حد الصحاري", "فيض البطمة"] },
  { code: "18", ar: "جيجل", fr: "Jijel", home: 750, desk: 450, communes: ["جيجل", "الطاهير", "الميلية", "زيامة منصورية", "الشقفة", "العوانة", "سيدي معروف"] },
  { code: "19", ar: "سطيف", fr: "Sétif", home: 700, desk: 450, communes: ["سطيف", "العلمة", "عين ولمان", "بوقاعة", "صالح باي", "بني عزيز", "حمام قرقور", "عين أرنات"] },
  { code: "20", ar: "سعيدة", fr: "Saïda", home: 800, desk: 500, communes: ["سعيدة", "الحساسنة", "عين الحجر", "يوب", "سيدي بوبكر", "أولاد خالد"] },
  { code: "21", ar: "سكيكدة", fr: "Skikda", home: 750, desk: 450, communes: ["سكيكدة", "عزابة", "القل", "تمالوس", "الحروش", "رمضان جمال", "بن عزوز"] },
  { code: "22", ar: "سيدي بلعباس", fr: "Sidi Bel Abbès", home: 800, desk: 500, communes: ["سيدي بلعباس", "تلاغ", "بن باديس", "سفيزف", "مرحوم", "رأس الماء", "تنيرة"] },
  { code: "23", ar: "عنابة", fr: "Annaba", home: 750, desk: 450, communes: ["عنابة", "الحجار", "البوني", "برحال", "شطايبي", "عين الباردة", "العلم"] },
  { code: "24", ar: "قالمة", fr: "Guelma", home: 750, desk: 450, communes: ["قالمة", "وادي الزناتي", "بوشقوف", "حمام دباغ", "قلعة بوصبع", "هليوبوليس"] },
  { code: "25", ar: "قسنطينة", fr: "Constantine", home: 700, desk: 450, communes: ["قسنطينة", "الخروب", "عين عبيد", "حامة بوزيان", "زيغود يوسف", "ديدوش مراد", "ابن زياد", "علي منجلي"] },
  { code: "26", ar: "المدية", fr: "Médéa", home: 700, desk: 450, communes: ["المدية", "البرواقية", "بني سليمان", "عزيز", "تابلاط", "سي المحجوب", "وادي حربيل"] },
  { code: "27", ar: "مستغانم", fr: "Mostaganem", home: 750, desk: 450, communes: ["مستغانم", "ماسرة", "سيدي علي", "حاسي ماماش", "عين تادلس", "عشعاشة", "خير الدين"] },
  { code: "28", ar: "المسيلة", fr: "M'Sila", home: 800, desk: 500, communes: ["المسيلة", "سيدي عيسى", "مقرة", "حمام الضلعة", "أولاد دراج", "شلال", "برهوم"] },
  { code: "29", ar: "معسكر", fr: "Mascara", home: 750, desk: 450, communes: ["معسكر", "المحمدية", "سيق", "تيغنيف", "غريس", "وادي الأبطال", "بوحنيفية"] },
  { code: "30", ar: "ورقلة", fr: "Ouargla", home: 950, desk: 650, communes: ["ورقلة", "حاسي مسعود", "البرمة", "سيدي خويلد", "الرويسات", "أنقوسة", "الطيبات"] },
  { code: "31", ar: "وهران", fr: "Oran", home: 700, desk: 450, communes: ["وهران", "بئر الجير", "السانيا", "أرزيو", "عين الترك", "قديل", "وادي تليلات", "بطيوة"] },
  { code: "32", ar: "البيض", fr: "El Bayadh", home: 950, desk: 650, communes: ["البيض", "بريزينة", "بوقطب", "الرقاصة", "بوعلام", "شلالة"] },
  { code: "33", ar: "إليزي", fr: "Illizi", home: 1350, desk: 950, communes: ["إليزي", "إن أمناس", "برج عمر إدريس", "دبداب"] },
  { code: "34", ar: "برج بوعريريج", fr: "Bordj Bou Arréridj", home: 700, desk: 450, communes: ["برج بوعريريج", "رأس الوادي", "المنصورة", "مجانة", "برج الغدير", "عين تاغروت"] },
  { code: "35", ar: "بومرداس", fr: "Boumerdès", home: 650, desk: 400, communes: ["بومرداس", "الثنية", "برج منايل", "دلس", "خميستي", "بودواو", "الناصرية", "يسر"] },
  { code: "36", ar: "الطارف", fr: "El Tarf", home: 800, desk: 500, communes: ["الطارف", "القالة", "بن مهيدي", "البسباس", "ذرعان", "بوثلجة"] },
  { code: "37", ar: "تندوف", fr: "Tindouf", home: 1300, desk: 900, communes: ["تندوف", "أم العسل"] },
  { code: "38", ar: "تيسمسيلت", fr: "Tissemsilt", home: 750, desk: 450, communes: ["تيسمسيلت", "ثنية الأحد", "برج بونعامة", "لرجم", "خميستي", "عماري"] },
  { code: "39", ar: "الوادي", fr: "El Oued", home: 950, desk: 650, communes: ["الوادي", "الرباح", "الدبيلة", "جامعة", "المغير", "أم الطيور", "حاسي خليفة"] },
  { code: "40", ar: "خنشلة", fr: "Khenchela", home: 800, desk: 500, communes: ["خنشلة", "قايس", "ششار", "أولاد رشاش", "بابار", "بوحمامة"] },
  { code: "41", ar: "سوق أهراس", fr: "Souk Ahras", home: 800, desk: 500, communes: ["سوق أهراس", "سدراتة", "مداوروش", "تاورة", "الحدادة", "أم العظائم"] },
  { code: "42", ar: "تيبازة", fr: "Tipaza", home: 650, desk: 400, communes: ["تيبازة", "القليعة", "شرشال", "حجوط", "فوكة", "بواسماعيل", "قوراية", "الداموس"] },
  { code: "43", ar: "ميلة", fr: "Mila", home: 750, desk: 450, communes: ["ميلة", "شلغوم العيد", "فرجيوة", "تاجنانت", "وادي النجاء", "ترعي باينان"] },
  { code: "44", ar: "عين الدفلى", fr: "Aïn Defla", home: 700, desk: 450, communes: ["عين الدفلى", "خميس مليانة", "العطاف", "مليانة", "جندل", "روينة", "برج الأمير خالد"] },
  { code: "45", ar: "النعامة", fr: "Naâma", home: 950, desk: 650, communes: ["النعامة", "المشرية", "عين الصفراء", "مغرار", "عسلة", "تيوت"] },
  { code: "46", ar: "عين تموشنت", fr: "Aïn Témouchent", home: 750, desk: 450, communes: ["عين تموشنت", "بني صاف", "حمام بوحجر", "المالح", "العامرية", "تارقة"] },
  { code: "47", ar: "غرداية", fr: "Ghardaïa", home: 950, desk: 650, communes: ["غرداية", "متليلي", "المنيعة", "القرارة", "بريان", "العطف", "ضاية بن ضحوة"] },
  { code: "48", ar: "غليزان", fr: "Relizane", home: 750, desk: 450, communes: ["غليزان", "وادي رهيو", "مازونة", "الحمادنة", "عمي موسى", "جديوية", "منداس"] },
  { code: "49", ar: "تيميمون", fr: "Timimoun", home: 1200, desk: 850, communes: ["تيميمون", "أولاد سعيد", "تنركوك", "شروين", "تالة"] },
  { code: "50", ar: "برج باجي مختار", fr: "Bordj Badji Mokhtar", home: 1450, desk: 1050, communes: ["برج باجي مختار", "تيمياوين"] },
  { code: "51", ar: "أولاد جلال", fr: "Ouled Djellal", home: 850, desk: 550, communes: ["أولاد جلال", "سيدي خالد", "الدوسن", "رأس الميعاد"] },
  { code: "52", ar: "بني عباس", fr: "Béni Abbès", home: 1200, desk: 850, communes: ["بني عباس", "الواتة", "كرزاز", "إقلي", "تامترت"] },
  { code: "53", ar: "عين صالح", fr: "In Salah", home: 1300, desk: 900, communes: ["عين صالح", "فقارة الزوى", "عين غار"] },
  { code: "54", ar: "عين قزام", fr: "In Guezzam", home: 1450, desk: 1050, communes: ["عين قزام", "تين زواتين"] },
  { code: "55", ar: "تقرت", fr: "Touggourt", home: 950, desk: 650, communes: ["تقرت", "تماسين", "الحجيرة", "المقارين", "الطيبات", "النزلة"] },
  { code: "56", ar: "جانت", fr: "Djanet", home: 1400, desk: 1000, communes: ["جانت", "برج الحواس"] },
  { code: "57", ar: "المغير", fr: "El M'Ghair", home: 950, desk: 650, communes: ["المغير", "جامعة", "سيدي خليل", "أم الطيور", "سطيل"] },
  { code: "58", ar: "المنيعة", fr: "El Meniaa", home: 1050, desk: 750, communes: ["المنيعة", "حاسي القارة", "حاسي الفحل"] },
  { code: "59", ar: "أفلو", fr: "Aflou", home: 850, desk: 550, communes: ["أفلو", "قلتة سيدي سعد", "عين سيدي علي", "البيضاء", "الغيشة", "الحاج مشري", "سبقاق", "وادي مرة", "وادي مزي"] },
  { code: "60", ar: "بريكة", fr: "Barika", home: 750, desk: 450, communes: ["بريكة", "بيطام", "عزيل عبد القادر", "تيلاطو", "سقانة", "الجزار", "إمدوكل", "أولاد عمار"] },
  { code: "61", ar: "القنطرة", fr: "El Kantara", home: 850, desk: 550, communes: ["القنطرة", "عين زعطوط", "برانيس", "الوطاية", "جمورة"] },
  { code: "62", ar: "بئر العاتر", fr: "Bir El Ater", home: 850, desk: 550, communes: ["بئر العاتر", "نقرين", "العقلة المالحة", "فركان"] },
  { code: "63", ar: "العريشة", fr: "El Aricha", home: 800, desk: 500, communes: ["العريشة", "القور", "سيدي الجيلالي", "البويهي"] },
  { code: "64", ar: "قصر الشلالة", fr: "Ksar Chellala", home: 750, desk: 450, communes: ["قصر الشلالة", "زمالة الأمير عبد القادر", "الرشايقة", "حمادية", "سرغين", "بوقرة"] },
  { code: "65", ar: "عين وسارة", fr: "Aïn Ouessara", home: 800, desk: 500, communes: ["عين وسارة", "بيرين", "بويرة الأحداب", "الخميس", "سيدي لعجال", "حد الصحاري", "قرنيني", "بنهار", "حاسي فدول", "عين فقه"] },
  { code: "66", ar: "مسعد", fr: "Messaad", home: 850, desk: 550, communes: ["مسعد", "سد الرحال", "فيض البطمة", "قطارة", "سلمانة", "أم العظام", "دلدول", "عمورة"] },
  { code: "67", ar: "قصر البخاري", fr: "Ksar El Boukhari", home: 700, desk: 450, communes: ["قصر البخاري", "أولاد امعرف", "عين بوسيف", "دراق", "بوعيش", "شلالة العذاورة", "بوغار", "عزيز", "الشهبونية", "بوغزول", "العوينات"] },
  { code: "68", ar: "بوسعادة", fr: "Bou Saâda", home: 800, desk: 500, communes: ["بوسعادة", "خبانة", "مسيف", "أولاد سيدي ابراهيم", "سيدي عامر", "بن سرور", "أولاد سليمان", "الهامل", "محمد بوضياف", "عين الملح", "سليم", "جبل مساعد"] },
  { code: "69", ar: "الأبيض سيدي الشيخ", fr: "El Abiodh Sidi Cheikh", home: 950, desk: 650, communes: ["الأبيض سيدي الشيخ", "عين العراك", "اربوات", "بوسمغون", "شلالة", "البنود", "المحرة"] },
];

const DEFAULT_COURIERS: CourierCompany[] = [
  {
    id: "courier-yalidine",
    providerName: "Yalidine Express",
    apiUrl: "https://api.yalidine.app/v1/parcels/",
    apiId: "",
    apiToken: "",
    autoSync: false,
  },
  {
    id: "courier-zr",
    providerName: "ZR Express",
    apiUrl: "https://procolis.com/api_v1/add_colis",
    apiId: "",
    apiToken: "",
    autoSync: false,
  },
];

const INITIAL_STORE: StoreData = {
  exportedAt: "2026-12-11T00:00:00.000Z",
  products: [
    {
      id: "prod-101",
      name: "حذاء رياضي يومي مريح",
      category: "أحذية",
      price: 5400,
      oldPrice: 6800,
      badge: "الأكثر مبيعاً",
      description:
        "حذاء عملي بتصميم حديث ونعل مرن مريح للاستخدام اليومي، يجمع بين الثبات والراحة، مع توفر عدة ألوان ومقاسات وخيار الدفع عند الاستلام.",
      images: [
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1400&q=92",
        "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1400&q=92",
      ],
      colors: ["أسود", "أبيض", "أحمر"],
      sizes: ["40", "41", "42", "43", "44"],
      stock: 24,
    },
    {
      id: "prod-102",
      name: "جاكيت عملي مقاوم للرياح",
      category: "ملابس",
      price: 7200,
      oldPrice: 8500,
      badge: "تشكيلة جديدة",
      description:
        "جاكيت بقصّة عملية وخامة مناسبة للتنقل اليومي، يوفر راحة وحماية جيدة مع إمكانية اختيار اللون والمقاس بسهولة.",
      images: [
        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1400&q=92",
        "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1400&q=92",
      ],
      colors: ["بيج", "أسود", "زيتي"],
      sizes: ["M", "L", "XL", "XXL"],
      stock: 15,
    },
    {
      id: "prod-103",
      name: "حذاء مشي خفيف للمدينة",
      category: "أحذية",
      price: 4900,
      oldPrice: 5900,
      badge: "عرض خاص",
      description:
        "حذاء خفيف الوزن ومريح للمشي الطويل والعمل اليومي، متوفر بمقاسات متعددة وألوان عملية يسهل تنسيقها مع مختلف الملابس.",
      images: [
        "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1400&q=92",
        "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1400&q=92",
      ],
      colors: ["رمادي", "أسود"],
      sizes: ["39", "40", "41", "42", "43"],
      stock: 30,
    },
    {
      id: "prod-104",
      name: "هودي قطني مريح بقبعة",
      category: "ملابس",
      price: 4300,
      oldPrice: 5200,
      badge: "مختار",
      description:
        "هودي مريح بقصّة عصرية وخامة قطنية ناعمة للاستخدام اليومي، مناسب للخروج والمشاوير السريعة.",
      images: [
        "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1400&q=92",
      ],
      colors: ["أسود", "كحلي", "رمادي"],
      sizes: ["M", "L", "XL"],
      stock: 20,
    },
  ],
  orders: [],
  courier: DEFAULT_COURIERS[0],
  couriers: DEFAULT_COURIERS,
  wilayaPrices: {},
  customDestinations: [],
  settings: {
    storeName: "متجر النخبة للأحذية والملابس",
    storeTagline: "أحذية وملابس عصرية · دفع عند الاستلام وتوصيل سريع",
    announcementText:
      "الدفع عند الاستلام · توصيل إلى 69 وجهة · استبدال المقاس خلال 48 ساعة",
    supportPhone: "0550 00 00 00",
    currency: "DZD",
    storeLanguage: "ar",
    theme: "royal",
    logoUrl: "",
    heroBackgroundUrl: "",
    socialLinks: {
      facebook: "https://facebook.com",
      instagram: "https://instagram.com",
      tiktok: "https://tiktok.com",
      youtube: "https://youtube.com",
      whatsapp: "https://wa.me/213550000000",
    },
    marketing: {
      facebookPixelId: "",
      tiktokPixelId: "",
      metaAdsToken: "",
      tiktokAdsToken: "",
      whatsappNumber: "213550000000",
      orderSoundEnabled: true,
    },
    policies: {
      returnPolicy:
        "يمكنك طلب استبدال المقاس خلال 48 ساعة من الاستلام بشرط بقاء المنتج بحالته الأصلية وغير مستعمل.",
      shippingNote:
        "يتم تأكيد الطلب والمقاس والبلدية قبل الإرسال ويصلك الطرد إلى المنزل أو مكتب Stop Desk.",
      privacyPolicy:
        "نحافظ على خصوصية بياناتك ونستخدم الاسم والهاتف والعنوان فقط لتأكيد الطلب وإيصاله إليك.",
      codEnabled: true,
      freeShippingThreshold: 12000,
      pauseOrders: false,
      promoCode: "ELITE10",
      promoDiscountPercent: 10,
      adminPin: "",
    },
  },
};

function sanitizeStoreData(raw: StoreData): StoreData {
  const safeProducts = Array.isArray(raw.products)
    ? raw.products.map((p) => ({
        ...p,
        images: sanitizeProductImages(p.images),
      }))
    : INITIAL_STORE.products;

  return {
    ...raw,
    products: safeProducts,
    settings: {
      ...raw.settings,
      logoUrl: raw.settings?.logoUrl
        ? sanitizeImageSrc(raw.settings.logoUrl, "")
        : "",
      heroBackgroundUrl: raw.settings?.heroBackgroundUrl
        ? sanitizeImageSrc(raw.settings.heroBackgroundUrl, "")
        : "",
    },
  };
}

const STORAGE_KEY = "elite_store_tags_v18";

function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.75 14.08c-.24.68-1.41 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.15-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.71-.17 1.39z" />
    </svg>
  );
}

function FacebookIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.8V22h3.3z" />
    </svg>
  );
}

function TikTokIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function playOrderAlertSound() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.13;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  } catch {
    // تجاهل
  }
}

function trackPixelEvent(
  eventName: "PageView" | "ViewContent" | "Purchase",
  fbPixelId: string,
  ttPixelId: string,
  payload?: { value?: number; currency?: string; contentName?: string }
) {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (ev: string, data?: Record<string, unknown>) => void };
  };

  if (fbPixelId.trim() && typeof w.fbq === "function") {
    if (eventName === "PageView") w.fbq("track", "PageView");
    else if (eventName === "ViewContent") {
      w.fbq("track", "ViewContent", {
        content_name: payload?.contentName || "",
        value: payload?.value || 0,
        currency: payload?.currency || "DZD",
      });
    } else if (eventName === "Purchase") {
      w.fbq("track", "Purchase", {
        value: payload?.value || 0,
        currency: payload?.currency || "DZD",
      });
    }
  }

  if (ttPixelId.trim() && w.ttq && typeof w.ttq.track === "function") {
    if (eventName === "PageView") w.ttq.track("Browse");
    else if (eventName === "ViewContent") {
      w.ttq.track("ViewContent", {
        content_name: payload?.contentName || "",
        value: payload?.value || 0,
        currency: payload?.currency || "DZD",
      });
    } else if (eventName === "Purchase") {
      w.ttq.track("CompletePayment", {
        value: payload?.value || 0,
        currency: payload?.currency || "DZD",
      });
    }
  }
}

export default function HomePage() {
  const [store, setStore] = useState<StoreData>(INITIAL_STORE);
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(INITIAL_STORE, null, 2)
  );
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [wilayaSearch, setWilayaSearch] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editImagesInputRef = useRef<HTMLInputElement | null>(null);
  const newImagesInputRef = useRef<HTMLInputElement | null>(null);
  const [feedbackCard, setFeedbackCard] = useState<FeedbackCard | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const notifyFeedback = (
    type: "success" | "error",
    message: string,
    title?: string
  ) => {
    if (feedbackTimerRef.current && typeof window !== "undefined") {
      window.clearTimeout(feedbackTimerRef.current);
    }
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setFeedbackCard({
      id,
      type,
      title:
        title ||
        (type === "success" ? "✓ تم بنجاح" : "✕ تنبيه / خطأ في الإدخال"),
      message,
    });
    if (typeof window !== "undefined") {
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedbackCard((curr) => (curr?.id === id ? null : curr));
      }, 3800);
    }
  };

  const allDestinations: WilayaEntry[] = useMemo(() => {
    const extras = Array.isArray(store.customDestinations)
      ? store.customDestinations
      : [];
    return [...ALGERIA_69_WILAYAS, ...extras];
  }, [store.customDestinations]);

  const destinationsMap: Record<string, WilayaEntry> = useMemo(
    () => Object.fromEntries(allDestinations.map((w) => [w.code, w])),
    [allDestinations]
  );

  const filteredWilayasForPrices = useMemo(() => {
    const q = wilayaSearch.trim().toLowerCase();
    if (!q) return allDestinations;
    return allDestinations.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.ar.toLowerCase().includes(q) ||
        w.fr.toLowerCase().includes(q)
    );
  }, [allDestinations, wilayaSearch]);

  const [newCountryCode, setNewCountryCode] = useState("");
  const [newCountryAr, setNewCountryAr] = useState("");
  const [newCountryFr, setNewCountryFr] = useState("");
  const [newCountryHomePrice, setNewCountryHomePrice] = useState("1000");
  const [newCountryDeskPrice, setNewCountryDeskPrice] = useState("700");
  const [newCountryCitiesText, setNewCountryCitiesText] = useState("");

  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [prodImgIdx, setProdImgIdx] = useState(0);
  const [prodColor, setProdColor] = useState("");
  const [prodSize, setProdSize] = useState("");
  const [prodQty, setProdQty] = useState(1);

  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutFromCart, setCheckoutFromCart] = useState(false);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerWilaya, setBuyerWilaya] = useState("16");
  const [buyerCommune, setBuyerCommune] = useState(
    ALGERIA_69_WILAYAS.find((w) => w.code === "16")?.communes[0] ||
      "الجزائر الوسطى"
  );
  const [buyerDelivery, setBuyerDelivery] = useState<"home" | "stopdesk">("home");
  const [contactTime, setContactTime] = useState<ContactTimePref>("any");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState("");
  const [orderError, setOrderError] = useState("");

  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilterKey>("all");
  const [dispatchingOrderId, setDispatchingOrderId] = useState<string | null>(
    null
  );

  const [phoneOrdName, setPhoneOrdName] = useState("");
  const [phoneOrdPhone, setPhoneOrdPhone] = useState("");
  const [phoneOrdWilaya, setPhoneOrdWilaya] = useState("16");
  const [phoneOrdCommune, setPhoneOrdCommune] = useState(
    ALGERIA_69_WILAYAS.find((w) => w.code === "16")?.communes[0] ||
      "الجزائر الوسطى"
  );
  const [phoneOrdDelivery, setPhoneOrdDelivery] = useState<"home" | "stopdesk">(
    "home"
  );
  const [phoneOrdProductId, setPhoneOrdProductId] = useState(
    INITIAL_STORE.products[0]?.id || ""
  );
  const [phoneOrdColor, setPhoneOrdColor] = useState("");
  const [phoneOrdSize, setPhoneOrdSize] = useState("");
  const [phoneOrdQty, setPhoneOrdQty] = useState(1);
  const [phoneOrdCustomPrice, setPhoneOrdCustomPrice] = useState("");

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<
    | "orders"
    | "products"
    | "wilayas"
    | "store"
    | "apps"
    | "policies"
    | "json"
  >("orders");
  const [statsRange, setStatsRange] = useState<StatsRange>("7d");
  const [adminNotice, setAdminNotice] = useState("");

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editOrdName, setEditOrdName] = useState("");
  const [editOrdPhone, setEditOrdPhone] = useState("");
  const [editOrdWilayaCode, setEditOrdWilayaCode] = useState("16");
  const [editOrdCommune, setEditOrdCommune] = useState("");
  const [editOrdDelivery, setEditOrdDelivery] = useState<"home" | "stopdesk">(
    "home"
  );
  const [editOrdItems, setEditOrdItems] = useState<CartItem[]>([]);
  const [editOrdShipping, setEditOrdShipping] = useState(0);
  const [editOrdCustomTotal, setEditOrdCustomTotal] = useState("");

  const [selectedCourierByOrder, setSelectedCourierByOrder] = useState<
    Record<string, string>
  >({});
  const [newCourierName, setNewCourierName] = useState("");
  const [newCourierApiUrl, setNewCourierApiUrl] = useState("");
  const [newCourierApiId, setNewCourierApiId] = useState("");
  const [newCourierApiToken, setNewCourierApiToken] = useState("");

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingProductDraft, setEditingProductDraft] = useState<Product | null>(
    null
  );
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("أحذية");
  const [newPrice, setNewPrice] = useState("");
  const [newOldPrice, setNewOldPrice] = useState("");
  const [newStock, setNewStock] = useState("20");
  const [newBadge, setNewBadge] = useState("جديد");
  const [newImagesList, setNewImagesList] = useState<string[]>([]);
  const [newImageUrlDraft, setNewImageUrlDraft] = useState("");
  const [editImageUrlDraft, setEditImageUrlDraft] = useState("");
  const [colorDraft, setColorDraft] = useState("");
  const [colorsList, setColorsList] = useState<string[]>(["أسود", "أبيض"]);
  const [sizeDraft, setSizeDraft] = useState("");
  const [sizesList, setSizesList] = useState<string[]>(["40", "41", "42", "43"]);
  const [newDesc, setNewDesc] = useState("");

  const lang: LangCode = store.settings?.storeLanguage || "ar";
  const t = I18N[lang] || I18N.ar;
  const isRtl = lang === "ar";
  const currency = store.settings?.currency || "DZD";
  const activeTheme = THEMES[store.settings?.theme || "royal"] || THEMES.royal;

  const socials: SocialLinks = store.settings?.socialLinks || {
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    whatsapp: "",
  };

  const marketing: MarketingSettings = store.settings?.marketing || {
    facebookPixelId: "",
    tiktokPixelId: "",
    metaAdsToken: "",
    tiktokAdsToken: "",
    whatsappNumber: "",
    orderSoundEnabled: true,
  };

  const fbPixelId = marketing.facebookPixelId || "";
  const ttPixelId = marketing.tiktokPixelId || "";

  const getWilayaShippingPrice = (
    code: string,
    delivery: "home" | "stopdesk"
  ) => {
    const base = destinationsMap[code] || allDestinations[0];
    const ov = store.wilayaPrices?.[code];
    if (delivery === "home") {
      return typeof ov?.home === "number" ? ov.home : base?.home ?? 700;
    }
    return typeof ov?.desk === "number" ? ov.desk : base?.desk ?? 450;
  };

  const couriersList: CourierCompany[] = useMemo(() => {
    if (Array.isArray(store.couriers) && store.couriers.length > 0) {
      return store.couriers;
    }
    return store.courier ? [store.courier] : DEFAULT_COURIERS;
  }, [store.couriers, store.courier]);

  const selectedWilayaObj: WilayaEntry = useMemo(
    () => destinationsMap[buyerWilaya] || allDestinations[0],
    [destinationsMap, buyerWilaya, allDestinations]
  );

  const formatWilayaOption = (w: WilayaEntry) =>
    w.isCustomCountry
      ? `🌍 ${w.ar}${w.fr ? ` — ${w.fr}` : ""}`
      : `${w.code} ✦ ${w.ar} — ${w.fr}`;

  const handleWilayaChange = (newCode: string) => {
    setBuyerWilaya(newCode);
    const nextW = destinationsMap[newCode];
    setBuyerCommune(nextW?.communes?.[0] || "");
  };

  const addNewCountryDestination = (e: React.FormEvent) => {
    e.preventDefault();
    const arName = newCountryAr.trim();
    if (!arName) {
      notifyFeedback(
        "error",
        "خطأ: يرجى إدخال اسم البلد أو الوجهة الجديدة."
      );
      return;
    }
    const cleanCode =
      newCountryCode.trim() ||
      `CNT-${Math.floor(100 + Math.random() * 899)}`;
    if (destinationsMap[cleanCode]) {
      notifyFeedback(
        "error",
        `الرمز "${cleanCode}" مستخدم مسبقاً؛ يرجى اختيار رمز آخر.`
      );
      return;
    }
    const cities = newCountryCitiesText
      .split(/[,،\n]+/)
      .map((c) => c.trim())
      .filter(Boolean);

    const created: WilayaEntry = {
      code: cleanCode,
      ar: arName,
      fr: newCountryFr.trim() || arName,
      home: Math.max(0, Number(newCountryHomePrice) || 0),
      desk: Math.max(0, Number(newCountryDeskPrice) || 0),
      communes: cities.length > 0 ? cities : [arName],
      isCustomCountry: true,
    };

    const nextExtras = [
      ...(Array.isArray(store.customDestinations)
        ? store.customDestinations
        : []),
      created,
    ];

    persistStore(
      {
        ...store,
        customDestinations: nextExtras,
      },
      `✓ تمت إضافة البلد/الوجهة "${created.ar}" بنجاح إلى قائمة التوصيل.`
    );

    setNewCountryCode("");
    setNewCountryAr("");
    setNewCountryFr("");
    setNewCountryHomePrice("1000");
    setNewCountryDeskPrice("700");
    setNewCountryCitiesText("");
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StoreData;
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          const cleaned = sanitizeStoreData(parsed);
          setStore(cleaned);
          setJsonText(JSON.stringify(cleaned, null, 2));
          if (cleaned.products[0]?.id) {
            setPhoneOrdProductId(cleaned.products[0].id);
          }
        }
      }
    } catch {
      // تجاهل
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    if (fbPixelId.trim()) {
      const id = fbPixelId.trim();
      const w = window as unknown as {
        fbq?: ((...args: unknown[]) => void) & {
          loaded?: boolean;
          queue?: unknown[][];
          push?: (...args: unknown[]) => void;
        };
        _fbq?: unknown;
      };
      if (!w.fbq) {
        const n = function (...args: unknown[]) {
          if (n.callMethod) n.callMethod(...args);
          else n.queue.push(args);
        } as unknown as ((...args: unknown[]) => void) & {
          callMethod?: (...args: unknown[]) => void;
          queue: unknown[][];
          loaded?: boolean;
          version?: string;
          push: (...args: unknown[]) => void;
        };
        n.queue = [];
        n.loaded = true;
        n.version = "2.0";
        n.push = (...args: unknown[]) => {
          n.queue.push(args);
          return n.queue.length;
        };
        w.fbq = n;
        w._fbq = n;

        const script = document.createElement("script");
        script.async = true;
        script.src = "https://connect.facebook.net/en_US/fbevents.js";
        document.head.appendChild(script);
      }
      w.fbq("init", id);
      w.fbq("track", "PageView");
    }

    if (ttPixelId.trim()) {
      const tid = ttPixelId.trim();
      const w = window as unknown as {
        ttq?: {
          load: (id: string) => void;
          page: () => void;
          track: (ev: string, data?: Record<string, unknown>) => void;
        };
      };
      if (!w.ttq) {
        const script = document.createElement("script");
        script.async = true;
        script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(tid)}`;
        script.onload = () => {
          if (w.ttq && typeof w.ttq.load === "function") {
            w.ttq.load(tid);
            w.ttq.page();
          }
        };
        document.head.appendChild(script);
      } else if (typeof w.ttq.page === "function") {
        w.ttq.page();
      }
    }
  }, [fbPixelId, ttPixelId]);

  const persistStore = (
    next: StoreData,
    msg?: string,
    feedbackType: "success" | "error" = "success"
  ) => {
    const primaryCourier =
      (Array.isArray(next.couriers) && next.couriers[0]) || next.courier;
    const stamped = sanitizeStoreData({
      ...next,
      courier: primaryCourier,
      exportedAt: new Date().toISOString(),
    });
    setStore(stamped);
    setJsonText(JSON.stringify(stamped, null, 2));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      notifyFeedback(
        "error",
        "حجم البيانات كبير جداً للتخزين المحلي؛ يُنصح باستخدام روابط صور مباشرة أو تقليل عدد الصور."
      );
    }
    if (msg) {
      setAdminNotice(msg);
      notifyFeedback(feedbackType, msg);
    }
  };

  const activeProduct = useMemo(
    () => (store.products || []).find((p) => p.id === activeProductId) || null,
    [store.products, activeProductId]
  );

  const openFullProductPage = (prod: Product) => {
    const safeImgs = sanitizeProductImages(prod.images);
    setActiveProductId(prod.id);
    setProdImgIdx(0);
    setProdColor(prod.colors?.[0] || "");
    setProdSize(prod.sizes?.[0] || "");
    setProdQty(1);
    setCheckoutFromCart(false);
    setOrderError("");
    trackPixelEvent("ViewContent", fbPixelId, ttPixelId, {
      contentName: prod.name,
      value: Number(prod.price) || 0,
      currency,
    });
    if (safeImgs.length > 0 && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const addProductToCart = (
    prod: Product,
    color: string,
    size: string,
    qty: number
  ) => {
    const safeImg = sanitizeImageSrc(prod.images?.[0]);
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.id === prod.id && i.color === color && i.size === size
      );
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
        return copy;
      }
      return [
        ...prev,
        {
          id: prod.id,
          name: prod.name,
          price: Number(prod.price) || 0,
          color,
          size,
          qty,
          image: safeImg,
        },
      ];
    });
    setCartOpen(true);
    notifyFeedback("success", `تمت إضافة "${prod.name}" إلى السلة.`);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.qty, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  const activeItemsForOrder: CartItem[] = useMemo(() => {
    if (checkoutFromCart) return cart;
    if (activeProduct) {
      return [
        {
          id: activeProduct.id,
          name: activeProduct.name,
          price: Number(activeProduct.price) || 0,
          color: prodColor,
          size: prodSize,
          qty: prodQty,
          image: sanitizeImageSrc(activeProduct.images?.[0]),
        },
      ];
    }
    return [];
  }, [checkoutFromCart, cart, activeProduct, prodColor, prodSize, prodQty]);

  const setProductQueryParam = (productId: string | number | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (productId !== null && productId !== undefined && productId !== "") {
      url.searchParams.set("product", String(productId));
    } else {
      url.searchParams.delete("product");
    }
    window.history.replaceState({}, "", url.toString());
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const productsList = Array.isArray(store?.products) ? store.products : [];
    if (productsList.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("product");
    if (!targetId) return;

    const matched = productsList.find(
      (item: Product) => String(item?.id) === String(targetId)
    );
    if (matched) {
      openFullProductPage(matched);
    }
  }, [store?.products]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (activeProduct?.id) {
      setProductQueryParam(activeProduct.id);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const hasProductParam = params.has("product");
    const productsList = Array.isArray(store?.products) ? store.products : [];
    if (hasProductParam && productsList.length > 0) {
      setProductQueryParam(null);
    }
  }, [activeProduct, store?.products]);

  const orderSubtotal = activeItemsForOrder.reduce(
    (sum, it) => sum + it.price * it.qty,
    0
  );
  const configuredPromoCode = (store.settings?.policies?.promoCode || "")
    .trim()
    .toUpperCase();
  const configuredPromoPct = Math.min(
    80,
    Math.max(0, Number(store.settings?.policies?.promoDiscountPercent) || 0)
  );
  const orderDiscount =
    appliedPromoCode &&
    configuredPromoCode &&
    appliedPromoCode === configuredPromoCode &&
    configuredPromoPct > 0
      ? Math.round((orderSubtotal * configuredPromoPct) / 100)
      : 0;
  const discountedSubtotal = Math.max(0, orderSubtotal - orderDiscount);

  const freeThreshold =
    Number(store.settings?.policies?.freeShippingThreshold) || 0;
  const rawShipping = getWilayaShippingPrice(buyerWilaya, buyerDelivery);
  const orderShipping =
    !activeItemsForOrder.length ||
    (freeThreshold > 0 && discountedSubtotal >= freeThreshold)
      ? 0
      : rawShipping;
  const orderTotal = discountedSubtotal + orderShipping;

  const handleApplyPromoCode = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromoCode("");
      return;
    }
    if (
      configuredPromoCode &&
      code === configuredPromoCode &&
      configuredPromoPct > 0
    ) {
      setAppliedPromoCode(code);
      notifyFeedback(
        "success",
        `تم تطبيق كود الخصم ${code} (${configuredPromoPct}%).`
      );
    } else {
      setAppliedPromoCode("");
      notifyFeedback("error", "كود الخصم غير صالح أو غير مفعّل.");
    }
  };

  const contactTimeLabelText = (pref?: ContactTimePref) => {
    if (pref === "morning") return t.contactMorning;
    if (pref === "evening") return t.contactEvening;
    if (pref === "whatsapp") return t.contactWhatsapp;
    return t.contactAny;
  };

  const isAdminUrl =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("admin") === "elite2026";

  const handleOpenSettings = () => {
    if (!isAdminUrl) return;
    setAdminNotice("");
    setPinInput("");
    setSettingsOpen(true);
  };

  const openWhatsappWithOrderSummary = () => {
    const rawNum =
      store.settings?.marketing?.whatsappNumber ||
      store.settings?.socialLinks?.whatsapp ||
      store.settings?.supportPhone ||
      "";
    const digits = rawNum.replace(/[^\d]/g, "");
    if (!digits) {
      notifyFeedback(
        "error",
        "يرجى إضافة رقم واتساب في تبويب التطبيقات أولاً."
      );
      return;
    }
    const itemsLines = activeItemsForOrder
      .map(
        (it) =>
          `- ${it.name} (${[it.color, it.size].filter(Boolean).join(" / ")}) × ${it.qty}`
      )
      .join("\n");
    const msg = [
      `مرحباً، أود تأكيد طلب جديد:`,
      `الاسم: ${buyerName.trim() || "غير محدد"}`,
      `الهاتف: ${buyerPhone.trim() || "غير محدد"}`,
      `وقت التواصل: ${contactTimeLabelText(contactTime)}`,
      `الوجهة: ${formatWilayaOption(selectedWilayaObj)} - ${buyerCommune}`,
      `نوع التوصيل: ${buyerDelivery === "home" ? t.homeDelivery : t.stopDesk}`,
      itemsLines ? `المنتجات:\n${itemsLines}` : "",
      `الإجمالي: ${orderTotal.toLocaleString()} ${currency}`,
    ]
      .filter(Boolean)
      .join("\n");

    if (typeof window !== "undefined") {
      window.open(
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const renderFreeShippingBanner = (currentSubtotal: number) => {
    if (freeThreshold <= 0) return null;
    const pct = Math.min(
      100,
      Math.round((currentSubtotal / freeThreshold) * 100)
    );
    const remaining = Math.max(0, freeThreshold - currentSubtotal);
    return (
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: "10px 13px",
          fontSize: 12.5,
          fontWeight: 700,
        }}
      >
        <div style={{ marginBottom: 6, color: "#0f172a" }}>
          {remaining === 0
            ? t.freeShippingUnlocked
            : t.freeShippingRemaining
                .replace("{amount}", remaining.toLocaleString())
                .replace("{currency}", currency)}
        </div>
        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: "#e2e8f0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background: remaining === 0 ? "#059669" : activeTheme.accent,
              transition: "width 0.25s ease",
            }}
          />
        </div>
      </div>
    );
  };

  const renderPromoAndContactFields = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div>
        <label
          style={{
            display: "block",
            fontSize: 12,
            fontWeight: 700,
            color: "#334155",
            marginBottom: 4,
          }}
        >
          🕒 {t.contactTimeLabel}
        </label>
        <select
          value={contactTime}
          onChange={(e) => setContactTime(e.target.value as ContactTimePref)}
          className="st-field"
        >
          <option value="any">{t.contactAny}</option>
          <option value="morning">{t.contactMorning}</option>
          <option value="evening">{t.contactEvening}</option>
          <option value="whatsapp">{t.contactWhatsapp}</option>
        </select>
      </div>

      {configuredPromoCode && configuredPromoPct > 0 && (
        <div style={{ display: "flex", gap: 6 }}>
          <input
            type="text"
            dir="ltr"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value)}
            placeholder={`${t.promoPlaceholder} (${configuredPromoCode})`}
            className="st-field"
          />
          <button
            type="button"
            onClick={handleApplyPromoCode}
            className="st-opt"
            style={{ padding: "0 14px", whiteSpace: "nowrap" }}
          >
            {t.applyPromo}
          </button>
        </div>
      )}
    </div>
  );

  const renderWilayaAndCommuneSelector = () => {
    const curHomePrice = getWilayaShippingPrice(buyerWilaya, "home");
    const curDeskPrice = getWilayaShippingPrice(buyerWilaya, "stopdesk");
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr",
            gap: 8,
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                marginBottom: 4,
              }}
            >
              📍 {t.wilayaLabel}
            </label>
            <select
              value={buyerWilaya}
              onChange={(e) => handleWilayaChange(e.target.value)}
              className="st-field st-wilaya-select"
              aria-label={t.wilayaLabel}
            >
              {allDestinations.map((w) => (
                <option key={w.code} value={w.code}>
                  {formatWilayaOption(w)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                marginBottom: 4,
              }}
            >
              🚚 {t.shipping}
            </label>
            <select
              value={buyerDelivery}
              onChange={(e) =>
                setBuyerDelivery(e.target.value as "home" | "stopdesk")
              }
              className="st-field"
            >
              <option value="home">
                {t.homeDelivery} ({curHomePrice} {currency})
              </option>
              <option value="stopdesk">
                {t.stopDesk} ({curDeskPrice} {currency})
              </option>
            </select>
          </div>
        </div>

        <div>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 700,
              color: "#334155",
              marginBottom: 4,
            }}
          >
            🏘️ {t.communeLabel} ({selectedWilayaObj?.ar}):
          </label>
          <select
            value={buyerCommune}
            onChange={(e) => setBuyerCommune(e.target.value)}
            className="st-field"
          >
            {(selectedWilayaObj?.communes || []).map((com) => (
              <option key={com} value={com}>
                {com} — {selectedWilayaObj.ar}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  const submitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (store.settings?.policies?.pauseOrders) {
      setOrderError(t.ordersPaused);
      notifyFeedback("error", t.ordersPaused);
      return;
    }
    if (!activeItemsForOrder.length) {
      setOrderError(t.emptyCart);
      notifyFeedback("error", t.emptyCart);
      return;
    }
    if (!buyerName.trim() || !buyerPhone.trim()) {
      const errMsg =
        lang === "fr"
          ? "Veuillez saisir votre nom complet et votre numéro de téléphone."
          : lang === "en"
            ? "Please enter your full name and phone number."
            : "يرجى إدخال الاسم الكامل ورقم الهاتف لإتمام الطلب.";
      setOrderError(errMsg);
      notifyFeedback("error", errMsg);
      return;
    }

    const order: Order = {
      id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      source: "web",
      customer: {
        name: buyerName.trim(),
        phone: buyerPhone.trim(),
        wilaya: formatWilayaOption(selectedWilayaObj),
        wilayaCode: selectedWilayaObj.code,
        commune: buyerCommune.trim(),
        deliveryType: buyerDelivery,
        contactTime,
      },
      items: activeItemsForOrder.map((it) => ({
        ...it,
        image: sanitizeImageSrc(it.image),
      })),
      subtotal: orderSubtotal,
      discount: orderDiscount,
      promoCode: orderDiscount > 0 ? appliedPromoCode : undefined,
      shipping: orderShipping,
      total: orderTotal,
      status: "pending",
    };

    const nextProducts = (store.products || []).map((p) => {
      const matched = activeItemsForOrder.find((item) => item.id === p.id);
      if (!matched || typeof p.stock !== "number") return p;
      return { ...p, stock: Math.max(0, p.stock - matched.qty) };
    });

    persistStore({
      ...store,
      products: nextProducts,
      orders: [order, ...(store.orders || [])],
    });

    notifyFeedback(
      "success",
      `تم تسجيل الطلب ${order.id} باسم ${order.customer.name} (${order.total.toLocaleString()} ${currency}).`
    );

    trackPixelEvent("Purchase", fbPixelId, ttPixelId, {
      value: order.total,
      currency,
      contentName: order.items.map((i) => i.name).join(", "),
    });

    if (store.settings?.marketing?.orderSoundEnabled !== false) {
      playOrderAlertSound();
    }

    if (checkoutFromCart) {
      setCart([]);
      setCheckoutFromCart(false);
    }
    setBuyerName("");
    setBuyerPhone("");
    setPromoInput("");
    setAppliedPromoCode("");
    setOrderError("");
    setConfirmedOrder(order);
  };

  const createPhoneOrderFromAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOrdName.trim() || !phoneOrdPhone.trim()) {
      notifyFeedback(
        "error",
        "خطأ: يرجى إدخال اسم العميل ورقم هاتفه لإضافة الطلب الهاتفي."
      );
      return;
    }
    const chosenProd =
      (store.products || []).find((p) => p.id === phoneOrdProductId) ||
      store.products?.[0];
    if (!chosenProd) {
      notifyFeedback("error", "خطأ: لا يوجد منتج متاح لإنشاء الطلب.");
      return;
    }

    const qty = Math.max(1, Number(phoneOrdQty) || 1);
    const unitPrice =
      phoneOrdCustomPrice.trim() !== ""
        ? Math.max(0, Number(phoneOrdCustomPrice) || 0)
        : Number(chosenProd.price) || 0;
    const subtotal = unitPrice * qty;
    const wObj = destinationsMap[phoneOrdWilaya] || allDestinations[0];
    const shipping = getWilayaShippingPrice(wObj.code, phoneOrdDelivery);
    const total = subtotal + shipping;

    const newOrder: Order = {
      id: `PHN-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      source: "phone",
      customer: {
        name: phoneOrdName.trim(),
        phone: phoneOrdPhone.trim(),
        wilaya: formatWilayaOption(wObj),
        wilayaCode: wObj.code,
        commune: phoneOrdCommune.trim(),
        deliveryType: phoneOrdDelivery,
        contactTime: "any",
      },
      items: [
        {
          id: chosenProd.id,
          name: chosenProd.name,
          price: unitPrice,
          color: phoneOrdColor || chosenProd.colors?.[0] || "",
          size: phoneOrdSize || chosenProd.sizes?.[0] || "",
          qty,
          image: sanitizeImageSrc(chosenProd.images?.[0]),
        },
      ],
      subtotal,
      shipping,
      total,
      status: "confirmed",
    };

    const nextProducts = (store.products || []).map((p) => {
      if (p.id !== chosenProd.id || typeof p.stock !== "number") return p;
      return { ...p, stock: Math.max(0, p.stock - qty) };
    });

    persistStore(
      {
        ...store,
        products: nextProducts,
        orders: [newOrder, ...(store.orders || [])],
      },
      `تمت إضافة طلب هاتفي ${newOrder.id} للعميل "${newOrder.customer.name}" (${total.toLocaleString()} ${currency}).`
    );

    if (store.settings?.marketing?.orderSoundEnabled !== false) {
      playOrderAlertSound();
    }

    setPhoneOrdName("");
    setPhoneOrdPhone("");
    setPhoneOrdQty(1);
    setPhoneOrdCustomPrice("");
  };

  const openEditOrder = (ord: Order) => {
    const matchedWilaya =
      allDestinations.find(
        (w) =>
          w.code === ord.customer.wilayaCode ||
          ord.customer.wilaya.includes(w.ar)
      ) || allDestinations[0];
    setEditingOrderId(ord.id);
    setEditOrdName(ord.customer.name);
    setEditOrdPhone(ord.customer.phone);
    setEditOrdWilayaCode(matchedWilaya.code);
    setEditOrdCommune(ord.customer.commune || matchedWilaya.communes[0] || "");
    setEditOrdDelivery(ord.customer.deliveryType);
    setEditOrdItems(ord.items.map((it) => ({ ...it })));
    setEditOrdShipping(Number(ord.shipping) || 0);
    setEditOrdCustomTotal(String(Number(ord.total) || 0));
  };

  const saveEditedOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrderId) return;
    if (!editOrdName.trim() || !editOrdPhone.trim()) {
      notifyFeedback(
        "error",
        "يرجى عدم ترك اسم العميل أو رقم الهاتف فارغاً عند تعديل الطلب."
      );
      return;
    }
    const calcSubtotal = editOrdItems.reduce(
      (sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1),
      0
    );
    const parsedShipping = Math.max(0, Number(editOrdShipping) || 0);
    const parsedTotal =
      editOrdCustomTotal.trim() !== ""
        ? Math.max(0, Number(editOrdCustomTotal) || 0)
        : calcSubtotal + parsedShipping;

    const wObj = destinationsMap[editOrdWilayaCode] || allDestinations[0];

    persistStore(
      {
        ...store,
        orders: (store.orders || []).map((o) =>
          o.id === editingOrderId
            ? {
                ...o,
                customer: {
                  ...o.customer,
                  name: editOrdName.trim(),
                  phone: editOrdPhone.trim(),
                  wilaya: formatWilayaOption(wObj),
                  wilayaCode: wObj.code,
                  commune: editOrdCommune.trim(),
                  deliveryType: editOrdDelivery,
                },
                items: editOrdItems,
                subtotal: calcSubtotal,
                shipping: parsedShipping,
                total: parsedTotal,
              }
            : o
        ),
      },
      `تم حفظ تعديلات الطلب ${editingOrderId} والسعر (${parsedTotal.toLocaleString()} ${currency}).`
    );
    setEditingOrderId(null);
  };

  const printOrderReceipt = (ord: Order) => {
    if (typeof window === "undefined") return;
    const itemsHtml = (ord.items || [])
      .map(
        (it) =>
          `<li>${it.name} — ${[it.color, it.size].filter(Boolean).join(" / ")} × ${it.qty} (${(it.price * it.qty).toLocaleString()} ${currency})</li>`
      )
      .join("");
    const win = window.open("", "_blank", "width=620,height=740");
    if (!win) {
      notifyFeedback("error", "تعذر فتح نافذة الطباعة؛ تحقق من مانع النوافذ.");
      return;
    }
    win.document.write(`
      <html dir="rtl" lang="ar">
        <head>
          <title>وصل الطلب ${ord.id}</title>
          <style>
            body { font-family: "Cairo", system-ui, sans-serif; padding: 24px; color: #0f172a; }
            h2 { margin: 0 0 8px; }
            .box { border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; margin-top: 12px; }
            .row { margin: 6px 0; font-size: 14px; }
            .total { font-size: 18px; font-weight: 800; color: #059669; margin-top: 12px; }
          </style>
        </head>
        <body>
          <h2>${store.settings?.storeName || "وصل الطلب"}</h2>
          <div class="row"><strong>رقم الطلب:</strong> ${ord.id}</div>
          <div class="box">
            <div class="row"><strong>العميل:</strong> ${ord.customer.name}</div>
            <div class="row"><strong>الهاتف:</strong> ${ord.customer.phone}</div>
            <div class="row"><strong>الوجهة:</strong> ${ord.customer.wilaya}${ord.customer.commune ? ` · ${ord.customer.commune}` : ""} (${ord.customer.deliveryType === "home" ? "منزل" : "Stop Desk"})</div>
            <ul>${itemsHtml}</ul>
            <div class="total">الإجمالي: ${Number(ord.total).toLocaleString()} ${currency}</div>
          </div>
          <script>window.onload = function(){ window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const dispatchOrderToCourier = async (orderId: string) => {
    const targetOrder = (store.orders || []).find((o) => o.id === orderId);
    if (!targetOrder) return;
    const chosenId =
      selectedCourierByOrder[orderId] || couriersList[0]?.id || "";
    const chosenCompany =
      couriersList.find((c) => c.id === chosenId) || couriersList[0];
    if (!chosenCompany) return;

    setDispatchingOrderId(orderId);
    let resolvedTracking =
      targetOrder.trackingCode ||
      `TRK-${Math.floor(10000000 + Math.random() * 89999999)}`;
    let apiNote = "";

    if (chosenCompany.apiUrl.trim() && typeof fetch === "function") {
      try {
        const res = await fetch(chosenCompany.apiUrl.trim(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(chosenCompany.apiId
              ? { "X-API-ID": chosenCompany.apiId }
              : {}),
            ...(chosenCompany.apiToken
              ? { Authorization: `Bearer ${chosenCompany.apiToken}` }
              : {}),
          },
          body: JSON.stringify({
            order_id: targetOrder.id,
            customer: targetOrder.customer,
            items: targetOrder.items,
            total: targetOrder.total,
          }),
        });
        if (res.ok) {
          const data = (await res.json().catch(() => null)) as {
            tracking?: string;
            tracking_number?: string;
            id?: string;
          } | null;
          resolvedTracking =
            data?.tracking ||
            data?.tracking_number ||
            data?.id ||
            resolvedTracking;
          apiNote = " (عبر API)";
        } else {
          apiNote = " (تم التسجيل محلياً لعدم استجابة API)";
        }
      } catch {
        apiNote = " (تم التسجيل محلياً؛ تحقق من إعدادات CORS أو API)";
      }
    }

    const nowIso = new Date().toISOString();
    persistStore(
      {
        ...store,
        orders: (store.orders || []).map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "confirmed",
                dispatchedCourier: chosenCompany.providerName,
                dispatchedAt: nowIso,
                trackingCode: resolvedTracking,
              }
            : o
        ),
      },
      `تم إرسال الطلب ${orderId} إلى "${chosenCompany.providerName}" · تتبع: ${resolvedTracking}${apiNote}.`
    );
    setDispatchingOrderId(null);
  };

  const exportOrdersAndProductsCsv = () => {
    const escapeCsv = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const orderHeaders = [
      "رقم الطلب",
      "المصدر",
      "التاريخ",
      "العميل",
      "الهاتف",
      "الولاية / البلد",
      "البلدية / المدينة",
      "نوع التوصيل",
      "المنتجات",
      "المجموع",
      "التوصيل",
      "الإجمالي",
      "الحالة",
      "شركة التوصيل المرسلة",
    ];

    const orderRows = (store.orders || []).map((o) => [
      escapeCsv(o.id),
      escapeCsv(o.source === "phone" ? "هاتف/يدوي" : "متجر"),
      escapeCsv(o.createdAt),
      escapeCsv(o.customer.name),
      escapeCsv(o.customer.phone),
      escapeCsv(o.customer.wilaya),
      escapeCsv(o.customer.commune || ""),
      escapeCsv(o.customer.deliveryType === "home" ? "منزل" : "Stop Desk"),
      escapeCsv(
        o.items
          .map(
            (i) =>
              `${i.name} [${[i.color, i.size].filter(Boolean).join("/")}] ×${i.qty}`
          )
          .join(" | ")
      ),
      escapeCsv(o.subtotal),
      escapeCsv(o.shipping),
      escapeCsv(o.total),
      escapeCsv(o.status),
      escapeCsv(o.dispatchedCourier || ""),
    ]);

    const productHeaders = [
      "رمز المنتج",
      "اسم المنتج",
      "الفئة",
      "السعر",
      "المخزون",
      "الألوان",
      "المقاسات",
    ];

    const productRows = (store.products || []).map((p) => [
      escapeCsv(p.id),
      escapeCsv(p.name),
      escapeCsv(p.category || ""),
      escapeCsv(p.price),
      escapeCsv(p.stock ?? 0),
      escapeCsv((p.colors || []).join(" / ")),
      escapeCsv((p.sizes || []).join(" / ")),
    ]);

    const csvContent =
      "\uFEFF" +
      [
        "=== تقرير الطرود والطلبات ===",
        orderHeaders.join(","),
        ...orderRows.map((r) => r.join(",")),
        "",
        "=== تقرير المنتجات والمخزون ===",
        productHeaders.join(","),
        ...productRows.map((r) => r.join(",")),
      ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `store-report-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifyFeedback("success", "تم تصدير تقرير الطرود والمنتجات بصيغة CSV بنجاح.");
  };

  const addNewCourierCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourierName.trim()) {
      notifyFeedback("error", "يرجى إدخال اسم شركة التوصيل قبل الإضافة.");
      return;
    }
    const created: CourierCompany = {
      id: `courier-${Date.now()}`,
      providerName: newCourierName.trim(),
      apiUrl: newCourierApiUrl.trim(),
      apiId: newCourierApiId.trim(),
      apiToken: newCourierApiToken.trim(),
      autoSync: false,
    };
    const nextList = [...couriersList, created];
    persistStore(
      {
        ...store,
        courier: nextList[0],
        couriers: nextList,
      },
      `تمت إضافة شركة التوصيل "${created.providerName}".`
    );
    setNewCourierName("");
    setNewCourierApiUrl("");
    setNewCourierApiId("");
    setNewCourierApiToken("");
  };

  const copySupportPhone = async () => {
    const phone = store.settings?.supportPhone || "";
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setPhoneCopied(true);
      notifyFeedback("success", `تم نسخ رقم الهاتف: ${phone}`);
      setTimeout(() => setPhoneCopied(false), 2200);
    } catch {
      notifyFeedback("error", "تعذر نسخ رقم الهاتف تلقائياً.");
    }
  };

  const categories = useMemo(() => {
    const vals = (store.products || [])
      .map((p) => p.category)
      .filter((c): c is string => Boolean(c));
    return ["ALL", ...Array.from(new Set(vals))];
  }, [store.products]);

  const products = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (store.products || []).filter((p) => {
      const okCat = category === "ALL" || p.category === category;
      const okSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      return okCat && okSearch;
    });
  }, [store.products, search, category]);

  const resetNewProductForm = () => {
    setNewName("");
    setNewCategory("أحذية");
    setNewPrice("");
    setNewOldPrice("");
    setNewStock("20");
    setNewBadge("جديد");
    setNewImagesList([]);
    setNewImageUrlDraft("");
    setColorDraft("");
    setColorsList(["أسود", "أبيض"]);
    setSizeDraft("");
    setSizesList(["40", "41", "42", "43"]);
    setNewDesc("");
  };

  const startEditProduct = (prod: Product) => {
    const safeImgs = sanitizeProductImages(prod.images, "");
    setEditingProductId(prod.id);
    setEditingProductDraft({
      ...prod,
      name: prod.name,
      category: prod.category || "أحذية",
      price: Number(prod.price) || 0,
      oldPrice: prod.oldPrice,
      stock: prod.stock ?? 0,
      badge: prod.badge || "",
      description: prod.description || "",
      images: safeImgs.filter(Boolean),
      colors: Array.isArray(prod.colors) ? [...prod.colors] : [],
      sizes: Array.isArray(prod.sizes) ? [...prod.sizes] : [],
    });
    setEditImageUrlDraft("");
  };

  const handleSaveEditedProductCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProductDraft) return;
    const numericPrice = Number(editingProductDraft.price);
    if (!editingProductDraft.name.trim() || !numericPrice || numericPrice <= 0) {
      notifyFeedback(
        "error",
        "يرجى إدخال اسم المنتج وسعر صحيح أكبر من الصفر."
      );
      return;
    }

    const validImgs = sanitizeProductImages(editingProductDraft.images);
    const updatedProduct: Product = {
      ...editingProductDraft,
      id: editingProductDraft.id,
      name: editingProductDraft.name.trim(),
      category: (editingProductDraft.category || "أحذية").trim() || "أحذية",
      price: numericPrice,
      oldPrice:
        editingProductDraft.oldPrice &&
        Number(editingProductDraft.oldPrice) > numericPrice
          ? Number(editingProductDraft.oldPrice)
          : undefined,
      stock: Math.max(0, Number(editingProductDraft.stock) || 0),
      badge: (editingProductDraft.badge || "").trim() || undefined,
      description:
        (editingProductDraft.description || "").trim() ||
        "منتج مختار بجودة جيدة وخيار الدفع عند الاستلام.",
      images: validImgs,
      colors: Array.isArray(editingProductDraft.colors)
        ? editingProductDraft.colors
        : [],
      sizes: Array.isArray(editingProductDraft.sizes)
        ? editingProductDraft.sizes
        : [],
    };

    persistStore(
      {
        ...store,
        products: (store.products || []).map((p) =>
          p.id === updatedProduct.id ? updatedProduct : p
        ),
      },
      `✓ تم حفظ تعديلات المنتج "${updatedProduct.name}" وصوره (${updatedProduct.price.toLocaleString()} ${currency}).`
    );

    setEditingProductId(null);
    setEditingProductDraft(null);
    setEditImageUrlDraft("");
  };

  const handleTagKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    draft: string,
    setDraft: (v: string) => void,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const parts = draft
        .split(/[,،]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        setList((prev) => Array.from(new Set([...prev, ...parts, ...list])));
        setDraft("");
      }
    }
  };

  const handleHighResImageFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    fileToCompressedImage(file)
      .then((compressedUrl) => {
        onLoaded(compressedUrl);
      })
      .catch(() => {
        notifyFeedback(
          "error",
          "تعذر قراءة الصورة المختارة؛ يرجى تجربة ملف صورة آخر."
        );
      });
    e.target.value = "";
  };

  const handleUploadImagesBatch = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onAppendValidUrls: (urls: string[]) => void
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const accepted: string[] = [];
    for (const file of files) {
      try {
        const compressed = await fileToCompressedImage(file);
        if (isValidImageSource(compressed)) {
          accepted.push(compressed);
        }
      } catch {
        notifyFeedback(
          "error",
          `تعذر تحميل الصورة "${file.name}"؛ تم تجاهل الملف التالف.`
        );
      }
    }

    e.target.value = "";

    if (accepted.length > 0) {
      onAppendValidUrls(accepted);
      notifyFeedback(
        "success",
        `تمت إضافة ${accepted.length === 1 ? "الصورة" : `${accepted.length} صور`} بنجاح إلى المنتج.`
      );
    }
  };

  const handleAddDirectImageUrl = (
    rawUrl: string,
    onAddValidUrl: (cleanUrl: string) => void,
    clearInput: () => void
  ) => {
    const normalized = normalizeImageUrl(rawUrl);
    if (!normalized) {
      notifyFeedback(
        "error",
        "الرابط غير صالح؛ أدخل رابط صورة يبدأ بـ https:// أو http:// أو ارفع ملف صورة."
      );
      return;
    }
    onAddValidUrl(normalized);
    clearInput();
    notifyFeedback("success", "تمت إضافة رابط الصورة إلى صور المنتج.");
  };

  const saveNewProductFromAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(newPrice);
    if (!newName.trim() || !numericPrice || numericPrice <= 0) {
      notifyFeedback(
        "error",
        "خطأ: يرجى إدخال اسم المنتج وسعر صحيح أكبر من الصفر."
      );
      return;
    }
    const oldP = Number(newOldPrice);

    const combinedNewImages = sanitizeProductImages([
      ...newImagesList,
      ...(newImageUrlDraft.trim() ? [newImageUrlDraft.trim()] : []),
    ]);

    const finalColors = Array.from(
      new Set([
        ...colorsList,
        ...colorDraft
          .split(/[,،]+/)
          .map((c) => c.trim())
          .filter(Boolean),
      ])
    );

    const finalSizes = Array.from(
      new Set([
        ...sizesList,
        ...sizeDraft
          .split(/[,،]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      ])
    );

    const payload: Product = {
      id: `prod-${Date.now()}`,
      name: newName.trim(),
      category: newCategory.trim() || "أحذية",
      price: numericPrice,
      ...(oldP > numericPrice ? { oldPrice: oldP } : {}),
      badge: newBadge.trim() || undefined,
      description:
        newDesc.trim() ||
        "منتج مختار بجودة جيدة وخيار الدفع عند الاستلام.",
      images: combinedNewImages,
      colors: finalColors,
      sizes: finalSizes,
      stock: Math.max(0, Number(newStock) || 0),
    };

    persistStore(
      { ...store, products: [payload, ...(store.products || [])] },
      `تمت إضافة المنتج "${payload.name}" بنجاح.`
    );
    resetNewProductForm();
  };

  const policies: StorePolicies = store.settings?.policies || {
    returnPolicy: "",
    shippingNote: "",
    privacyPolicy: "",
    codEnabled: true,
    freeShippingThreshold: 0,
    pauseOrders: false,
    promoCode: "",
    promoDiscountPercent: 0,
    adminPin: "",
  };

  const [nowMs, setNowMs] = useState<number>(0);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const filteredOrdersByRange = useMemo(() => {
    const all = Array.isArray(store?.orders) ? store.orders : [];
    if (statsRange === "all" || !nowMs) return all;
    const days = statsRange === "7d" ? 7 : 15;
    const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
    return all.filter((o) => {
      const ts = new Date(o?.createdAt ?? 0).getTime();
      return Number.isNaN(ts) || ts >= cutoff;
    });
  }, [store?.orders, statsRange, nowMs]);

  const visibleOrders = useMemo(() => {
    return filteredOrdersByRange.filter((o) => {
      if (orderFilter === "pending") return o.status === "pending";
      if (orderFilter === "confirmed") return o.status === "confirmed";
      if (orderFilter === "cancelled") return o.status === "cancelled";
      if (orderFilter === "dispatched") return Boolean(o.dispatchedCourier);
      if (orderFilter === "phone") return o.source === "phone";
      return true;
    });
  }, [filteredOrdersByRange, orderFilter]);

  const periodStats = useMemo(() => {
    const incomingOrdersCount = filteredOrdersByRange.length;
    const incomingParcelsQty = filteredOrdersByRange.reduce(
      (sum, o) =>
        sum + (o.items || []).reduce((s, item) => s + (Number(item.qty) || 1), 0),
      0
    );
    const outgoingOrders = filteredOrdersByRange.filter((o) =>
      Boolean(o.dispatchedCourier)
    );
    const outgoingOrdersCount = outgoingOrders.length;
    const outgoingParcelsQty = outgoingOrders.reduce(
      (sum, o) =>
        sum + (o.items || []).reduce((s, item) => s + (Number(item.qty) || 1), 0),
      0
    );
    const confirmedCount = filteredOrdersByRange.filter(
      (o) => o.status === "confirmed"
    ).length;
    const pendingCount = filteredOrdersByRange.filter(
      (o) => o.status === "pending"
    ).length;
    const cancelledCount = filteredOrdersByRange.filter(
      (o) => o.status === "cancelled"
    ).length;
    const activeRevenue = filteredOrdersByRange
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const productModelsCount = (store.products || []).length;
    const totalStockUnits = (store.products || []).reduce(
      (sum, p) => sum + (Number(p.stock) || 0),
      0
    );
    const stockValue = (store.products || []).reduce(
      (sum, p) => sum + (Number(p.price) || 0) * (Number(p.stock) || 0),
      0
    );

    return {
      incomingOrdersCount,
      incomingParcelsQty,
      outgoingOrdersCount,
      outgoingParcelsQty,
      confirmedCount,
      pendingCount,
      cancelledCount,
      activeRevenue,
      productModelsCount,
      totalStockUnits,
      stockValue,
    };
  }, [filteredOrdersByRange, store.products]);

  const totalSales = (store.orders || [])
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  const selectedPhoneProduct = useMemo(
    () =>
      (store.products || []).find((p) => p.id === phoneOrdProductId) ||
      store.products?.[0],
    [store.products, phoneOrdProductId]
  );

  const safeActiveImages = useMemo(
    () => (activeProduct ? getSafeProductImages(activeProduct.images) : []),
    [activeProduct]
  );

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="st-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap');

        .st-root {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #f8fafc;
          color: #0f172a;
          font-family: "Cairo", system-ui, -apple-system, sans-serif;
          font-size: 15px;
          line-height: 1.6;
        }
        .st-root input, .st-root select, .st-root textarea, .st-root button {
          font-family: inherit;
        }
        .st-root img {
          image-rendering: -webkit-optimize-contrast;
        }
        @keyframes stPulse {
          0%, 100% { transform: scale(1); box-shadow: 0 8px 20px ${activeTheme.accent}3d; }
          50% { transform: scale(1.02); box-shadow: 0 12px 26px ${activeTheme.accent}5c; }
        }
        @keyframes stWordPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.72; }
        }
        @keyframes slideFromSideRtl {
          from { transform: translateX(-100%); opacity: 0.7; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideFromSideLtr {
          from { transform: translateX(100%); opacity: 0.7; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes toastPop {
          from { transform: translateY(18px) scale(0.96); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }
        .st-buy-pulse { animation: stPulse 1.9s infinite ease-in-out; }
        .st-word-pulse { display: inline-block; animation: stWordPulse 1.6s infinite ease-in-out; }

        .st-toast-card {
          position: fixed;
          bottom: 22px;
          ${isRtl ? "left: 22px;" : "right: 22px;"}
          z-index: 120;
          max-width: 390px;
          width: calc(100vw - 44px);
          border-radius: 16px;
          padding: 13px 16px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.24);
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          animation: toastPop 0.22s ease-out;
        }
        .st-toast-card.success {
          background: #064e3b;
          color: #ecfdf5;
          border: 1px solid #10b981;
        }
        .st-toast-card.error {
          background: #7f1d1d;
          color: #fef2f2;
          border: 1px solid #f87171;
        }

        .st-top {
          background: ${activeTheme.bannerGradient};
          color: #ffffff;
          padding: 9px 18px;
          font-size: 13px;
          font-weight: 700;
        }
        .st-top-inner {
          max-width: 1240px;
          margin: 0 auto;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .st-phone-box {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.24);
          padding: 4px 12px;
          border-radius: 999px;
        }
        .st-copy-btn {
          border: none;
          background: #ffffff;
          color: #0f172a;
          font-size: 11.5px;
          font-weight: 800;
          padding: 3px 11px;
          border-radius: 999px;
          cursor: pointer;
        }
        .st-copy-btn.copied {
          background: #10b981;
          color: #ffffff;
        }

        .st-header {
          position: sticky;
          top: 0;
          z-index: 30;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(15, 23, 42, 0.08);
        }
        .st-wrap {
          max-width: 1240px;
          margin: 0 auto;
          padding: 0 22px;
          width: 100%;
          box-sizing: border-box;
        }
        .st-nav {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 15px 0;
        }
        .st-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          cursor: pointer;
        }
        .st-logo {
          width: 50px;
          height: 50px;
          border-radius: 16px;
          background: linear-gradient(145deg, ${activeTheme.accentDark}, ${activeTheme.accent});
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 20px;
          font-weight: 800;
          overflow: hidden;
          box-shadow: 0 10px 20px ${activeTheme.accent}2e;
        }
        .st-logo img { width: 100%; height: 100%; object-fit: cover; }

        .st-search-wrap {
          position: relative;
          min-width: 225px;
        }
        .st-search-input {
          width: 100%;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
          border-radius: 14px;
          padding: 9px 15px;
          font-size: 13.5px;
          font-weight: 600;
          box-sizing: border-box;
          transition: all 0.18s ease;
        }
        .st-search-input:focus {
          outline: none;
          background: #ffffff;
          border-color: ${activeTheme.accent};
          box-shadow: 0 0 0 3px ${activeTheme.accent}1f;
        }

        .st-btn {
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #0f172a;
          border-radius: 13px;
          padding: 9px 15px;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: all 0.18s ease;
        }
        .st-btn:hover {
          border-color: ${activeTheme.accent};
          background: ${activeTheme.accentSoft};
        }
        .st-btn.dark {
          background: ${activeTheme.accentDark};
          border-color: ${activeTheme.accentDark};
          color: #ffffff;
        }
        .st-btn.primary {
          background: linear-gradient(135deg, ${activeTheme.accentDark}, ${activeTheme.accent});
          border: none;
          color: #ffffff;
          font-weight: 800;
          justify-content: center;
          padding: 12px 18px;
          border-radius: 14px;
          font-size: 14.5px;
        }
        .st-btn.whatsapp {
          background: #16a34a;
          border: none;
          color: #ffffff;
          font-weight: 700;
          justify-content: center;
          padding: 10px 16px;
          border-radius: 13px;
          font-size: 13.5px;
        }

        .st-hero {
          margin-top: 24px;
          border-radius: 28px;
          background-size: cover;
          background-position: center;
          color: #ffffff;
          padding: 50px 40px;
          box-shadow: 0 22px 44px rgba(15, 23, 42, 0.14);
          position: relative;
          overflow: hidden;
        }
        @media (max-width: 640px) {
          .st-hero { padding: 34px 22px; border-radius: 22px; }
        }
        .st-hero-actions {
          margin-top: 22px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
        }
        .st-hero-cta {
          background: #ffffff;
          color: #0f172a;
          border: none;
          border-radius: 14px;
          padding: 11px 22px;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
          transition: transform 0.18s ease;
        }
        .st-hero-cta:hover { transform: translateY(-2px); }
        .st-trust-row {
          margin-top: 22px;
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .st-trust-chip {
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.22);
          backdrop-filter: blur(8px);
          color: #f8fafc;
          padding: 6px 14px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 700;
        }

        .st-section-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 28px 0 20px;
        }
        .st-cats {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }
        .st-cat {
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #334155;
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .st-cat:hover {
          border-color: ${activeTheme.accent}66;
          color: ${activeTheme.accentDark};
        }
        .st-cat.active {
          background: ${activeTheme.accent};
          border-color: ${activeTheme.accent};
          color: #ffffff;
          box-shadow: 0 6px 16px ${activeTheme.accent}33;
        }

        .st-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(295px, 1fr));
          gap: 24px;
          margin-bottom: 54px;
        }
        .st-card {
          background: #ffffff;
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 24px;
          overflow: hidden;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.24s ease;
        }
        .st-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 38px rgba(15, 23, 42, 0.11);
        }
        .st-card-img {
          position: relative;
          height: 265px;
          background: #f1f5f9;
          overflow: hidden;
        }
        .st-card-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.4s ease;
        }
        .st-card:hover .st-card-img img { transform: scale(1.05); }

        .st-product-page {
          margin: 24px 0 52px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 28px;
          padding: 30px;
          box-shadow: 0 14px 34px rgba(15, 23, 42, 0.05);
        }
        .st-product-layout {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(330px, 1fr));
          gap: 32px;
        }

        .st-field {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 12px;
          padding: 10px 13px;
          font-size: 13.5px;
          background: #ffffff;
          color: #0f172a;
          box-sizing: border-box;
        }
        .st-field:focus {
          outline: none;
          border-color: ${activeTheme.accent};
          box-shadow: 0 0 0 3px ${activeTheme.accent}22;
        }
        .st-wilaya-select {
          font-weight: 700;
          color: ${activeTheme.accentDark};
          background: linear-gradient(180deg, #ffffff 0%, ${activeTheme.accentSoft} 100%);
          border-color: ${activeTheme.accent}55;
        }
        .st-opt {
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
          border-radius: 10px;
          padding: 7px 13px;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .st-opt.selected {
          background: ${activeTheme.accentDark};
          border-color: ${activeTheme.accentDark};
          color: #ffffff;
        }

        .st-tag-box {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          border: 1px solid #cbd5e1;
          border-radius: 12px;
          background: #ffffff;
        }
        .st-tag-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: ${activeTheme.accentSoft};
          color: ${activeTheme.accentDark};
          border: 1px solid ${activeTheme.accent}44;
          border-radius: 999px;
          padding: 3px 10px;
          font-size: 12px;
          font-weight: 700;
        }
        .st-tag-del {
          border: none;
          background: transparent;
          color: #dc2626;
          font-weight: 800;
          cursor: pointer;
          padding: 0;
          line-height: 1;
        }

        .st-apps-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 14px;
        }
        .st-app-card {
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 15px;
          background: #ffffff;
          display: flex;
          flex-direction: column;
          gap: 11px;
        }
        .st-app-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .st-app-icon-box {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          color: #ffffff;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .st-drawer-bg {
          position: fixed;
          inset: 0;
          background: rgba(9, 13, 22, 0.58);
          backdrop-filter: blur(4px);
          z-index: 60;
          display: flex;
          justify-content: flex-start;
        }
        .st-drawer {
          width: 425px;
          max-width: 100vw;
          height: 100%;
          background: #ffffff;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow-y: auto;
        }

        .st-side-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(9, 13, 22, 0.62);
          backdrop-filter: blur(4px);
          z-index: 70;
          display: flex;
          justify-content: flex-end;
        }
        .st-side-panel {
          width: min(1060px, 96vw);
          height: 100vh;
          background: #ffffff;
          display: flex;
          flex-direction: column;
          box-shadow: -20px 0 50px rgba(0, 0, 0, 0.28);
          animation: ${isRtl ? "slideFromSideRtl" : "slideFromSideLtr"} 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .st-admin-body { display: flex; flex: 1; min-height: 0; }
        @media (max-width: 780px) {
          .st-admin-body { flex-direction: column; }
        }
        .st-sidebar {
          width: 245px;
          background: ${activeTheme.accentDark};
          color: #e2e8f0;
          padding: 18px 12px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          flex-shrink: 0;
        }
        @media (max-width: 780px) {
          .st-sidebar { width: 100%; flex-direction: row; overflow-x: auto; padding: 10px; }
        }
        .st-side-item {
          border: none;
          background: rgba(255, 255, 255, 0.05);
          color: #e2e8f0;
          padding: 11px 14px;
          border-radius: 12px;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          white-space: nowrap;
        }
        .st-side-item.active {
          background: #ffffff;
          color: ${activeTheme.accentDark};
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
        }
        .st-admin-content { flex: 1; padding: 22px; overflow-y: auto; }

        .st-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 10px;
        }
        .st-stat-card {
          border-radius: 14px;
          padding: 12px 14px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
        }
        .st-legend-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          font-size: 12px;
          font-weight: 700;
        }
        .st-badge-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
        }

        .st-overlay {
          position: fixed;
          inset: 0;
          background: rgba(9, 13, 22, 0.65);
          backdrop-filter: blur(4px);
          z-index: 85;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 14px;
        }
        .st-confirm-card {
          background: #ffffff;
          border-radius: 26px;
          max-width: 480px;
          width: 100%;
          padding: 30px;
          text-align: center;
          box-shadow: 0 26px 56px rgba(0, 0, 0, 0.3);
        }

        .st-footer {
          margin-top: auto;
          background: #0b1120;
          color: #cbd5e1;
          padding: 34px 0;
        }
        .st-socials {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .st-soc-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.08);
          color: #f8fafc;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
          border: 1px solid rgba(255, 255, 255, 0.14);
          transition: background 0.18s ease;
        }
        .st-soc-link:hover {
          background: rgba(255, 255, 255, 0.18);
        }
      `}</style>

      {feedbackCard && (
        <div
          role="status"
          aria-live="polite"
          className={`st-toast-card ${feedbackCard.type}`}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>
              {feedbackCard.title}
            </div>
            <div style={{ fontSize: 12.5, marginTop: 2, lineHeight: 1.45 }}>
              {feedbackCard.message}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackCard(null)}
            style={{
              border: "none",
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              borderRadius: 8,
              padding: "2px 8px",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            ×
          </button>
        </div>
      )}

      <div className="st-top">
        <div className="st-top-inner">
          <span>{store.settings?.announcementText}</span>
          <div className="st-phone-box">
            <span dir="ltr" style={{ fontWeight: 700, color: "#fde68a" }}>
              📞 {store.settings?.supportPhone}
            </span>
            <button
              type="button"
              onClick={copySupportPhone}
              className={`st-copy-btn ${phoneCopied ? "copied" : ""}`}
            >
              {phoneCopied ? t.copied : t.copyPhone}
            </button>
          </div>
        </div>
      </div>

      <header className="st-header">
        <div className="st-wrap st-nav">
          <div
            className="st-brand"
            onClick={() => {
              setActiveProductId(null);
              setCheckoutFromCart(false);
            }}
          >
            <div className="st-logo">
              {sanitizeImageSrc(store.settings?.logoUrl, "") ? (
                <img
                  src={sanitizeImageSrc(store.settings?.logoUrl)}
                  alt={store.settings.storeName}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                (store.settings?.storeName || "م")[0]
              )}
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                {store.settings?.storeName}
              </h1>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: 12.5,
                  color: "#64748b",
                }}
              >
                {store.settings?.storeTagline}
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div className="st-search-wrap">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="st-search-input"
              />
            </div>

            <select
              value={lang}
              onChange={(e) => {
                const nextLang = e.target.value as LangCode;
                persistStore(
                  {
                    ...store,
                    settings: { ...store.settings, storeLanguage: nextLang },
                  },
                  `تم تغيير لغة المتجر إلى "${nextLang.toUpperCase()}".`
                );
              }}
              className="st-btn"
              aria-label="Language"
            >
              <option value="ar">العربية</option>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="st-btn"
            >
              <span>🛒 {t.cart}</span>
              <span
                style={{
                  background: activeTheme.accent,
                  color: "#fff",
                  padding: "2px 8px",
                  borderRadius: 999,
                  fontSize: 11.5,
                }}
              >
                {cartCount}
              </span>
            </button>

            {isAdminUrl && (
              <button
                type="button"
                onClick={handleOpenSettings}
                className="st-btn dark"
              >
                <span>⚙️ {t.settings}</span>
                <span
                  style={{
                    background: "#059669",
                    padding: "2px 8px",
                    borderRadius: 999,
                    fontSize: 11.5,
                  }}
                >
                  {store.orders?.length || 0}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="st-wrap">
        {activeProduct ? (
          <section className="st-product-page">
            <button
              type="button"
              onClick={() => setActiveProductId(null)}
              className="st-btn"
              style={{ marginBottom: 20 }}
            >
              {isRtl ? "→" : "←"} {t.backToStore}
            </button>

            <div className="st-product-layout">
              <div>
                <img
                  src={
                    safeActiveImages[prodImgIdx] ||
                    safeActiveImages[0] ||
                    FALLBACK_PRODUCT_IMAGE
                  }
                  alt={activeProduct.name}
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }
                  }}
                  style={{
                    width: "100%",
                    height: 420,
                    objectFit: "cover",
                    borderRadius: 24,
                    background: "#f1f5f9",
                  }}
                />

                {safeActiveImages.length > 1 && (
                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    {safeActiveImages.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setProdImgIdx(idx)}
                        style={{
                          width: 68,
                          height: 68,
                          padding: 0,
                          borderRadius: 14,
                          overflow: "hidden",
                          border:
                            prodImgIdx === idx
                              ? `2.5px solid ${activeTheme.accent}`
                              : "1px solid #cbd5e1",
                          cursor: "pointer",
                        }}
                      >
                        <img
                          src={url}
                          alt=""
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 22 }}>
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: activeTheme.accent,
                      background: activeTheme.accentSoft,
                      padding: "4px 12px",
                      borderRadius: 999,
                    }}
                  >
                    {activeProduct.category}
                  </span>
                  <h2
                    style={{
                      margin: "10px 0 10px",
                      fontSize: 26,
                      fontWeight: 800,
                      lineHeight: 1.3,
                    }}
                  >
                    {activeProduct.name}
                  </h2>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14.5,
                      color: "#334155",
                      lineHeight: 1.75,
                    }}
                  >
                    {activeProduct.description}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "baseline",
                      gap: 12,
                      marginTop: 18,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 25,
                        fontWeight: 800,
                        color: "#059669",
                      }}
                    >
                      {Number(activeProduct.price).toLocaleString()} {currency}
                    </span>
                    {activeProduct.oldPrice && (
                      <span
                        style={{
                          fontSize: 15,
                          color: "#94a3b8",
                          textDecoration: "line-through",
                        }}
                      >
                        {Number(activeProduct.oldPrice).toLocaleString()}{" "}
                        {currency}
                      </span>
                    )}
                    {typeof activeProduct.stock === "number" && (
                      <span
                        style={{
                          background:
                            activeProduct.stock === 0
                              ? "#fef2f2"
                              : activeProduct.stock <= 5
                                ? "#fffbeb"
                                : activeTheme.accentSoft,
                          color:
                            activeProduct.stock === 0
                              ? "#dc2626"
                              : activeProduct.stock <= 5
                                ? "#b45309"
                                : activeTheme.accentDark,
                          padding: "4px 12px",
                          borderRadius: 999,
                          fontSize: 12.5,
                          fontWeight: 700,
                        }}
                      >
                        {activeProduct.stock === 0
                          ? t.outOfStock
                          : activeProduct.stock <= 5
                            ? `${t.lowStock} (${activeProduct.stock})`
                            : `${t.stock}: ${activeProduct.stock}`}
                      </span>
                    )}
                  </div>

                  {typeof activeProduct.stock === "number" &&
                    activeProduct.stock <= 5 && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: "10px 14px",
                          borderRadius: 14,
                          background:
                            activeProduct.stock === 0 ? "#fef2f2" : "#fffbeb",
                          border: `1px solid ${activeProduct.stock === 0 ? "#fecaca" : "#fde68a"}`,
                          color:
                            activeProduct.stock === 0 ? "#991b1b" : "#92400e",
                          fontSize: 12.5,
                          fontWeight: 700,
                        }}
                      >
                        {activeProduct.stock === 0
                          ? "⚠️ هذا المنتج نفد حالياً من المخزون؛ يمكنك تصفح باقي المنتجات أو التواصل معنا."
                          : `⚡ تنبيه المخزون: يتبقى ${activeProduct.stock} قطع فقط؛ يُنصح بتأكيد طلبك مبكراً لحجز مقاسك.`}
                      </div>
                    )}

                  {(policies.shippingNote || policies.returnPolicy) && (
                    <div
                      style={{
                        marginTop: 18,
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 18,
                        padding: 16,
                        fontSize: 13,
                        color: "#475569",
                        lineHeight: 1.65,
                        display: "flex",
                        flexDirection: "column",
                        gap: 7,
                      }}
                    >
                      {policies.shippingNote && (
                        <div>🚚 {policies.shippingNote}</div>
                      )}
                      {policies.returnPolicy && (
                        <div>↩️ {policies.returnPolicy}</div>
                      )}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: 16,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 18,
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color: activeTheme.accentDark,
                      }}
                    >
                      ❓ {t.faqTitle}
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <strong>• {t.faqSizeQ}</strong>
                      <div style={{ color: "#475569", marginTop: 2 }}>
                        {t.faqSizeA}
                      </div>
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <strong>• {t.faqColorQ}</strong>
                      <div style={{ color: "#475569", marginTop: 2 }}>
                        {t.faqColorA}
                      </div>
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <strong>• {t.faqCodQ}</strong>
                      <div style={{ color: "#475569", marginTop: 2 }}>
                        {t.faqCodA}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <form
                onSubmit={submitOrder}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 24,
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  alignSelf: "start",
                }}
              >
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                  <span
                    className="st-word-pulse"
                    style={{ color: activeTheme.accent }}
                  >
                    {t.buyNow}
                  </span>{" "}
                  — {activeProduct.name}
                </h3>

                {activeProduct.colors && activeProduct.colors.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 6,
                      }}
                    >
                      {t.color}:
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {activeProduct.colors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setProdColor(c)}
                          className={`st-opt ${prodColor === c ? "selected" : ""}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeProduct.sizes && activeProduct.sizes.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 6,
                      }}
                    >
                      {t.size}:
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {activeProduct.sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setProdSize(s)}
                          className={`st-opt ${prodSize === s ? "selected" : ""}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    {t.qty}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setProdQty((q) => Math.max(1, q - 1))}
                    className="st-opt"
                  >
                    -
                  </button>
                  <strong>{prodQty}</strong>
                  <button
                    type="button"
                    onClick={() =>
                      setProdQty((q) =>
                        typeof activeProduct.stock === "number" &&
                        activeProduct.stock > 0
                          ? Math.min(activeProduct.stock, q + 1)
                          : q + 1
                      )
                    }
                    className="st-opt"
                  >
                    +
                  </button>
                </div>

                {renderFreeShippingBanner(orderSubtotal)}

                <button
                  type="button"
                  onClick={() =>
                    addProductToCart(
                      activeProduct,
                      prodColor,
                      prodSize,
                      prodQty
                    )
                  }
                  className="st-btn"
                  style={{ justifyContent: "center" }}
                >
                  🛒 {t.addToCart}
                </button>

                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder={t.fullName}
                  className="st-field"
                />
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder={t.phone}
                  className="st-field"
                />

                {renderPromoAndContactFields()}
                {renderWilayaAndCommuneSelector()}

                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    padding: 14,
                    fontSize: 13.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span>{t.subtotal}:</span>
                    <strong>
                      {orderSubtotal.toLocaleString()} {currency}
                    </strong>
                  </div>
                  {orderDiscount > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        color: "#059669",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        {t.discountLabel} ({appliedPromoCode}):
                      </span>
                      <span>
                        -{orderDiscount.toLocaleString()} {currency}
                      </span>
                    </div>
                  )}
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span>{t.shipping}:</span>
                    <strong>
                      {orderShipping === 0
                        ? t.freeShipping
                        : `${orderShipping.toLocaleString()} ${currency}`}
                    </strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: 7,
                      marginTop: 4,
                      fontSize: 16,
                      fontWeight: 800,
                      color: "#059669",
                    }}
                  >
                    <span>{t.total}:</span>
                    <span>
                      {orderTotal.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>

                {orderError && (
                  <div
                    style={{ color: "#dc2626", fontSize: 12.5, fontWeight: 700 }}
                  >
                    {orderError}
                  </div>
                )}

                <button type="submit" className="st-btn primary st-buy-pulse">
                  {t.confirmPurchase} ·{" "}
                  <span className="st-word-pulse">{t.buyNow}</span>
                </button>

                <button
                  type="button"
                  onClick={openWhatsappWithOrderSummary}
                  className="st-btn whatsapp"
                >
                  <WhatsAppIcon size={17} />
                  <span>{t.orderViaWhatsapp}</span>
                </button>
              </form>
            </div>
          </section>
        ) : (
          <>
            <section
              className="st-hero"
              style={{
                backgroundImage: sanitizeImageSrc(
                  store.settings?.heroBackgroundUrl,
                  ""
                )
                  ? `linear-gradient(125deg, rgba(9,13,22,0.84) 0%, rgba(15,23,42,0.72) 55%, ${activeTheme.accent}bb 100%), url("${sanitizeImageSrc(store.settings?.heroBackgroundUrl)}")`
                  : activeTheme.heroGradient,
              }}
            >
              <div style={{ maxWidth: 680 }}>
                <span
                  style={{
                    display: "inline-block",
                    background: "rgba(255, 255, 255, 0.16)",
                    color: "#fde68a",
                    padding: "6px 14px",
                    borderRadius: 999,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  {t.heroKicker}
                </span>
                <h2
                  style={{
                    fontSize: 32,
                    fontWeight: 800,
                    margin: "14px 0 10px",
                    lineHeight: 1.25,
                  }}
                >
                  {t.heroTitle}
                </h2>
                <p
                  style={{
                    margin: 0,
                    color: "#e2e8f0",
                    fontSize: 15.5,
                    lineHeight: 1.7,
                  }}
                >
                  {t.heroSubtitle}
                </p>

                <div className="st-hero-actions">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("store-catalog");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="st-hero-cta"
                  >
                    ✦ تصفح المنتجات الآن
                  </button>
                </div>

                <div className="st-trust-row">
                  <span className="st-trust-chip">✓ {t.trustCod}</span>
                  <span className="st-trust-chip">✓ {t.trustDelivery}</span>
                  <span className="st-trust-chip">✓ {t.trustQuality}</span>
                </div>
              </div>
            </section>

            <div id="store-catalog" className="st-section-bar">
              <div className="st-cats" style={{ margin: 0 }}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`st-cat ${category === cat ? "active" : ""}`}
                  >
                    {cat === "ALL" ? t.allCategories : cat}
                  </button>
                ))}
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#64748b",
                }}
              >
                {products.length}{" "}
                {lang === "fr"
                  ? "articles"
                  : lang === "en"
                    ? "items"
                    : "منتج متاح"}
              </span>
            </div>

            <section className="st-grid">
              {products.map((p) => {
                const safeImgs = getSafeProductImages(p.images);
                const img = safeImgs[0] || FALLBACK_PRODUCT_IMAGE;
                const discount =
                  p.oldPrice && p.oldPrice > p.price
                    ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
                    : null;

                return (
                  <article
                    key={p.id}
                    onClick={() => openFullProductPage(p)}
                    className="st-card"
                  >
                    <div>
                      <div className="st-card-img">
                        <img
                          src={img}
                          alt={p.name}
                          loading="lazy"
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                        />
                        {p.badge && (
                          <span
                            style={{
                              position: "absolute",
                              top: 12,
                              right: 12,
                              background: activeTheme.accentDark,
                              color: "#fff",
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: "5px 12px",
                              borderRadius: 999,
                            }}
                          >
                            {p.badge}
                          </span>
                        )}
                        {discount && (
                          <span
                            style={{
                              position: "absolute",
                              top: 12,
                              left: 12,
                              background: "#dc2626",
                              color: "#fff",
                              fontSize: 11.5,
                              fontWeight: 800,
                              padding: "5px 10px",
                              borderRadius: 999,
                            }}
                          >
                            -{discount}%
                          </span>
                        )}
                      </div>

                      <div style={{ padding: 20 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          <span style={{ color: activeTheme.accent }}>
                            {p.category}
                          </span>
                          {typeof p.stock === "number" && (
                            <span
                              style={{
                                color:
                                  p.stock === 0
                                    ? "#dc2626"
                                    : p.stock <= 5
                                      ? "#b45309"
                                      : "#64748b",
                              }}
                            >
                              {p.stock === 0
                                ? t.outOfStock
                                : `${t.stock}: ${p.stock}`}
                            </span>
                          )}
                        </div>
                        <h3
                          style={{
                            margin: "7px 0 8px",
                            fontSize: 18.5,
                            fontWeight: 800,
                            lineHeight: 1.35,
                          }}
                        >
                          {p.name}
                        </h3>
                        <p
                          style={{
                            margin: "0 0 16px",
                            fontSize: 13.5,
                            color: "#475569",
                            lineHeight: 1.65,
                          }}
                        >
                          {p.description}
                        </p>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "baseline",
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 20,
                              fontWeight: 800,
                              color: "#059669",
                            }}
                          >
                            {Number(p.price).toLocaleString()} {currency}
                          </span>
                          {p.oldPrice && (
                            <span
                              style={{
                                fontSize: 13.5,
                                color: "#94a3b8",
                                textDecoration: "line-through",
                              }}
                            >
                              {Number(p.oldPrice).toLocaleString()} {currency}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ padding: "0 20px 20px" }}>
                      <button
                        type="button"
                        className="st-btn primary st-buy-pulse"
                      >
                        <span className="st-word-pulse">{t.buyNow}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>

      {cartOpen && (
        <div className="st-drawer-bg" onClick={() => setCartOpen(false)}>
          <aside className="st-drawer" onClick={(e) => e.stopPropagation()}>
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 12,
                  borderBottom: "1px solid #e5e7eb",
                  marginBottom: 14,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  {t.cart} ({cartCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="st-opt"
                >
                  ✕
                </button>
              </div>

              {cart.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: 13.5 }}>{t.emptyCart}</p>
              ) : (
                <>
                  {renderFreeShippingBanner(cartSubtotal)}
                  {cart.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        padding: "11px 0",
                        borderBottom: "1px solid #f1f5f9",
                        fontSize: 13.5,
                      }}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center", gap: 10 }}
                      >
                        <img
                          src={sanitizeImageSrc(item.image)}
                          alt={item.name}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 10,
                            objectFit: "cover",
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700 }}>{item.name}</div>
                          <div style={{ color: "#64748b", fontSize: 12 }}>
                            {[item.color, item.size].filter(Boolean).join(" / ")}{" "}
                            × {item.qty}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{ display: "flex", alignItems: "center", gap: 6 }}
                      >
                        <strong style={{ color: "#059669" }}>
                          {(item.price * item.qty).toLocaleString()} {currency}
                        </strong>
                        <button
                          type="button"
                          onClick={() => {
                            setCart((prev) => prev.filter((_, i) => i !== idx));
                            notifyFeedback("success", "تم حذف العنصر من السلة.");
                          }}
                          className="st-opt"
                          style={{ color: "#dc2626" }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {cart.length > 0 && (
              <form
                onSubmit={(e) => {
                  setCheckoutFromCart(true);
                  submitOrder(e);
                }}
                style={{
                  borderTop: "1px solid #e5e7eb",
                  paddingTop: 14,
                  display: "flex",
                  flexDirection: "column",
                  gap: 9,
                }}
              >
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {t.subtotal}: {cartSubtotal.toLocaleString()} {currency}
                </div>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder={t.fullName}
                  className="st-field"
                />
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder={t.phone}
                  className="st-field"
                />
                {renderPromoAndContactFields()}
                {renderWilayaAndCommuneSelector()}
                <button
                  type="submit"
                  onClick={() => setCheckoutFromCart(true)}
                  className="st-btn primary st-buy-pulse"
                >
                  {t.checkoutCart} ·{" "}
                  <span className="st-word-pulse">{t.buyNow}</span>
                </button>
              </form>
            )}
          </aside>
        </div>
      )}

      {settingsOpen && (policies.adminPin || "").trim() && !adminUnlocked ? (
        <div className="st-overlay" onClick={() => setSettingsOpen(false)}>
          <div className="st-confirm-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 800 }}>
              🔒 قفل لوحة الإدارة
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              أدخل رمز المرور للوصول إلى إعدادات المتجر والطلبات.
            </p>
            <input
              type="password"
              dir="ltr"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="رمز المرور"
              className="st-field"
              style={{ marginBottom: 12, textAlign: "center" }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  if (pinInput.trim() === (policies.adminPin || "").trim()) {
                    setAdminUnlocked(true);
                    notifyFeedback("success", "تم فتح لوحة الإدارة.");
                  } else {
                    notifyFeedback("error", "رمز المرور غير صحيح.");
                  }
                }}
                className="st-btn primary"
                style={{ flex: 1 }}
              >
                دخول
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="st-btn"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      ) : (
        settingsOpen && (
          <div
            className="st-side-backdrop"
            onClick={() => setSettingsOpen(false)}
          >
            <div
              className="st-side-panel"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "15px 22px",
                  borderBottom: "1px solid #e5e7eb",
                  background: "#f8fafc",
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                    إعدادات المتجر والإدارة
                  </h2>
                  <span style={{ fontSize: 12.5, color: "#64748b" }}>
                    الثيم الحالي: {activeTheme.labelAr} · إجمالي المبيعات:{" "}
                    {totalSales.toLocaleString()} {currency} · الطلبات المحددة:{" "}
                    {filteredOrdersByRange.length}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {(policies.adminPin || "").trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminUnlocked(false);
                        setSettingsOpen(false);
                      }}
                      className="st-opt"
                    >
                      🔒 قفل
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="st-opt"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="st-admin-body">
                <aside className="st-sidebar">
                  {(
                    [
                      [
                        "orders",
                        "📦",
                        `الطلبات (${store.orders?.length || 0})`,
                      ],
                      [
                        "products",
                        "🛍️",
                        `المنتجات (${store.products?.length || 0})`,
                      ],
                      [
                        "wilayas",
                        "🚚",
                        `البلدان والولايات (${allDestinations.length})`,
                      ],
                      ["store", "🎨", "المتجر والألوان"],
                      ["apps", "🧩", "التطبيقات"],
                      [
                        "policies",
                        "🛡️",
                        `السياسات والشركات (${couriersList.length})`,
                      ],
                      ["json", "{ }", "بيانات JSON"],
                    ] as const
                  ).map(([id, icon, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAdminTab(id)}
                      className={`st-side-item ${adminTab === id ? "active" : ""}`}
                    >
                      <span>{icon}</span>
                      <span>{label}</span>
                    </button>
                  ))}
                </aside>

                <div className="st-admin-content">
                  {adminNotice && (
                    <div
                      style={{
                        background: "#ecfdf5",
                        border: "1px solid #a7f3d0",
                        color: "#065f46",
                        padding: "9px 12px",
                        borderRadius: 10,
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 14,
                      }}
                    >
                      {adminNotice}
                    </div>
                  )}

                  {adminTab === "orders" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <form
                        onSubmit={createPhoneOrderFromAdmin}
                        style={{
                          border: `1px solid ${activeTheme.accent}44`,
                          borderRadius: 16,
                          padding: 15,
                          background: activeTheme.accentSoft,
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: 13.5,
                            color: activeTheme.accentDark,
                          }}
                        >
                          📞 إضافة طلب جديد مباشرة (عند اتصال العميل هاتفياً)
                        </strong>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(155px, 1fr))",
                            gap: 8,
                          }}
                        >
                          <input
                            type="text"
                            value={phoneOrdName}
                            onChange={(e) => setPhoneOrdName(e.target.value)}
                            placeholder="اسم العميل *"
                            className="st-field"
                          />
                          <input
                            type="tel"
                            value={phoneOrdPhone}
                            onChange={(e) => setPhoneOrdPhone(e.target.value)}
                            placeholder="رقم الهاتف *"
                            className="st-field"
                          />
                          <select
                            value={phoneOrdWilaya}
                            onChange={(e) => {
                              const code = e.target.value;
                              setPhoneOrdWilaya(code);
                              const w = destinationsMap[code];
                              setPhoneOrdCommune(w?.communes?.[0] || "");
                            }}
                            className="st-field st-wilaya-select"
                          >
                            {allDestinations.map((w) => (
                              <option key={w.code} value={w.code}>
                                {formatWilayaOption(w)}
                              </option>
                            ))}
                          </select>
                          <select
                            value={phoneOrdCommune}
                            onChange={(e) => setPhoneOrdCommune(e.target.value)}
                            className="st-field"
                          >
                            {(
                              destinationsMap[phoneOrdWilaya]?.communes || []
                            ).map((com) => (
                              <option key={com} value={com}>
                                {com}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(145px, 1fr))",
                            gap: 8,
                          }}
                        >
                          <select
                            value={phoneOrdProductId}
                            onChange={(e) => {
                              const pid = e.target.value;
                              setPhoneOrdProductId(pid);
                              const p = store.products.find(
                                (x) => x.id === pid
                              );
                              setPhoneOrdColor(p?.colors?.[0] || "");
                              setPhoneOrdSize(p?.sizes?.[0] || "");
                            }}
                            className="st-field"
                          >
                            {(store.products || []).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({Number(p.price).toLocaleString()}{" "}
                                {currency})
                              </option>
                            ))}
                          </select>

                          <select
                            value={phoneOrdColor}
                            onChange={(e) => setPhoneOrdColor(e.target.value)}
                            className="st-field"
                          >
                            <option value="">اللون الافتراضي</option>
                            {(selectedPhoneProduct?.colors || []).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>

                          <select
                            value={phoneOrdSize}
                            onChange={(e) => setPhoneOrdSize(e.target.value)}
                            className="st-field"
                          >
                            <option value="">المقاس الافتراضي</option>
                            {(selectedPhoneProduct?.sizes || []).map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            min={1}
                            value={phoneOrdQty}
                            onChange={(e) =>
                              setPhoneOrdQty(
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            placeholder="الكمية"
                            className="st-field"
                          />

                          <select
                            value={phoneOrdDelivery}
                            onChange={(e) =>
                              setPhoneOrdDelivery(
                                e.target.value as "home" | "stopdesk"
                              )
                            }
                            className="st-field"
                          >
                            <option value="home">
                              منزل (
                              {getWilayaShippingPrice(phoneOrdWilaya, "home")}{" "}
                              {currency})
                            </option>
                            <option value="stopdesk">
                              Stop Desk (
                              {getWilayaShippingPrice(
                                phoneOrdWilaya,
                                "stopdesk"
                              )}{" "}
                              {currency})
                            </option>
                          </select>

                          <input
                            type="number"
                            min={0}
                            value={phoneOrdCustomPrice}
                            onChange={(e) =>
                              setPhoneOrdCustomPrice(e.target.value)
                            }
                            placeholder={`سعر الوحدة (${selectedPhoneProduct?.price || 0})`}
                            className="st-field"
                          />
                        </div>

                        <button type="submit" className="st-btn primary">
                          + حفظ ورفع الطلب الهاتفي فوراً
                        </button>
                      </form>

                      {editingOrderId && (
                        <form
                          onSubmit={saveEditedOrder}
                          style={{
                            border: `2px solid ${activeTheme.accent}`,
                            borderRadius: 16,
                            padding: 16,
                            background: activeTheme.accentSoft,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <strong
                              style={{
                                fontSize: 13.5,
                                color: activeTheme.accentDark,
                              }}
                            >
                              ✏️ تعديل الطلب {editingOrderId} (البيانات +
                              المنتجات + السعر)
                            </strong>
                            <button
                              type="button"
                              onClick={() => setEditingOrderId(null)}
                              className="st-opt"
                            >
                              إلغاء
                            </button>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(160px, 1fr))",
                              gap: 8,
                            }}
                          >
                            <input
                              type="text"
                              value={editOrdName}
                              onChange={(e) => setEditOrdName(e.target.value)}
                              placeholder="اسم العميل *"
                              className="st-field"
                            />
                            <input
                              type="tel"
                              value={editOrdPhone}
                              onChange={(e) => setEditOrdPhone(e.target.value)}
                              placeholder="رقم الهاتف *"
                              className="st-field"
                            />
                            <select
                              value={editOrdWilayaCode}
                              onChange={(e) => {
                                const code = e.target.value;
                                setEditOrdWilayaCode(code);
                                const w = destinationsMap[code];
                                setEditOrdCommune(w?.communes?.[0] || "");
                                setEditOrdShipping(
                                  getWilayaShippingPrice(code, editOrdDelivery)
                                );
                              }}
                              className="st-field st-wilaya-select"
                            >
                              {allDestinations.map((w) => (
                                <option key={w.code} value={w.code}>
                                  {formatWilayaOption(w)}
                                </option>
                              ))}
                            </select>
                            <select
                              value={editOrdCommune}
                              onChange={(e) =>
                                setEditOrdCommune(e.target.value)
                              }
                              className="st-field"
                            >
                              {(
                                destinationsMap[editOrdWilayaCode]?.communes ||
                                []
                              ).map((com) => (
                                <option key={com} value={com}>
                                  {com}
                                </option>
                              ))}
                            </select>
                          </div>

                          {editOrdItems.map((it, iIdx) => (
                            <div
                              key={iIdx}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "2fr 1fr 1fr",
                                gap: 8,
                                alignItems: "center",
                                background: "#ffffff",
                                padding: 8,
                                borderRadius: 10,
                              }}
                            >
                              <span style={{ fontSize: 13, fontWeight: 700 }}>
                                {it.name}{" "}
                                {[it.color, it.size].filter(Boolean).length
                                  ? `(${[it.color, it.size].filter(Boolean).join("/")})`
                                  : ""}
                              </span>
                              <label
                                style={{ fontSize: 11.5, fontWeight: 700 }}
                              >
                                الكمية:
                                <input
                                  type="number"
                                  min={1}
                                  value={it.qty}
                                  onChange={(e) => {
                                    const q = Math.max(
                                      1,
                                      Number(e.target.value) || 1
                                    );
                                    const nextItems = editOrdItems.map(
                                      (row, idx) =>
                                        idx === iIdx ? { ...row, qty: q } : row
                                    );
                                    setEditOrdItems(nextItems);
                                    const sub = nextItems.reduce(
                                      (s, r) => s + r.price * r.qty,
                                      0
                                    );
                                    setEditOrdCustomTotal(
                                      String(
                                        sub + (Number(editOrdShipping) || 0)
                                      )
                                    );
                                  }}
                                  className="st-field"
                                  style={{ padding: "5px 8px", marginTop: 2 }}
                                />
                              </label>
                              <label
                                style={{ fontSize: 11.5, fontWeight: 700 }}
                              >
                                سعر الوحدة ({currency}):
                                <input
                                  type="number"
                                  min={0}
                                  value={it.price}
                                  onChange={(e) => {
                                    const pr = Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    );
                                    const nextItems = editOrdItems.map(
                                      (row, idx) =>
                                        idx === iIdx
                                          ? { ...row, price: pr }
                                          : row
                                    );
                                    setEditOrdItems(nextItems);
                                    const sub = nextItems.reduce(
                                      (s, r) => s + r.price * r.qty,
                                      0
                                    );
                                    setEditOrdCustomTotal(
                                      String(
                                        sub + (Number(editOrdShipping) || 0)
                                      )
                                    );
                                  }}
                                  className="st-field"
                                  style={{ padding: "5px 8px", marginTop: 2 }}
                                />
                              </label>
                            </div>
                          ))}

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                              gap: 8,
                            }}
                          >
                            <label style={{ fontSize: 12, fontWeight: 700 }}>
                              سعر التوصيل ({currency}):
                              <input
                                type="number"
                                min={0}
                                value={editOrdShipping}
                                onChange={(e) => {
                                  const sh = Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  );
                                  setEditOrdShipping(sh);
                                  const sub = editOrdItems.reduce(
                                    (s, r) => s + r.price * r.qty,
                                    0
                                  );
                                  setEditOrdCustomTotal(String(sub + sh));
                                }}
                                className="st-field"
                                style={{ marginTop: 3 }}
                              />
                            </label>
                            <label style={{ fontSize: 12, fontWeight: 700 }}>
                              السعر الإجمالي النهائي ({currency}):
                              <input
                                type="number"
                                min={0}
                                value={editOrdCustomTotal}
                                onChange={(e) =>
                                  setEditOrdCustomTotal(e.target.value)
                                }
                                className="st-field"
                                style={{
                                  marginTop: 3,
                                  fontWeight: 800,
                                  color: "#059669",
                                }}
                              />
                            </label>
                          </div>

                          <button type="submit" className="st-btn primary">
                            ✓ حفظ تعديلات الطلب والسعر
                          </button>
                        </form>
                      )}

                      <div
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 16,
                          padding: 14,
                          background: "#f8fafc",
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: 13.5 }}>
                            📊 حساب الطرود والمنتجات:
                          </strong>
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 6,
                            }}
                          >
                            {(
                              [
                                ["7d", "آخر 7 أيام"],
                                ["15d", "آخر 15 يوماً"],
                                ["all", "كل الفترة"],
                              ] as const
                            ).map(([rk, rLabel]) => (
                              <button
                                key={rk}
                                type="button"
                                onClick={() => setStatsRange(rk)}
                                className={`st-cat ${statsRange === rk ? "active" : ""}`}
                                style={{ padding: "5px 12px", fontSize: 12 }}
                              >
                                {rLabel}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={exportOrdersAndProductsCsv}
                              className="st-btn"
                              style={{
                                padding: "5px 12px",
                                fontSize: 12,
                                background: "#047857",
                                borderColor: "#047857",
                                color: "#ffffff",
                              }}
                            >
                              📥 تصدير CSV
                            </button>
                          </div>
                        </div>

                        <div className="st-stats-grid">
                          <div className="st-stat-card">
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#64748b",
                                fontWeight: 700,
                              }}
                            >
                              📥 الطرود الداخلة (الطلبات)
                            </div>
                            <div
                              style={{
                                fontSize: 17,
                                fontWeight: 800,
                                color: "#1d4ed8",
                                marginTop: 4,
                              }}
                            >
                              {periodStats.incomingOrdersCount} طلب
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#475569",
                                marginTop: 2,
                              }}
                            >
                              إجمالي القطع: {periodStats.incomingParcelsQty}
                            </div>
                          </div>

                          <div className="st-stat-card">
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#64748b",
                                fontWeight: 700,
                              }}
                            >
                              📤 الطرود الخارجة (المرسلة)
                            </div>
                            <div
                              style={{
                                fontSize: 17,
                                fontWeight: 800,
                                color: "#047857",
                                marginTop: 4,
                              }}
                            >
                              {periodStats.outgoingOrdersCount} طرد
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#475569",
                                marginTop: 2,
                              }}
                            >
                              قطع مشحونة: {periodStats.outgoingParcelsQty}
                            </div>
                          </div>

                          <div className="st-stat-card">
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#64748b",
                                fontWeight: 700,
                              }}
                            >
                              ✅ مؤكد / ⏳ انتظار / ❌ ملغى
                            </div>
                            <div
                              style={{
                                fontSize: 14.5,
                                fontWeight: 800,
                                marginTop: 6,
                              }}
                            >
                              <span style={{ color: "#15803d" }}>
                                {periodStats.confirmedCount}
                              </span>
                              {" · "}
                              <span style={{ color: "#b45309" }}>
                                {periodStats.pendingCount}
                              </span>
                              {" · "}
                              <span style={{ color: "#dc2626" }}>
                                {periodStats.cancelledCount}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#475569",
                                marginTop: 3,
                              }}
                            >
                              قيمة الفترة:{" "}
                              {periodStats.activeRevenue.toLocaleString()}{" "}
                              {currency}
                            </div>
                          </div>

                          <div className="st-stat-card">
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#64748b",
                                fontWeight: 700,
                              }}
                            >
                              🛍️ حساب المنتجات والمخزون
                            </div>
                            <div
                              style={{
                                fontSize: 15,
                                fontWeight: 800,
                                color: "#0f172a",
                                marginTop: 4,
                              }}
                            >
                              {periodStats.productModelsCount} منتج ·{" "}
                              {periodStats.totalStockUnits} قطعة
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#059669",
                                fontWeight: 700,
                                marginTop: 3,
                              }}
                            >
                              قيمة المخزون:{" "}
                              {periodStats.stockValue.toLocaleString()}{" "}
                              {currency}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 6,
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#475569",
                          }}
                        >
                          تصفية:
                        </span>
                        {(
                          [
                            ["all", "الكل"],
                            ["pending", "⏳ قيد الانتظار"],
                            ["confirmed", "✓ مؤكد"],
                            ["dispatched", "🚚 مرسل للشركة"],
                            ["phone", "📞 هاتف"],
                            ["cancelled", "✕ ملغى"],
                          ] as const
                        ).map(([fk, flbl]) => (
                          <button
                            key={fk}
                            type="button"
                            onClick={() => setOrderFilter(fk)}
                            className={`st-cat ${orderFilter === fk ? "active" : ""}`}
                            style={{ padding: "5px 11px", fontSize: 12 }}
                          >
                            {flbl}
                          </button>
                        ))}
                      </div>

                      <div className="st-legend-bar">
                        <span style={{ color: "#475569" }}>دليل الألوان:</span>
                        <span
                          className="st-badge-pill"
                          style={{ background: "#fef3c7", color: "#92400e" }}
                        >
                          ⏳ قيد الانتظار
                        </span>
                        <span
                          className="st-badge-pill"
                          style={{ background: "#dcfce7", color: "#166534" }}
                        >
                          ✓ مؤكد
                        </span>
                        <span
                          className="st-badge-pill"
                          style={{ background: "#fee2e2", color: "#991b1b" }}
                        >
                          ✕ ملغى
                        </span>
                        <span
                          className="st-badge-pill"
                          style={{ background: "#dbeafe", color: "#1e40af" }}
                        >
                          🚚 مرسل لشركة التوصيل
                        </span>
                      </div>

                      {!visibleOrders.length ? (
                        <p style={{ color: "#64748b", fontSize: 13.5 }}>
                          لا توجد طلبات مطابقة للتصفية الحالية.
                        </p>
                      ) : (
                        visibleOrders.map((ord) => {
                          const statusStyle =
                            ord.status === "confirmed"
                              ? {
                                  bg: "#dcfce7",
                                  color: "#166534",
                                  border: "#86efac",
                                  label: "✓ مؤكد",
                                }
                              : ord.status === "cancelled"
                                ? {
                                    bg: "#fee2e2",
                                    color: "#991b1b",
                                    border: "#fca5a5",
                                    label: "✕ ملغى",
                                  }
                                : {
                                    bg: "#fef3c7",
                                    color: "#92400e",
                                    border: "#fcd34d",
                                    label: "⏳ قيد الانتظار",
                                  };

                          return (
                            <div
                              key={ord.id}
                              style={{
                                border: `1px solid ${ord.dispatchedCourier ? "#93c5fd" : statusStyle.border}`,
                                borderRadius: 14,
                                padding: 14,
                                background: ord.dispatchedCourier
                                  ? "#eff6ff"
                                  : "#f8fafc",
                                display: "flex",
                                flexDirection: "column",
                                gap: 10,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: 10,
                                }}
                              >
                                <div style={{ fontSize: 13 }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      flexWrap: "wrap",
                                      alignItems: "center",
                                      gap: 8,
                                    }}
                                  >
                                    <strong dir="ltr">{ord.id}</strong> —{" "}
                                    <strong>{ord.customer.name}</strong> (
                                    {ord.customer.phone})
                                    <span
                                      className="st-badge-pill"
                                      style={{
                                        background: "#f1f5f9",
                                        color: "#334155",
                                      }}
                                    >
                                      🕒{" "}
                                      {contactTimeLabelText(
                                        ord.customer.contactTime
                                      )}
                                    </span>
                                    {ord.source === "phone" && (
                                      <span
                                        className="st-badge-pill"
                                        style={{
                                          background: "#f3e8ff",
                                          color: "#6b21a8",
                                        }}
                                      >
                                        📞 هاتف
                                      </span>
                                    )}
                                    <span
                                      className="st-badge-pill"
                                      style={{
                                        background: statusStyle.bg,
                                        color: statusStyle.color,
                                      }}
                                    >
                                      {statusStyle.label}
                                    </span>
                                    {ord.dispatchedCourier && (
                                      <span
                                        className="st-badge-pill"
                                        style={{
                                          background: "#2563eb",
                                          color: "#ffffff",
                                        }}
                                      >
                                        🚚 مرسل: {ord.dispatchedCourier}
                                        {ord.trackingCode
                                          ? ` (${ord.trackingCode})`
                                          : ""}
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    style={{ color: "#64748b", marginTop: 4 }}
                                  >
                                    {ord.customer.wilaya}
                                    {ord.customer.commune
                                      ? ` · ${ord.customer.commune}`
                                      : ""}{" "}
                                    ·{" "}
                                    {ord.items
                                      .map((i) => `${i.name} ×${i.qty}`)
                                      .join(", ")}
                                  </div>
                                </div>

                                <div
                                  style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "center",
                                    gap: 8,
                                  }}
                                >
                                  <strong style={{ color: "#059669" }}>
                                    {ord.total.toLocaleString()} {currency}
                                  </strong>

                                  <button
                                    type="button"
                                    onClick={() => printOrderReceipt(ord)}
                                    className="st-opt"
                                  >
                                    🖨️ طباعة
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditOrder(ord)}
                                    className="st-opt"
                                    style={{
                                      background: "#eef2ff",
                                      borderColor: "#c7d2fe",
                                      color: "#3730a3",
                                    }}
                                  >
                                    ✏️ تعديل
                                  </button>

                                  <select
                                    value={
                                      selectedCourierByOrder[ord.id] ||
                                      couriersList[0]?.id ||
                                      ""
                                    }
                                    onChange={(e) =>
                                      setSelectedCourierByOrder((prev) => ({
                                        ...prev,
                                        [ord.id]: e.target.value,
                                      }))
                                    }
                                    className="st-field"
                                    style={{ width: "auto", padding: "6px 8px" }}
                                  >
                                    {couriersList.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.providerName}
                                      </option>
                                    ))}
                                  </select>

                                  <button
                                    type="button"
                                    disabled={dispatchingOrderId === ord.id}
                                    onClick={() => dispatchOrderToCourier(ord.id)}
                                    className="st-btn"
                                    style={{
                                      background: "#2563eb",
                                      borderColor: "#2563eb",
                                      color: "#ffffff",
                                      padding: "7px 12px",
                                      fontSize: 12,
                                    }}
                                  >
                                    {dispatchingOrderId === ord.id
                                      ? "⏳ جارٍ الإرسال..."
                                      : "🚚 إرسال للشركة"}
                                  </button>

                                  <select
                                    value={ord.status}
                                    onChange={(e) => {
                                      const nextStatus = e.target
                                        .value as Order["status"];
                                      persistStore(
                                        {
                                          ...store,
                                          orders: store.orders.map((o) =>
                                            o.id === ord.id
                                              ? { ...o, status: nextStatus }
                                              : o
                                          ),
                                        },
                                        `تم تحديث حالة الطلب ${ord.id} إلى "${nextStatus}".`
                                      );
                                    }}
                                    className="st-field"
                                    style={{
                                      width: "auto",
                                      padding: "6px 8px",
                                      background: statusStyle.bg,
                                      color: statusStyle.color,
                                      borderColor: statusStyle.border,
                                      fontWeight: 700,
                                    }}
                                  >
                                    <option value="pending">
                                      ⏳ قيد الانتظار
                                    </option>
                                    <option value="confirmed">✓ تأكيد</option>
                                    <option value="cancelled">✕ إلغاء</option>
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      persistStore(
                                        {
                                          ...store,
                                          orders: store.orders.filter(
                                            (o) => o.id !== ord.id
                                          ),
                                        },
                                        `تم حذف الطلب ${ord.id}.`
                                      )
                                    }
                                    className="st-opt"
                                    style={{
                                      background: "#fef2f2",
                                      borderColor: "#fecaca",
                                      color: "#dc2626",
                                    }}
                                  >
                                    🗑️ حذف
                                  </button>
                                </div>
                              </div>

                              <input
                                type="text"
                                value={ord.adminNote || ""}
                                onChange={(e) => {
                                  const note = e.target.value;
                                  persistStore({
                                    ...store,
                                    orders: store.orders.map((o) =>
                                      o.id === ord.id
                                        ? { ...o, adminNote: note }
                                        : o
                                    ),
                                  });
                                }}
                                placeholder="📝 ملاحظة داخلية للطلب (مثل: تم الاتصال وتأكيد المقاس)..."
                                className="st-field"
                                style={{
                                  padding: "6px 10px",
                                  fontSize: 12,
                                  background: "#ffffff",
                                }}
                              />
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {adminTab === "products" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      {editingProductDraft && (
                        <form
                          onSubmit={handleSaveEditedProductCard}
                          style={{
                            border: `2px solid ${activeTheme.accent}`,
                            borderRadius: 16,
                            padding: 16,
                            background: activeTheme.accentSoft,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <strong
                              style={{
                                fontSize: 14,
                                color: activeTheme.accentDark,
                              }}
                            >
                              ✏️ تعديل المنتج الحالي: {editingProductDraft.name}
                            </strong>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProductId(null);
                                setEditingProductDraft(null);
                              }}
                              className="st-opt"
                            >
                              إلغاء التعديل
                            </button>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                              gap: 8,
                            }}
                          >
                            <input
                              type="text"
                              value={editingProductDraft.name}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  name: e.target.value,
                                })
                              }
                              placeholder="اسم المنتج *"
                              className="st-field"
                            />
                            <input
                              type="text"
                              value={editingProductDraft.category || ""}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  category: e.target.value,
                                })
                              }
                              placeholder="الفئة"
                              className="st-field"
                            />
                            <input
                              type="number"
                              value={editingProductDraft.price}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  price: Number(e.target.value),
                                })
                              }
                              placeholder={`السعر (${currency}) *`}
                              className="st-field"
                            />
                            <input
                              type="number"
                              value={editingProductDraft.oldPrice ?? ""}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  oldPrice: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                              placeholder="السعر القديم"
                              className="st-field"
                            />
                            <input
                              type="number"
                              value={editingProductDraft.stock ?? 0}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  stock: Number(e.target.value),
                                })
                              }
                              placeholder="المخزون"
                              className="st-field"
                            />
                            <input
                              type="text"
                              value={editingProductDraft.badge || ""}
                              onChange={(e) =>
                                setEditingProductDraft({
                                  ...editingProductDraft,
                                  badge: e.target.value,
                                })
                              }
                              placeholder="الشارة"
                              className="st-field"
                            />
                          </div>

                          <div>
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                marginBottom: 6,
                              }}
                            >
                              <span style={{ fontSize: 12, fontWeight: 700 }}>
                                صور هذا المنتج فقط ({(editingProductDraft.images || []).length}):
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  editImagesInputRef.current?.click()
                                }
                                className="st-opt"
                              >
                                + رفع صورة لهذا المنتج
                              </button>
                              <input
                                ref={editImagesInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) =>
                                  handleUploadImagesBatch(e, (addedUrls) => {
                                    setEditingProductDraft((prev) => {
                                      if (!prev) return prev;
                                      const existing = Array.isArray(prev.images)
                                        ? prev.images
                                        : [];
                                      return {
                                        ...prev,
                                        images: sanitizeProductImages([
                                          ...existing,
                                          ...addedUrls,
                                        ]),
                                      };
                                    });
                                  })
                                }
                                style={{ display: "none" }}
                              />
                            </div>

                            <div style={{ display: "flex", gap: 6 }}>
                              <input
                                type="url"
                                dir="ltr"
                                value={editImageUrlDraft}
                                onChange={(e) =>
                                  setEditImageUrlDraft(e.target.value)
                                }
                                placeholder="إضافة رابط صورة مباشر لهذا المنتج (https://...)"
                                className="st-field"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleAddDirectImageUrl(
                                    editImageUrlDraft,
                                    (cleanUrl) => {
                                      setEditingProductDraft((prev) => {
                                        if (!prev) return prev;
                                        const existing = Array.isArray(
                                          prev.images
                                        )
                                          ? prev.images
                                          : [];
                                        return {
                                          ...prev,
                                          images: sanitizeProductImages([
                                            ...existing,
                                            cleanUrl,
                                          ]),
                                        };
                                      });
                                    },
                                    () => setEditImageUrlDraft("")
                                  )
                                }
                                className="st-opt"
                              >
                                إضافة رابط
                              </button>
                            </div>

                            {(editingProductDraft.images || []).length > 0 && (
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 10,
                                  marginTop: 10,
                                }}
                              >
                                {(editingProductDraft.images || []).map(
                                  (src, idx) => {
                                    const safeSrc = sanitizeImageSrc(src);
                                    return (
                                      <div
                                        key={`${editingProductDraft.id}-edit-img-${idx}`}
                                        style={{
                                          position: "relative",
                                          width: 84,
                                          height: 84,
                                          borderRadius: 10,
                                          overflow: "hidden",
                                          border: "1px solid #cbd5e1",
                                          backgroundColor: "#ffffff",
                                        }}
                                      >
                                        <img
                                          src={safeSrc}
                                          alt={`صورة ${idx + 1}`}
                                          onError={(e) => {
                                            if (
                                              e.currentTarget.src !==
                                              FALLBACK_PRODUCT_IMAGE
                                            ) {
                                              e.currentTarget.src =
                                                FALLBACK_PRODUCT_IMAGE;
                                            }
                                          }}
                                          style={{
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            display: "block",
                                          }}
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingProductDraft((prev) =>
                                              prev
                                                ? {
                                                    ...prev,
                                                    images: (
                                                      prev.images || []
                                                    ).filter((_, i) => i !== idx),
                                                  }
                                                : prev
                                            )
                                          }
                                          aria-label="حذف الصورة"
                                          style={{
                                            position: "absolute",
                                            top: 4,
                                            right: 4,
                                            width: 22,
                                            height: 22,
                                            borderRadius: "50%",
                                            border: "none",
                                            backgroundColor:
                                              "rgba(17, 24, 39, 0.85)",
                                            color: "#fff",
                                            cursor: "pointer",
                                            fontSize: 13,
                                            lineHeight: 1,
                                          }}
                                        >
                                          ×
                                        </button>
                                      </div>
                                    );
                                  }
                                )}
                              </div>
                            )}
                          </div>

                          <input
                            type="text"
                            value={editingProductDraft.description || ""}
                            onChange={(e) =>
                              setEditingProductDraft({
                                ...editingProductDraft,
                                description: e.target.value,
                              })
                            }
                            placeholder="وصف المنتج..."
                            className="st-field"
                          />

                          <button type="submit" className="st-btn primary">
                            ✓ حفظ التعديلات على المنتج
                          </button>
                        </form>
                      )}

                      <form
                        onSubmit={saveNewProductFromAdmin}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 16,
                          padding: 14,
                          background: "#f8fafc",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <strong style={{ fontSize: 13.5 }}>
                            + إضافة منتج جديد
                          </strong>
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(150px, 1fr))",
                            gap: 8,
                          }}
                        >
                          <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="اسم المنتج *"
                            className="st-field"
                          />
                          <input
                            type="text"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder="الفئة (أحذية / ملابس)"
                            className="st-field"
                          />
                          <input
                            type="number"
                            value={newPrice}
                            onChange={(e) => setNewPrice(e.target.value)}
                            placeholder={`السعر (${currency}) *`}
                            className="st-field"
                          />
                          <input
                            type="number"
                            value={newOldPrice}
                            onChange={(e) => setNewOldPrice(e.target.value)}
                            placeholder="السعر القديم"
                            className="st-field"
                          />
                          <input
                            type="number"
                            value={newStock}
                            onChange={(e) => setNewStock(e.target.value)}
                            placeholder="المخزون"
                            className="st-field"
                          />
                          <input
                            type="text"
                            value={newBadge}
                            onChange={(e) => setNewBadge(e.target.value)}
                            placeholder="الشارة"
                            className="st-field"
                          />
                        </div>

                        <div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 6,
                            }}
                          >
                            <span style={{ fontSize: 12, fontWeight: 700 }}>
                              صور المنتج الجديد ({newImagesList.length}):
                            </span>
                            <button
                              type="button"
                              onClick={() => newImagesInputRef.current?.click()}
                              className="st-opt"
                            >
                              رفع صورة عالية الدقة
                            </button>
                            <input
                              ref={newImagesInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) =>
                                handleUploadImagesBatch(e, (addedUrls) => {
                                  setNewImagesList((prev) =>
                                    sanitizeProductImages([
                                      ...prev,
                                      ...addedUrls,
                                    ])
                                  );
                                })
                              }
                              style={{ display: "none" }}
                            />
                          </div>

                          <div style={{ display: "flex", gap: 6 }}>
                            <input
                              type="url"
                              dir="ltr"
                              value={newImageUrlDraft}
                              onChange={(e) =>
                                setNewImageUrlDraft(e.target.value)
                              }
                              placeholder="أو الصق رابط صورة مباشر (https://...)"
                              className="st-field"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddDirectImageUrl(
                                    newImageUrlDraft,
                                    (cleanUrl) => {
                                      setNewImagesList((prev) =>
                                        sanitizeProductImages([
                                          ...prev,
                                          cleanUrl,
                                        ])
                                      );
                                    },
                                    () => setNewImageUrlDraft("")
                                  );
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleAddDirectImageUrl(
                                  newImageUrlDraft,
                                  (cleanUrl) => {
                                    setNewImagesList((prev) =>
                                      sanitizeProductImages([...prev, cleanUrl])
                                    );
                                  },
                                  () => setNewImageUrlDraft("")
                                )
                              }
                              className="st-opt"
                            >
                              إضافة رابط
                            </button>
                          </div>

                          {newImagesList.length > 0 && (
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 10,
                                marginTop: 10,
                              }}
                            >
                              {newImagesList.map((src, idx) => (
                                <div
                                  key={`new-img-${idx}`}
                                  style={{
                                    position: "relative",
                                    width: 88,
                                    height: 88,
                                    borderRadius: 10,
                                    overflow: "hidden",
                                    border: "1px solid #d1d5db",
                                    backgroundColor: "#f9fafb",
                                  }}
                                >
                                  <img
                                    src={sanitizeImageSrc(src)}
                                    alt={`صورة المنتج ${idx + 1}`}
                                    onError={(e) => {
                                      if (
                                        e.currentTarget.src !==
                                        FALLBACK_PRODUCT_IMAGE
                                      ) {
                                        e.currentTarget.src =
                                          FALLBACK_PRODUCT_IMAGE;
                                      }
                                    }}
                                    style={{
                                      width: "100%",
                                      height: "100%",
                                      objectFit: "cover",
                                      display: "block",
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setNewImagesList((prev) =>
                                        prev.filter((_, i) => i !== idx)
                                      )
                                    }
                                    aria-label="حذف الصورة"
                                    style={{
                                      position: "absolute",
                                      top: 4,
                                      right: 4,
                                      width: 22,
                                      height: 22,
                                      borderRadius: "50%",
                                      border: "none",
                                      backgroundColor: "rgba(17, 24, 39, 0.8)",
                                      color: "#fff",
                                      cursor: "pointer",
                                      fontSize: 13,
                                      lineHeight: 1,
                                    }}
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: 12,
                              fontWeight: 700,
                              marginBottom: 5,
                            }}
                          >
                            الألوان (اكتب مثلاً &quot;أبيض&quot; واضغط Enter):
                          </label>
                          <div className="st-tag-box">
                            {colorsList.map((c) => (
                              <span key={c} className="st-tag-pill">
                                <span>{c}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setColorsList((prev) =>
                                      prev.filter((item) => item !== c)
                                    )
                                  }
                                  className="st-tag-del"
                                  aria-label={`حذف ${c}`}
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                            <input
                              type="text"
                              value={colorDraft}
                              onChange={(e) => setColorDraft(e.target.value)}
                              onKeyDown={(e) =>
                                handleTagKeyDown(
                                  e,
                                  colorDraft,
                                  setColorDraft,
                                  colorsList,
                                  setColorsList
                                )
                              }
                              placeholder="أبيض + Enter..."
                              style={{
                                border: "none",
                                outline: "none",
                                flex: 1,
                                minWidth: 120,
                                fontSize: 13,
                                background: "transparent",
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: 12,
                              fontWeight: 700,
                              marginBottom: 5,
                            }}
                          >
                            المقاسات (اكتب مثلاً &quot;42&quot; أو &quot;L&quot; واضغط Enter):
                          </label>
                          <div className="st-tag-box">
                            {sizesList.map((s) => (
                              <span key={s} className="st-tag-pill">
                                <span>{s}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSizesList((prev) =>
                                      prev.filter((item) => item !== s)
                                    )
                                  }
                                  className="st-tag-del"
                                  aria-label={`حذف ${s}`}
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                            <input
                              type="text"
                              value={sizeDraft}
                              onChange={(e) => setSizeDraft(e.target.value)}
                              onKeyDown={(e) =>
                                handleTagKeyDown(
                                  e,
                                  sizeDraft,
                                  setSizeDraft,
                                  sizesList,
                                  setSizesList
                                )
                              }
                              placeholder="42 أو L + Enter..."
                              style={{
                                border: "none",
                                outline: "none",
                                flex: 1,
                                minWidth: 120,
                                fontSize: 13,
                                background: "transparent",
                              }}
                            />
                          </div>
                        </div>

                        <input
                          type="text"
                          value={newDesc}
                          onChange={(e) => setNewDesc(e.target.value)}
                          placeholder="الوصف..."
                          className="st-field"
                        />

                        <button type="submit" className="st-btn primary">
                          إضافة المنتج
                        </button>
                      </form>

                      {store.products.map((p) => {
                        const safeThumb = getSafeProductImages(p.images)[0];
                        return (
                          <div
                            key={p.id}
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              border:
                                editingProductId === p.id
                                  ? `2px solid ${activeTheme.accent}`
                                  : "1px solid #e2e8f0",
                              borderRadius: 12,
                              padding: "10px 14px",
                              fontSize: 13,
                              background:
                                editingProductId === p.id
                                  ? activeTheme.accentSoft
                                  : "#ffffff",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                              }}
                            >
                              <img
                                src={safeThumb}
                                alt={p.name}
                                onError={(e) => {
                                  if (
                                    e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE
                                  ) {
                                    e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                                  }
                                }}
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 8,
                                  objectFit: "cover",
                                }}
                              />
                              <div>
                                <strong>{p.name}</strong> —{" "}
                                <span
                                  style={{
                                    color: "#059669",
                                    fontWeight: 700,
                                  }}
                                >
                                  {Number(p.price).toLocaleString()} {currency}
                                </span>{" "}
                                · المخزون: {p.stock ?? 0}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => startEditProduct(p)}
                                className="st-opt"
                              >
                                تعديل
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingProductId === p.id) {
                                    setEditingProductId(null);
                                    setEditingProductDraft(null);
                                  }
                                  persistStore(
                                    {
                                      ...store,
                                      products: store.products.filter(
                                        (x) => x.id !== p.id
                                      ),
                                    },
                                    `تم حذف المنتج "${p.name}".`
                                  );
                                }}
                                className="st-opt"
                                style={{ color: "#dc2626" }}
                              >
                                حذف
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {adminTab === "wilayas" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <form
                        onSubmit={addNewCountryDestination}
                        style={{
                          border: `1px solid ${activeTheme.accent}44`,
                          borderRadius: 16,
                          padding: 15,
                          background: activeTheme.accentSoft,
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: 13.5,
                            color: activeTheme.accentDark,
                          }}
                        >
                          🌍 إضافة بلد / وجهة شحن جديدة من لوحة التحكم
                        </strong>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(150px, 1fr))",
                            gap: 8,
                          }}
                        >
                          <input
                            type="text"
                            value={newCountryAr}
                            onChange={(e) => setNewCountryAr(e.target.value)}
                            placeholder="اسم البلد بالعربية (مثلاً تونس، قطر) *"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCountryFr}
                            onChange={(e) => setNewCountryFr(e.target.value)}
                            placeholder="Country name (e.g. Tunisia)"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCountryCode}
                            onChange={(e) => setNewCountryCode(e.target.value)}
                            placeholder="رمز اختياري (مثلاً TN)"
                            className="st-field"
                          />
                          <input
                            type="number"
                            min={0}
                            value={newCountryHomePrice}
                            onChange={(e) =>
                              setNewCountryHomePrice(e.target.value)
                            }
                            placeholder={`سعر المنزل (${currency})`}
                            className="st-field"
                          />
                          <input
                            type="number"
                            min={0}
                            value={newCountryDeskPrice}
                            onChange={(e) =>
                              setNewCountryDeskPrice(e.target.value)
                            }
                            placeholder={`سعر Stop Desk (${currency})`}
                            className="st-field"
                          />
                        </div>

                        <input
                          type="text"
                          value={newCountryCitiesText}
                          onChange={(e) =>
                            setNewCountryCitiesText(e.target.value)
                          }
                          placeholder="المدن أو المناطق التابعة مفصولة بفاصلة (مثلاً: تونس العاصمة، صفاقس، سوسة)"
                          className="st-field"
                        />

                        <button type="submit" className="st-btn primary">
                          + إضافة البلد الجديد وحفظه
                        </button>
                      </form>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <input
                          type="search"
                          value={wilayaSearch}
                          onChange={(e) => setWilayaSearch(e.target.value)}
                          placeholder="ابحث عن بلد أو ولاية (مثلاً تونس أو 16 أو الجزائر)..."
                          className="st-field"
                          style={{ maxWidth: 360 }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            persistStore(
                              {
                                ...store,
                                wilayaPrices: {},
                                customDestinations: [],
                              },
                              "تمت استعادة الأسعار الافتراضية وحذف البلدان المضافة."
                            )
                          }
                          className="st-opt"
                        >
                          ↺ استعادة الأسعار الافتراضية
                        </button>
                      </div>

                      <div
                        style={{
                          maxHeight: 440,
                          overflowY: "auto",
                          border: "1px solid #e2e8f0",
                          borderRadius: 14,
                        }}
                      >
                        {filteredWilayasForPrices.map((w) => {
                          const homeVal = getWilayaShippingPrice(
                            w.code,
                            "home"
                          );
                          const deskVal = getWilayaShippingPrice(
                            w.code,
                            "stopdesk"
                          );
                          return (
                            <div
                              key={w.code}
                              style={{
                                display: "grid",
                                gridTemplateColumns: w.isCustomCountry
                                  ? "1.5fr 1fr 1fr auto"
                                  : "1.6fr 1fr 1fr",
                                gap: 10,
                                alignItems: "center",
                                padding: "9px 12px",
                                borderBottom: "1px solid #f1f5f9",
                                fontSize: 12.5,
                              }}
                            >
                              <div>
                                <strong>{formatWilayaOption(w)}</strong>
                              </div>
                              <label style={{ fontSize: 11, fontWeight: 700 }}>
                                منزل ({currency}):
                                <input
                                  type="number"
                                  min={0}
                                  value={homeVal}
                                  onChange={(e) => {
                                    const val = Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    );
                                    persistStore(
                                      {
                                        ...store,
                                        wilayaPrices: {
                                          ...(store.wilayaPrices || {}),
                                          [w.code]: {
                                            ...(store.wilayaPrices?.[w.code] ||
                                              {}),
                                            home: val,
                                          },
                                        },
                                      },
                                      `تم تحديث سعر التوصيل للمنزل في ${w.ar} إلى ${val} ${currency}.`
                                    );
                                  }}
                                  className="st-field"
                                  style={{ padding: "5px 8px", marginTop: 2 }}
                                />
                              </label>
                              <label style={{ fontSize: 11, fontWeight: 700 }}>
                                Stop Desk ({currency}):
                                <input
                                  type="number"
                                  min={0}
                                  value={deskVal}
                                  onChange={(e) => {
                                    const val = Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    );
                                    persistStore(
                                      {
                                        ...store,
                                        wilayaPrices: {
                                          ...(store.wilayaPrices || {}),
                                          [w.code]: {
                                            ...(store.wilayaPrices?.[w.code] ||
                                              {}),
                                            desk: val,
                                          },
                                        },
                                      },
                                      `تم تحديث سعر Stop Desk في ${w.ar} إلى ${val} ${currency}.`
                                    );
                                  }}
                                  className="st-field"
                                  style={{ padding: "5px 8px", marginTop: 2 }}
                                />
                              </label>
                              {w.isCustomCountry && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextExtras = (
                                      store.customDestinations || []
                                    ).filter((d) => d.code !== w.code);
                                    if (buyerWilaya === w.code) {
                                      setBuyerWilaya("16");
                                    }
                                    if (phoneOrdWilaya === w.code) {
                                      setPhoneOrdWilaya("16");
                                    }
                                    persistStore(
                                      {
                                        ...store,
                                        customDestinations: nextExtras,
                                      },
                                      `تم حذف البلد "${w.ar}".`
                                    );
                                  }}
                                  className="st-opt"
                                  style={{ color: "#dc2626" }}
                                >
                                  حذف
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {adminTab === "store" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            marginBottom: 8,
                          }}
                        >
                          اختر ثيم الألوان للمتجر:
                        </div>
                        <div
                          style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
                        >
                          {(Object.keys(THEMES) as ThemeKey[]).map((tk) => {
                            const th = THEMES[tk];
                            const isSelected =
                              (store.settings.theme || "royal") === tk;
                            return (
                              <button
                                key={tk}
                                type="button"
                                onClick={() =>
                                  persistStore(
                                    {
                                      ...store,
                                      settings: {
                                        ...store.settings,
                                        theme: tk,
                                      },
                                    },
                                    `تم تطبيق ثيم "${th.labelAr}".`
                                  )
                                }
                                className="st-opt"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 8,
                                  borderColor: isSelected
                                    ? th.accent
                                    : "#cbd5e1",
                                  background: isSelected
                                    ? th.accentSoft
                                    : "#fff",
                                }}
                              >
                                <span
                                  style={{
                                    width: 14,
                                    height: 14,
                                    borderRadius: 999,
                                    background: th.accent,
                                    display: "inline-block",
                                  }}
                                />
                                <span>{th.labelAr}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={store.settings.storeName}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              storeName: e.target.value,
                            },
                          })
                        }
                        placeholder="اسم المتجر"
                        className="st-field"
                      />
                      <input
                        type="text"
                        value={store.settings.storeTagline}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              storeTagline: e.target.value,
                            },
                          })
                        }
                        placeholder="وصف المتجر"
                        className="st-field"
                      />
                      <input
                        type="text"
                        value={store.settings.supportPhone}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              supportPhone: e.target.value,
                            },
                          })
                        }
                        placeholder="رقم الهاتف العلوي"
                        className="st-field"
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <input
                          type="text"
                          dir="ltr"
                          value={store.settings.logoUrl || ""}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                logoUrl: e.target.value,
                              },
                            })
                          }
                          placeholder="رابط الشعار (Logo)"
                          className="st-field"
                        />
                        <label className="st-opt">
                          رفع شعار عالي الدقة
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleHighResImageFile(e, (url) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    logoUrl: url,
                                  },
                                })
                              )
                            }
                            style={{ display: "none" }}
                          />
                        </label>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <input
                          type="text"
                          dir="ltr"
                          value={store.settings.heroBackgroundUrl || ""}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                heroBackgroundUrl: e.target.value,
                              },
                            })
                          }
                          placeholder="رابط صورة خلفية الواجهة"
                          className="st-field"
                        />
                        <label className="st-opt">
                          رفع خلفية عالية الدقة
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleHighResImageFile(e, (url) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    heroBackgroundUrl: url,
                                  },
                                })
                              )
                            }
                            style={{ display: "none" }}
                          />
                        </label>
                      </div>
                      {(
                        [
                          ["facebook", "Facebook"],
                          ["instagram", "Instagram"],
                          ["tiktok", "TikTok"],
                          ["youtube", "YouTube"],
                          ["whatsapp", "WhatsApp"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <input
                          key={k}
                          type="url"
                          dir="ltr"
                          value={socials[k] || ""}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                socialLinks: {
                                  ...socials,
                                  [k]: e.target.value,
                                },
                              },
                            })
                          }
                          placeholder={`${lbl} URL`}
                          className="st-field"
                        />
                      ))}
                    </div>
                  )}

                  {adminTab === "apps" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      <div className="st-apps-grid">
                        <div
                          className="st-app-card"
                          style={{ borderColor: "#cbd5e1" }}
                        >
                          <div className="st-app-head">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 11,
                              }}
                            >
                              <div
                                className="st-app-icon-box"
                                style={{ background: "#090d16" }}
                              >
                                <TikTokIcon size={23} />
                              </div>
                              <div>
                                <div style={{ fontSize: 15, fontWeight: 800 }}>
                                  تيك توك · TikTok
                                </div>
                                <div
                                  style={{ fontSize: 11.5, color: "#64748b" }}
                                >
                                  بكسل ورمز تتبع إعلانات تيك توك
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: ttPixelId.trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: ttPixelId.trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {ttPixelId.trim() ? "✓ مفعل" : "غير مضبوط"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            معرّف بكسل تيك توك (TikTok Pixel ID):
                            <input
                              type="text"
                              dir="ltr"
                              value={marketing.tiktokPixelId}
                              onChange={(e) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      tiktokPixelId: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="CXXXXXXXXXXXXXXXXX"
                              className="st-field"
                              style={{ marginTop: 4 }}
                            />
                          </label>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            رمز إعلانات تيك توك (TikTok Ads Token):
                            <input
                              type="password"
                              dir="ltr"
                              value={marketing.tiktokAdsToken}
                              onChange={(e) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      tiktokAdsToken: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="TikTok Ads Access Token"
                              className="st-field"
                              style={{ marginTop: 4 }}
                            />
                          </label>
                        </div>

                        <div
                          className="st-app-card"
                          style={{ borderColor: "#bfdbfe" }}
                        >
                          <div className="st-app-head">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 11,
                              }}
                            >
                              <div
                                className="st-app-icon-box"
                                style={{ background: "#1877f2" }}
                              >
                                <FacebookIcon size={23} />
                              </div>
                              <div>
                                <div style={{ fontSize: 15, fontWeight: 800 }}>
                                  فيسبوك · Facebook
                                </div>
                                <div
                                  style={{ fontSize: 11.5, color: "#64748b" }}
                                >
                                  بكسل ورمز تتبع إعلانات فيسبوك / Meta
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: fbPixelId.trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: fbPixelId.trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {fbPixelId.trim() ? "✓ مفعل" : "غير مضبوط"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            معرّف بكسل فيسبوك (Facebook Pixel ID):
                            <input
                              type="text"
                              dir="ltr"
                              value={marketing.facebookPixelId}
                              onChange={(e) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      facebookPixelId: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="123456789012345"
                              className="st-field"
                              style={{ marginTop: 4 }}
                            />
                          </label>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            رمز إعلانات فيسبوك (Meta Ads Token):
                            <input
                              type="password"
                              dir="ltr"
                              value={marketing.metaAdsToken}
                              onChange={(e) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      metaAdsToken: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="Meta Ads Access Token"
                              className="st-field"
                              style={{ marginTop: 4 }}
                            />
                          </label>
                        </div>

                        <div
                          className="st-app-card"
                          style={{ borderColor: "#bbf7d0" }}
                        >
                          <div className="st-app-head">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 11,
                              }}
                            >
                              <div
                                className="st-app-icon-box"
                                style={{ background: "#16a34a" }}
                              >
                                <WhatsAppIcon size={23} />
                              </div>
                              <div>
                                <div style={{ fontSize: 15, fontWeight: 800 }}>
                                  واتساب · WhatsApp
                                </div>
                                <div
                                  style={{ fontSize: 11.5, color: "#64748b" }}
                                >
                                  استقبال تفاصيل الطلبات مباشرة
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: marketing.whatsappNumber.trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: marketing.whatsappNumber.trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {marketing.whatsappNumber.trim()
                                ? "✓ جاهز"
                                : "غير مضبوط"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            رقم واتساب لاستقبال الطلبات (مع رمز البلد):
                            <input
                              type="text"
                              dir="ltr"
                              value={marketing.whatsappNumber}
                              onChange={(e) =>
                                persistStore({
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      whatsappNumber: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="213550000000"
                              className="st-field"
                              style={{ marginTop: 4 }}
                            />
                          </label>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          padding: "12px 14px",
                          borderRadius: 14,
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={marketing.orderSoundEnabled !== false}
                            onChange={(e) =>
                              persistStore(
                                {
                                  ...store,
                                  settings: {
                                    ...store.settings,
                                    marketing: {
                                      ...marketing,
                                      orderSoundEnabled: e.target.checked,
                                    },
                                  },
                                },
                                e.target.checked
                                  ? "تم تفعيل صوت تنبيه الطلبات."
                                  : "تم إيقاف صوت تنبيه الطلبات."
                              )
                            }
                          />
                          <span>تشغيل صوت تنبيه عند وصول طلب جديد</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            playOrderAlertSound();
                            notifyFeedback(
                              "success",
                              "تم تشغيل معاينة صوت الطلب."
                            );
                          }}
                          className="st-btn"
                        >
                          🔊 معاينة الصوت
                        </button>
                      </div>
                    </div>
                  )}

                  {adminTab === "policies" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <div
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 16,
                          padding: 14,
                          background: "#f8fafc",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <strong style={{ fontSize: 13.5 }}>
                          شركات التوصيل المسجلة ({couriersList.length})
                        </strong>

                        {couriersList.map((c, idx) => (
                          <div
                            key={c.id}
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              padding: "9px 12px",
                              borderRadius: 12,
                              background: "#ffffff",
                              border: "1px solid #e5e7eb",
                              fontSize: 12.5,
                            }}
                          >
                            <div>
                              <strong>{c.providerName}</strong>
                              {idx === 0 && (
                                <span
                                  style={{
                                    marginInlineStart: 8,
                                    background: activeTheme.accentSoft,
                                    color: activeTheme.accentDark,
                                    padding: "2px 8px",
                                    borderRadius: 999,
                                    fontSize: 11,
                                    fontWeight: 700,
                                  }}
                                >
                                  افتراضية
                                </span>
                              )}
                              <div
                                style={{
                                  color: "#64748b",
                                  fontSize: 11.5,
                                  marginTop: 2,
                                }}
                                dir="ltr"
                              >
                                {c.apiUrl || "بدون رابط API"}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const reordered = [
                                      c,
                                      ...couriersList.filter(
                                        (x) => x.id !== c.id
                                      ),
                                    ];
                                    persistStore(
                                      {
                                        ...store,
                                        courier: reordered[0],
                                        couriers: reordered,
                                      },
                                      `تم جعل "${c.providerName}" الشركة الافتراضية.`
                                    );
                                  }}
                                  className="st-opt"
                                >
                                  تعيين كافتراضية
                                </button>
                              )}
                              {couriersList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const remaining = couriersList.filter(
                                      (x) => x.id !== c.id
                                    );
                                    persistStore(
                                      {
                                        ...store,
                                        courier: remaining[0],
                                        couriers: remaining,
                                      },
                                      `تم حذف شركة "${c.providerName}".`
                                    );
                                  }}
                                  className="st-opt"
                                  style={{ color: "#dc2626" }}
                                >
                                  حذف
                                </button>
                              )}
                            </div>
                          </div>
                        ))}

                        <form
                          onSubmit={addNewCourierCompany}
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(150px, 1fr))",
                            gap: 8,
                            paddingTop: 6,
                          }}
                        >
                          <input
                            type="text"
                            value={newCourierName}
                            onChange={(e) => setNewCourierName(e.target.value)}
                            placeholder="اسم شركة التوصيل *"
                            className="st-field"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            value={newCourierApiUrl}
                            onChange={(e) =>
                              setNewCourierApiUrl(e.target.value)
                            }
                            placeholder="رابط API (اختياري)"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCourierApiId}
                            onChange={(e) => setNewCourierApiId(e.target.value)}
                            placeholder="API ID / Key"
                            className="st-field"
                          />
                          <input
                            type="password"
                            dir="ltr"
                            value={newCourierApiToken}
                            onChange={(e) =>
                              setNewCourierApiToken(e.target.value)
                            }
                            placeholder="API Token"
                            className="st-field"
                          />
                          <button type="submit" className="st-btn primary">
                            + إضافة شركة توصيل
                          </button>
                        </form>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(170px, 1fr))",
                          gap: 8,
                        }}
                      >
                        <label style={{ fontSize: 12, fontWeight: 700 }}>
                          حد الشحن المجاني ({currency}):
                          <input
                            type="number"
                            min={0}
                            value={policies.freeShippingThreshold || 0}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  policies: {
                                    ...policies,
                                    freeShippingThreshold: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  },
                                },
                              })
                            }
                            className="st-field"
                            style={{ marginTop: 3 }}
                          />
                        </label>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>
                          كود الخصم:
                          <input
                            type="text"
                            dir="ltr"
                            value={policies.promoCode || ""}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  policies: {
                                    ...policies,
                                    promoCode: e.target.value.toUpperCase(),
                                  },
                                },
                              })
                            }
                            placeholder="ELITE10"
                            className="st-field"
                            style={{ marginTop: 3 }}
                          />
                        </label>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>
                          نسبة الخصم (%):
                          <input
                            type="number"
                            min={0}
                            max={80}
                            value={policies.promoDiscountPercent || 0}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  policies: {
                                    ...policies,
                                    promoDiscountPercent: Math.min(
                                      80,
                                      Math.max(0, Number(e.target.value) || 0)
                                    ),
                                  },
                                },
                              })
                            }
                            className="st-field"
                            style={{ marginTop: 3 }}
                          />
                        </label>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>
                          رمز مرور الإدارة (PIN):
                          <input
                            type="password"
                            dir="ltr"
                            value={policies.adminPin || ""}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  policies: {
                                    ...policies,
                                    adminPin: e.target.value,
                                  },
                                },
                              })
                            }
                            placeholder="اتركه فارغاً بدون قفل"
                            className="st-field"
                            style={{ marginTop: 3 }}
                          />
                        </label>
                      </div>

                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(policies.pauseOrders)}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                policies: {
                                  ...policies,
                                  pauseOrders: e.target.checked,
                                },
                              },
                            })
                          }
                        />
                        <span>إيقاف استقبال الطلبات الجديدة مؤقتاً</span>
                      </label>

                      <textarea
                        rows={2}
                        value={policies.shippingNote || ""}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              policies: {
                                ...policies,
                                shippingNote: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="ملاحظة الشحن والتوصيل"
                        className="st-field"
                      />
                      <textarea
                        rows={2}
                        value={policies.returnPolicy || ""}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              policies: {
                                ...policies,
                                returnPolicy: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="سياسة الاستبدال والاسترجاع"
                        className="st-field"
                      />
                      <textarea
                        rows={2}
                        value={policies.privacyPolicy || ""}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              policies: {
                                ...policies,
                                privacyPolicy: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="سياسة الخصوصية"
                        className="st-field"
                      />
                    </div>
                  )}

                  {adminTab === "json" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const parsed = JSON.parse(jsonText) as StoreData;
                              persistStore(
                                parsed,
                                "تم تطبيق بيانات JSON بنجاح."
                              );
                            } catch {
                              notifyFeedback(
                                "error",
                                "صيغة JSON غير صحيحة؛ يرجى التحقق من الأقواس والفواصل."
                              );
                            }
                          }}
                          className="st-btn primary"
                        >
                          تطبيق JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            persistStore(
                              INITIAL_STORE,
                              "تمت إعادة التعيين إلى البيانات الافتراضية."
                            );
                            if (typeof window !== "undefined") {
                              localStorage.removeItem(STORAGE_KEY);
                            }
                          }}
                          className="st-btn"
                        >
                          إعادة التعيين
                        </button>
                      </div>
                      <textarea
                        rows={16}
                        dir="ltr"
                        value={jsonText}
                        onChange={(e) => setJsonText(e.target.value)}
                        className="st-field"
                        style={{
                          fontFamily: "monospace",
                          fontSize: 12,
                          background: "#0f172a",
                          color: "#e2e8f0",
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {confirmedOrder && (
        <div className="st-overlay" onClick={() => setConfirmedOrder(null)}>
          <div
            className="st-confirm-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: "50%",
                background: "#dcfce7",
                color: "#15803d",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 14px",
                fontSize: 30,
                fontWeight: 800,
              }}
            >
              ✓
            </div>
            <h3 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 800 }}>
              {t.orderSuccessTitle}
            </h3>
            <p
              style={{
                margin: "0 0 18px",
                fontSize: 13.5,
                color: "#475569",
                lineHeight: 1.7,
              }}
            >
              {t.orderSuccessSub}
            </p>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 16,
                padding: 16,
                textAlign: isRtl ? "right" : "left",
                fontSize: 13.5,
                display: "flex",
                flexDirection: "column",
                gap: 7,
                marginBottom: 20,
              }}
            >
              <div>
                <strong>رقم الطلب:</strong>{" "}
                <span dir="ltr">{confirmedOrder.id}</span>
              </div>
              <div>
                <strong>{t.fullName}:</strong> {confirmedOrder.customer.name}
              </div>
              <div>
                <strong>{t.phone}:</strong> {confirmedOrder.customer.phone}
              </div>
              <div>
                <strong>🕒 {t.contactTimeLabel}:</strong>{" "}
                {contactTimeLabelText(confirmedOrder.customer.contactTime)}
              </div>
              <div>
                <strong>{t.wilayaLabel}:</strong>{" "}
                {confirmedOrder.customer.wilaya}
                {confirmedOrder.customer.commune
                  ? ` · ${confirmedOrder.customer.commune}`
                  : ""}
              </div>
              <div>
                <strong>{t.shipping}:</strong>{" "}
                {confirmedOrder.customer.deliveryType === "home"
                  ? t.homeDelivery
                  : t.stopDesk}
              </div>
              <div>
                <strong>المنتجات:</strong>{" "}
                {confirmedOrder.items
                  .map(
                    (i) =>
                      `${i.name} (${[i.color, i.size].filter(Boolean).join("/")}) ×${i.qty}`
                  )
                  .join(", ")}
              </div>
              {(confirmedOrder.discount || 0) > 0 && (
                <div style={{ color: "#059669", fontWeight: 700 }}>
                  <strong>{t.discountLabel}:</strong> -
                  {Number(confirmedOrder.discount).toLocaleString()} {currency}
                </div>
              )}
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 8,
                  marginTop: 4,
                  fontSize: 16,
                  fontWeight: 800,
                  color: "#059669",
                }}
              >
                {t.total}: {confirmedOrder.total.toLocaleString()} {currency}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="st-btn primary"
              style={{ width: "100%" }}
            >
              {t.backToStore}
            </button>
          </div>
        </div>
      )}

      {privacyOpen && (
        <div className="st-overlay" onClick={() => setPrivacyOpen(false)}>
          <div
            className="st-confirm-card"
            style={{ textAlign: isRtl ? "right" : "left", maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 800 }}>
              {t.privacyTitle}
            </h3>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontSize: 13.5,
                color: "#334155",
                lineHeight: 1.75,
                marginBottom: 20,
              }}
            >
              <div>
                <strong>• الخصوصية:</strong>{" "}
                {policies.privacyPolicy ||
                  "نحترم خصوصية بياناتك ونستخدم معلومات الطلب للتواصل والتوصيل فقط."}
              </div>
              <div>
                <strong>• الاستبدال:</strong>{" "}
                {policies.returnPolicy ||
                  "إمكانية استبدال المقاس خلال 48 ساعة من الاستلام حسب الشروط."}
              </div>
              <div>
                <strong>• الشحن:</strong>{" "}
                {policies.shippingNote ||
                  "توصيل منظم إلى المنزل أو مكتب Stop Desk مع الدفع عند الاستلام."}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPrivacyOpen(false)}
              className="st-btn primary"
              style={{ width: "100%" }}
            >
              {t.backToStore}
            </button>
          </div>
        </div>
      )}

      <footer className="st-footer">
        <div
          className="st-wrap"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#ffffff" }}>
              {store.settings?.storeName}
            </div>
            <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
              {store.settings?.storeTagline}
            </div>
            <div style={{ fontSize: 12.5, color: "#94a3b8", marginTop: 6 }}>
              📞 {store.settings?.supportPhone} ·{" "}
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#e2e8f0",
                  textDecoration: "underline",
                  cursor: "pointer",
                  fontWeight: 700,
                  padding: 0,
                  fontSize: 12.5,
                }}
              >
                {t.privacyLink}
              </button>
            </div>
          </div>

          <div className="st-socials">
            {socials.facebook && (
              <a
                href={socials.facebook}
                target="_blank"
                rel="noreferrer"
                className="st-soc-link"
              >
                <FacebookIcon size={17} />
                <span>Facebook</span>
              </a>
            )}
            {socials.instagram && (
              <a
                href={socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="st-soc-link"
              >
                <span>Instagram</span>
              </a>
            )}
            {socials.tiktok && (
              <a
                href={socials.tiktok}
                target="_blank"
                rel="noreferrer"
                className="st-soc-link"
              >
                <TikTokIcon size={17} />
                <span>TikTok</span>
              </a>
            )}
            {socials.youtube && (
              <a
                href={socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="st-soc-link"
              >
                <span>YouTube</span>
              </a>
            )}
            {socials.whatsapp && (
              <a
                href={socials.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="st-soc-link"
              >
                <WhatsAppIcon size={17} />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
