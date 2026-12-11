"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ALGERIA_69_WILAYAS,
  CartItem,
  CourierCompany,
  DEFAULT_COURIERS,
  FALLBACK_PRODUCT_IMAGE,
  fileToCompressedImage,
  getSafeProductImages,
  I18N,
  INITIAL_STORE,
  LangCode,
  MarketingSettings,
  Order,
  OrderFilterKey,
  Product,
  sanitizeImageSrc,
  sanitizeProductImages,
  SocialLinks,
  StatsRange,
  STORAGE_KEY,
  StoreData,
  StorePolicies,
  THEMES,
  ThemeKey,
  WilayaEntry,
} from "./store-data";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: (...args: unknown[]) => void;
  }
}

interface FeedbackCard {
  id: number;
  type: "success" | "error";
  title: string;
  message: string;
}

const CALL_TIME_OPTIONS = [
  "في أي وقت مناسب",
  "صباحاً (08:00 - 12:00)",
  "ظهراً / بعد الظهر (12:00 - 17:00)",
  "مساءً (17:00 - 21:00)",
] as const;

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.82 14.02c-.24.68-1.4 1.3-1.92 1.38-.49.08-1.12.11-1.8-.11-.42-.13-.95-.31-1.64-.6-2.88-1.24-4.76-4.14-4.91-4.33-.15-.19-1.17-1.56-1.17-2.98 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.08.15.13.32.03.52-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.71-.17 1.39z" />
    </svg>
  );
}

function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.29-.04-1.3-.13-2.48-.13-2.45 0-4.13 1.5-4.13 4.24v2.35H7.4v3.2h2.76V22h3.34z" />
    </svg>
  );
}

function TikTokIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.22 8.22 0 0 0 4.76 1.52V6.81a4.85 4.85 0 0 1-1.04-.12z" />
    </svg>
  );
}

function normalizeStore(raw: unknown): StoreData {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawSettings =
    obj.settings && typeof obj.settings === "object"
      ? (obj.settings as Record<string, unknown>)
      : {};

  const rawSocials =
    rawSettings.socialLinks && typeof rawSettings.socialLinks === "object"
      ? (rawSettings.socialLinks as Record<string, unknown>)
      : {};

  const rawMarketing =
    rawSettings.marketing && typeof rawSettings.marketing === "object"
      ? (rawSettings.marketing as Record<string, unknown>)
      : {};

  const rawPolicies =
    rawSettings.policies && typeof rawSettings.policies === "object"
      ? (rawSettings.policies as Record<string, unknown>)
      : {};

  const rawProducts: Product[] = Array.isArray(obj.products)
    ? (obj.products as Product[]).map((p, idx) => ({
        ...p,
        id: p.id || `prod-${idx + 1}`,
        name: p.name || `منتج ${idx + 1}`,
        category: p.category || "عام",
        price: Number(p.price) || 0,
        oldPrice: p.oldPrice ? Number(p.oldPrice) : undefined,
        images: sanitizeProductImages(p.images),
        colors: Array.isArray(p.colors) ? p.colors : [],
        sizes: Array.isArray(p.sizes) ? p.sizes : [],
        stock: typeof p.stock === "number" ? p.stock : 10,
      }))
    : INITIAL_STORE.products;

  const rawOrders: Order[] = Array.isArray(obj.orders)
    ? (obj.orders as Order[])
    : [];

  const rawCouriers: CourierCompany[] = Array.isArray(obj.couriers)
    ? (obj.couriers as CourierCompany[]).filter(
        (c) => c && typeof c.providerName === "string"
      )
    : [];

  const primaryCourier: CourierCompany =
    obj.courier && typeof obj.courier === "object"
      ? {
          ...DEFAULT_COURIERS[0],
          ...(obj.courier as CourierCompany),
        }
      : rawCouriers[0] || DEFAULT_COURIERS[0];

  const couriersList: CourierCompany[] =
    rawCouriers.length > 0
      ? rawCouriers
      : [primaryCourier, ...DEFAULT_COURIERS.slice(1)];

  const themeCandidate = rawSettings.theme as ThemeKey | undefined;
  const theme: ThemeKey =
    themeCandidate && THEMES[themeCandidate] ? themeCandidate : "royal";

  const langCandidate = rawSettings.storeLanguage as LangCode | undefined;
  const storeLanguage: LangCode =
    langCandidate && I18N[langCandidate] ? langCandidate : "ar";

  return {
    exportedAt:
      typeof obj.exportedAt === "string"
        ? obj.exportedAt
        : new Date().toISOString(),
    products: rawProducts,
    orders: rawOrders,
    courier: couriersList[0] || primaryCourier,
    couriers: couriersList,
    wilayaPrices:
      obj.wilayaPrices && typeof obj.wilayaPrices === "object"
        ? (obj.wilayaPrices as Record<string, { home?: number; desk?: number }>)
        : {},
    customDestinations: Array.isArray(obj.customDestinations)
      ? (obj.customDestinations as WilayaEntry[])
      : [],
    settings: {
      storeName:
        typeof rawSettings.storeName === "string" && rawSettings.storeName.trim()
          ? rawSettings.storeName
          : INITIAL_STORE.settings.storeName,
      storeTagline:
        typeof rawSettings.storeTagline === "string"
          ? rawSettings.storeTagline
          : INITIAL_STORE.settings.storeTagline,
      announcementText:
        typeof rawSettings.announcementText === "string"
          ? rawSettings.announcementText
          : INITIAL_STORE.settings.announcementText,
      supportPhone:
        typeof rawSettings.supportPhone === "string"
          ? rawSettings.supportPhone
          : INITIAL_STORE.settings.supportPhone,
      currency:
        typeof rawSettings.currency === "string" && rawSettings.currency.trim()
          ? rawSettings.currency
          : INITIAL_STORE.settings.currency,
      storeLanguage,
      theme,
      logoUrl:
        typeof rawSettings.logoUrl === "string" ? rawSettings.logoUrl : "",
      heroBackgroundUrl:
        typeof rawSettings.heroBackgroundUrl === "string"
          ? rawSettings.heroBackgroundUrl
          : "",
      socialLinks: {
        facebook:
          typeof rawSocials.facebook === "string" ? rawSocials.facebook : "",
        instagram:
          typeof rawSocials.instagram === "string" ? rawSocials.instagram : "",
        tiktok: typeof rawSocials.tiktok === "string" ? rawSocials.tiktok : "",
        youtube:
          typeof rawSocials.youtube === "string" ? rawSocials.youtube : "",
        whatsapp:
          typeof rawSocials.whatsapp === "string" ? rawSocials.whatsapp : "",
      },
      marketing: {
        facebookPixelId:
          typeof rawMarketing.facebookPixelId === "string"
            ? rawMarketing.facebookPixelId
            : "",
        tiktokPixelId:
          typeof rawMarketing.tiktokPixelId === "string"
            ? rawMarketing.tiktokPixelId
            : "",
        metaAdsToken:
          typeof rawMarketing.metaAdsToken === "string"
            ? rawMarketing.metaAdsToken
            : "",
        tiktokAdsToken:
          typeof rawMarketing.tiktokAdsToken === "string"
            ? rawMarketing.tiktokAdsToken
            : "",
        whatsappNumber:
          typeof rawMarketing.whatsappNumber === "string"
            ? rawMarketing.whatsappNumber
            : "",
        orderSoundEnabled:
          typeof rawMarketing.orderSoundEnabled === "boolean"
            ? rawMarketing.orderSoundEnabled
            : true,
      },
      policies: {
        returnPolicy:
          typeof rawPolicies.returnPolicy === "string"
            ? rawPolicies.returnPolicy
            : INITIAL_STORE.settings.policies?.returnPolicy || "",
        shippingNote:
          typeof rawPolicies.shippingNote === "string"
            ? rawPolicies.shippingNote
            : INITIAL_STORE.settings.policies?.shippingNote || "",
        privacyPolicy:
          typeof rawPolicies.privacyPolicy === "string"
            ? rawPolicies.privacyPolicy
            : INITIAL_STORE.settings.policies?.privacyPolicy || "",
        codEnabled:
          typeof rawPolicies.codEnabled === "boolean"
            ? rawPolicies.codEnabled
            : true,
        freeShippingThreshold:
          typeof rawPolicies.freeShippingThreshold === "number"
            ? rawPolicies.freeShippingThreshold
            : 0,
        pauseOrders:
          typeof rawPolicies.pauseOrders === "boolean"
            ? rawPolicies.pauseOrders
            : false,
        promoCode:
          typeof rawPolicies.promoCode === "string" ? rawPolicies.promoCode : "",
        promoDiscountPercent:
          typeof rawPolicies.promoDiscountPercent === "number"
            ? rawPolicies.promoDiscountPercent
            : 0,
        adminPin:
          typeof rawPolicies.adminPin === "string" ? rawPolicies.adminPin : "",
      },
    },
  };
}

export default function StorePage() {
  const [store, setStore] = useState<StoreData>(INITIAL_STORE);
  const [search, setSearch] = useState<string>("");
  const [category, setCategory] = useState<string>("ALL");
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [prodImgIdx, setProdImgIdx] = useState<number>(0);
  const [prodColor, setProdColor] = useState<string>("");
  const [prodSize, setProdSize] = useState<string>("");
  const [prodQty, setProdQty] = useState<number>(1);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [checkoutFromCart, setCheckoutFromCart] = useState<boolean>(false);

  const [buyerName, setBuyerName] = useState<string>("");
  const [buyerPhone, setBuyerPhone] = useState<string>("");
  const [contactTime, setContactTime] = useState<string>(CALL_TIME_OPTIONS[0]);
  const [buyerWilaya, setBuyerWilaya] = useState<string>("16");
  const [buyerCommune, setBuyerCommune] = useState<string>("الجزائر الوسطى");
  const [deliveryType, setDeliveryType] = useState<"home" | "stopdesk">("home");

  const [promoInput, setPromoInput] = useState<string>("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>("");
  const [promoMessage, setPromoMessage] = useState<string>("");

  const [orderError, setOrderError] = useState<string>("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [phoneCopied, setPhoneCopied] = useState<boolean>(false);
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(false);

  const [isAdminUrl, setIsAdminUrl] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>("");
  const [adminTab, setAdminTab] = useState<
    "orders" | "products" | "wilayas" | "store" | "apps" | "policies" | "json"
  >("orders");
  const [adminNotice, setAdminNotice] = useState<string>("");
  const [jsonText, setJsonText] = useState<string>("");
  const [feedbackCard, setFeedbackCard] = useState<FeedbackCard | null>(null);

  const [statsRange, setStatsRange] = useState<StatsRange>("all");
  const [orderFilter, setOrderFilter] = useState<OrderFilterKey>("all");
  const [selectedCourierByOrder, setSelectedCourierByOrder] = useState<
    Record<string, string>
  >({});
  const [dispatchingOrderId, setDispatchingOrderId] = useState<string | null>(
    null
  );

  // إضافة طلب هاتفي من الإدارة
  const [phoneOrdName, setPhoneOrdName] = useState<string>("");
  const [phoneOrdPhone, setPhoneOrdPhone] = useState<string>("");
  const [phoneOrdWilaya, setPhoneOrdWilaya] = useState<string>("16");
  const [phoneOrdCommune, setPhoneOrdCommune] =
    useState<string>("الجزائر الوسطى");
  const [phoneOrdProductId, setPhoneOrdProductId] = useState<string>("");
  const [phoneOrdColor, setPhoneOrdColor] = useState<string>("");
  const [phoneOrdSize, setPhoneOrdSize] = useState<string>("");
  const [phoneOrdQty, setPhoneOrdQty] = useState<number>(1);
  const [phoneOrdDelivery, setPhoneOrdDelivery] = useState<"home" | "stopdesk">(
    "home"
  );
  const [phoneOrdCustomPrice, setPhoneOrdCustomPrice] = useState<string>("");

  // تعديل طلب موجود
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editOrdName, setEditOrdName] = useState<string>("");
  const [editOrdPhone, setEditOrdPhone] = useState<string>("");
  const [editOrdWilayaCode, setEditOrdWilayaCode] = useState<string>("16");
  const [editOrdCommune, setEditOrdCommune] = useState<string>("");
  const [editOrdDelivery, setEditOrdDelivery] = useState<"home" | "stopdesk">(
    "home"
  );
  const [editOrdItems, setEditOrdItems] = useState<CartItem[]>([]);
  const [editOrdShipping, setEditOrdShipping] = useState<number>(0);
  const [editOrdCustomTotal, setEditOrdCustomTotal] = useState<string>("");

  // إضافة منتج جديد
  const [newName, setNewName] = useState<string>("");
  const [newCategory, setNewCategory] = useState<string>("أحذية");
  const [newPrice, setNewPrice] = useState<string>("");
  const [newOldPrice, setNewOldPrice] = useState<string>("");
  const [newStock, setNewStock] = useState<string>("20");
  const [newBadge, setNewBadge] = useState<string>("جديد");
  const [newImagesList, setNewImagesList] = useState<string[]>([]);
  const [newImageUrlDraft, setNewImageUrlDraft] = useState<string>("");
  const [colorDraft, setColorDraft] = useState<string>("");
  const [colorsList, setColorsList] = useState<string[]>(["أسود", "أبيض"]);
  const [sizeDraft, setSizeDraft] = useState<string>("");
  const [sizesList, setSizesList] = useState<string[]>([
    "40",
    "41",
    "42",
    "43",
  ]);
  const [newDesc, setNewDesc] = useState<string>("");

  // تعديل منتج موجود
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingProductDraft, setEditingProductDraft] = useState<Product | null>(
    null
  );
  const [editImageUrlDraft, setEditImageUrlDraft] = useState<string>("");
  const [editColorDraft, setEditColorDraft] = useState<string>("");
  const [editSizeDraft, setEditSizeDraft] = useState<string>("");

  // الولايات والبلدان وشركات التوصيل
  const [wilayaSearch, setWilayaSearch] = useState<string>("");
  const [newCountryAr, setNewCountryAr] = useState<string>("");
  const [newCountryFr, setNewCountryFr] = useState<string>("");
  const [newCountryCode, setNewCountryCode] = useState<string>("");
  const [newCountryHomePrice, setNewCountryHomePrice] = useState<string>("900");
  const [newCountryDeskPrice, setNewCountryDeskPrice] = useState<string>("600");
  const [newCountryCitiesText, setNewCountryCitiesText] = useState<string>("");

  const [newCourierName, setNewCourierName] = useState<string>("");
  const [newCourierApiUrl, setNewCourierApiUrl] = useState<string>("");
  const [newCourierApiId, setNewCourierApiId] = useState<string>("");
  const [newCourierApiToken, setNewCourierApiToken] = useState<string>("");

  const newImagesInputRef = useRef<HTMLInputElement | null>(null);
  const editImagesInputRef = useRef<HTMLInputElement | null>(null);
  const editBoxRef = useRef<HTMLFormElement | null>(null);
  const orderFormRef = useRef<HTMLFormElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const notifyFeedback = (type: "success" | "error", message: string) => {
    setFeedbackCard({
      id: Date.now(),
      type,
      title: type === "success" ? "✓ تم بنجاح" : "⚠ تنبيه",
      message,
    });
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackCard(null);
    }, 3400);
  };

  const persistStore = (nextStore: StoreData, notice?: string) => {
    const normalized: StoreData = {
      ...nextStore,
      exportedAt: new Date().toISOString(),
    };
    setStore(normalized);
    setJsonText(JSON.stringify(normalized, null, 2));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      notifyFeedback(
        "error",
        "تعذر حفظ بعض البيانات في المتصفح بسبب امتلاء مساحة التخزين؛ قلل عدد الصور أو حجمها."
      );
    }
    if (notice) {
      setAdminNotice(notice);
      notifyFeedback("success", notice);
    }
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const adminFlag =
        params.get("admin") === "elite2026" ||
        params.get("admin") === "1" ||
        params.get("panel") === "admin";
      setIsAdminUrl(adminFlag);

      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const parsed = normalizeStore(JSON.parse(savedRaw));
        setStore(parsed);
        setJsonText(JSON.stringify(parsed, null, 2));
        if (parsed.products[0]) {
          setPhoneOrdProductId(parsed.products[0].id);
        }
      } else {
        setJsonText(JSON.stringify(INITIAL_STORE, null, 2));
        if (INITIAL_STORE.products[0]) {
          setPhoneOrdProductId(INITIAL_STORE.products[0].id);
        }
      }
    } catch {
      setJsonText(JSON.stringify(INITIAL_STORE, null, 2));
    }
  }, []);

  const lang: LangCode = store.settings?.storeLanguage || "ar";
  const isRtl = lang === "ar";
  const t = I18N[lang] || I18N.ar;

  // نص واحد واضح ومباشر لزر الشراء والطلب دون تكرار
  const buyLabel =
    lang === "fr" ? "Acheter" : lang === "en" ? "Buy" : "الشراء الآن";
  const orderNowLabel =
    lang === "fr" ? "Commander" : lang === "en" ? "Order" : "اطلب الآن";
  const contactTimeLabel =
    lang === "fr"
      ? "Moment d'appel idéal"
      : lang === "en"
        ? "Best time to call"
        : "الوقت المناسب للاتصال بالزبون";

  const currency = store.settings?.currency || "د.ج";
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

  // تهيئة بكسل فيسبوك وإرسال PageView عند توفر Pixel ID
  useEffect(() => {
    const pixelId = (marketing.facebookPixelId || "").trim();
    if (!pixelId || typeof window === "undefined") return;

    if (!window.fbq) {
      const n = function (...args: unknown[]) {
        if (n.callMethod) {
          n.callMethod(...args);
        } else {
          n.queue.push(args);
        }
      } as unknown as ((...args: unknown[]) => void) & {
        callMethod?: (...args: unknown[]) => void;
        queue: unknown[][];
        loaded: boolean;
        version: string;
        push: (...args: unknown[]) => void;
      };
      n.queue = [];
      n.loaded = true;
      n.version = "2.0";
      n.push = function (...args: unknown[]) {
        n.queue.push(args);
      };
      window.fbq = n;
      window._fbq = n;

      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
    }

    try {
      window.fbq("init", pixelId);
      window.fbq("track", "PageView");
    } catch {
      // تجاهل أخطاء البكسل في المتصفح
    }
  }, [marketing.facebookPixelId]);

  const trackMetaPurchase = (ord: Order) => {
    const pixelId = (marketing.facebookPixelId || "").trim();
    const accessToken = (marketing.metaAdsToken || "").trim();
    const eventId = `pur-${ord.id}`;
    const eventSourceUrl =
      typeof window !== "undefined" ? window.location.href : undefined;

    if (typeof window !== "undefined" && window.fbq && pixelId) {
      try {
        window.fbq(
          "track",
          "Purchase",
          {
            value: Number(ord.total) || 0,
            currency: currency === "د.ج" ? "DZD" : currency,
            content_name: ord.items.map((i) => i.name).join(", "),
            num_items: ord.items.reduce((s, i) => s + (Number(i.qty) || 1), 0),
          },
          { eventID: eventId }
        );
      } catch {
        // تجاهل
      }
    }

    if (pixelId && accessToken) {
      fetch("/api/meta-capi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pixelId,
          accessToken,
          eventName: "Purchase",
          eventId,
          eventSourceUrl,
          value: Number(ord.total) || 0,
          currency: currency === "د.ج" ? "DZD" : currency,
          phone: ord.customer.phone,
          contentName: ord.items.map((i) => i.name).join(", "),
        }),
      }).catch(() => {
        // تجاهل فشل الشبكة الخلفية حتى لا يعطل إتمام الطلب
      });
    }
  };

  const couriersList: CourierCompany[] = useMemo(() => {
    if (Array.isArray(store.couriers) && store.couriers.length > 0) {
      return store.couriers;
    }
    return store.courier ? [store.courier] : DEFAULT_COURIERS;
  }, [store.couriers, store.courier]);

  const allDestinations: WilayaEntry[] = useMemo(() => {
    const extras = Array.isArray(store.customDestinations)
      ? store.customDestinations
      : [];
    return [...ALGERIA_69_WILAYAS, ...extras];
  }, [store.customDestinations]);

  const destinationsMap = useMemo(() => {
    const map: Record<string, WilayaEntry> = {};
    for (const w of allDestinations) {
      map[w.code] = w;
    }
    return map;
  }, [allDestinations]);

  const filteredWilayasForPrices = useMemo(() => {
    const q = wilayaSearch.trim().toLowerCase();
    if (!q) return allDestinations;
    return allDestinations.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.ar.toLowerCase().includes(q) ||
        w.fr.toLowerCase().includes(q) ||
        (w.communes || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [allDestinations, wilayaSearch]);

  const formatWilayaOption = (w: WilayaEntry) =>
    w.isCustomCountry
      ? `🌍 ${w.ar} (${w.fr})`
      : `${w.code} - ${w.ar} (${w.fr})`;

  const getWilayaShippingPrice = (
    code: string,
    type: "home" | "stopdesk"
  ): number => {
    const w = destinationsMap[code];
    const override = store.wilayaPrices?.[code];
    if (type === "home") {
      if (typeof override?.home === "number") return override.home;
      return w?.home ?? 700;
    }
    if (typeof override?.desk === "number") return override.desk;
    return w?.desk ?? 450;
  };

  const getEffectiveShipping = (
    code: string,
    type: "home" | "stopdesk",
    subtotalValue: number
  ): number => {
    const threshold = Number(policies.freeShippingThreshold || 0);
    if (threshold > 0 && subtotalValue >= threshold) {
      return 0;
    }
    return getWilayaShippingPrice(code, type);
  };

  const activeProduct = useMemo(
    () => (store.products || []).find((p) => p.id === activeProductId) || null,
    [store.products, activeProductId]
  );

  const safeActiveImages = useMemo(
    () => (activeProduct ? getSafeProductImages(activeProduct.images) : []),
    [activeProduct]
  );

  const goToNextProductImage = () => {
    if (safeActiveImages.length <= 1) return;
    setProdImgIdx((prev) => (prev + 1) % safeActiveImages.length);
  };

  const goToPrevProductImage = () => {
    if (safeActiveImages.length <= 1) return;
    setProdImgIdx((prev) =>
      prev === 0 ? safeActiveImages.length - 1 : prev - 1
    );
  };

  const openFullProductPage = (p: Product) => {
    setActiveProductId(p.id);
    setProdImgIdx(0);
    setProdColor(p.colors?.[0] || "");
    setProdSize(p.sizes?.[0] || "");
    setProdQty(1);
    setOrderError("");
    setCheckoutFromCart(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cartCount = useMemo(
    () => (cart || []).reduce((sum, item) => sum + (Number(item.qty) || 1), 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      (cart || []).reduce(
        (sum, item) =>
          sum + (Number(item.price) || 0) * (Number(item.qty) || 1),
        0
      ),
    [cart]
  );

  const orderSubtotal = useMemo(() => {
    if (checkoutFromCart) return cartSubtotal;
    if (!activeProduct) return 0;
    return (Number(activeProduct.price) || 0) * Math.max(1, prodQty);
  }, [checkoutFromCart, cartSubtotal, activeProduct, prodQty]);

  const configuredPromo = (policies.promoCode || "").trim().toUpperCase();
  const promoPercent = Math.min(
    90,
    Math.max(0, Number(policies.promoDiscountPercent || 0))
  );

  const orderDiscount = useMemo(() => {
    if (!appliedPromoCode || !configuredPromo || promoPercent <= 0) return 0;
    if (appliedPromoCode !== configuredPromo) return 0;
    return Math.round((orderSubtotal * promoPercent) / 100);
  }, [appliedPromoCode, configuredPromo, promoPercent, orderSubtotal]);

  const orderShipping = useMemo(
    () => getEffectiveShipping(buyerWilaya, deliveryType, orderSubtotal),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      buyerWilaya,
      deliveryType,
      orderSubtotal,
      store.wilayaPrices,
      policies.freeShippingThreshold,
    ]
  );

  const orderTotal = useMemo(
    () => Math.max(0, orderSubtotal - orderDiscount + orderShipping),
    [orderSubtotal, orderDiscount, orderShipping]
  );

  const applyPromoCode = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromoCode("");
      setPromoMessage("أدخل كود الخصم.");
      return;
    }
    if (configuredPromo && code === configuredPromo && promoPercent > 0) {
      setAppliedPromoCode(code);
      setPromoMessage(`✓ خصم ${promoPercent}%`);
    } else {
      setAppliedPromoCode("");
      setPromoMessage("كود غير صالح.");
    }
  };

  const addProductToCart = (
    prod: Product,
    colorVal: string,
    sizeVal: string,
    qtyVal: number
  ) => {
    const chosenColor = colorVal || prod.colors?.[0] || "";
    const chosenSize = sizeVal || prod.sizes?.[0] || "";
    const safeQty = Math.max(1, Number(qtyVal) || 1);
    const thumb = getSafeProductImages(prod.images)[0];

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.id === prod.id &&
          item.color === chosenColor &&
          item.size === chosenSize
      );
      if (idx > -1) {
        return prev.map((item, i) =>
          i === idx ? { ...item, qty: item.qty + safeQty } : item
        );
      }
      return [
        ...prev,
        {
          id: prod.id,
          name: prod.name,
          price: Number(prod.price) || 0,
          color: chosenColor,
          size: chosenSize,
          qty: safeQty,
          image: thumb,
        },
      ];
    });
    notifyFeedback("success", `تمت إضافة "${prod.name}" إلى السلة.`);
  };

  const playOrderAlertSound = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(740, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // تجاهل إذا منع المتصفح الصوت التلقائي
    }
  };

  const submitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError("");

    if (policies.pauseOrders) {
      setOrderError(t.ordersPaused);
      return;
    }

    if (!buyerName.trim() || !buyerPhone.trim()) {
      setOrderError("يرجى إدخال الاسم ورقم الهاتف.");
      return;
    }

    const itemsToOrder: CartItem[] = checkoutFromCart
      ? cart
      : activeProduct
        ? [
            {
              id: activeProduct.id,
              name: activeProduct.name,
              price: Number(activeProduct.price) || 0,
              color: prodColor || activeProduct.colors?.[0] || "",
              size: prodSize || activeProduct.sizes?.[0] || "",
              qty: Math.max(1, prodQty),
              image: getSafeProductImages(activeProduct.images)[0],
            },
          ]
        : [];

    if (!itemsToOrder.length) {
      setOrderError("لا توجد منتجات في الطلب.");
      return;
    }

    const subtotalVal = itemsToOrder.reduce(
      (sum, item) =>
        sum + (Number(item.price) || 0) * (Number(item.qty) || 1),
      0
    );

    const isPromoValid =
      Boolean(appliedPromoCode) &&
      Boolean(configuredPromo) &&
      appliedPromoCode === configuredPromo &&
      promoPercent > 0;

    const discountVal = isPromoValid
      ? Math.round((subtotalVal * promoPercent) / 100)
      : 0;

    const shippingVal = getEffectiveShipping(
      buyerWilaya,
      deliveryType,
      subtotalVal
    );
    const totalVal = Math.max(0, subtotalVal - discountVal + shippingVal);

    const dest = destinationsMap[buyerWilaya];
    const wilayaLabel = dest ? formatWilayaOption(dest) : buyerWilaya;

    const created: Order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      status: "pending",
      source: "web",
      adminNote: `${contactTimeLabel}: ${contactTime}`,
      customer: {
        name: buyerName.trim(),
        phone: buyerPhone.trim(),
        wilaya: wilayaLabel,
        wilayaCode: buyerWilaya,
        commune: buyerCommune || dest?.communes?.[0] || "",
        deliveryType,
      },
      items: itemsToOrder,
      subtotal: subtotalVal,
      discount: discountVal,
      promoCode: isPromoValid ? appliedPromoCode : undefined,
      shipping: shippingVal,
      total: totalVal,
    };

    const nextProducts = (store.products || []).map((p) => {
      const orderedQty = itemsToOrder
        .filter((it) => it.id === p.id)
        .reduce((s, it) => s + (Number(it.qty) || 1), 0);
      if (orderedQty > 0 && typeof p.stock === "number") {
        return { ...p, stock: Math.max(0, p.stock - orderedQty) };
      }
      return p;
    });

    persistStore(
      {
        ...store,
        products: nextProducts,
        orders: [created, ...(store.orders || [])],
      },
      `تم تسجيل الطلب ${created.id}.`
    );

    trackMetaPurchase(created);

    if (marketing.orderSoundEnabled !== false) {
      playOrderAlertSound();
    }

    setConfirmedOrder(created);
    setBuyerName("");
    setBuyerPhone("");
    setContactTime(CALL_TIME_OPTIONS[0]);
    setPromoInput("");
    setAppliedPromoCode("");
    setPromoMessage("");
    setOrderError("");

    if (checkoutFromCart) {
      setCart([]);
      setCartOpen(false);
      setCheckoutFromCart(false);
    }
  };

  const openWhatsappWithOrderSummary = () => {
    const rawPhone =
      marketing.whatsappNumber ||
      socials.whatsapp ||
      store.settings?.supportPhone ||
      "";
    const digits = rawPhone.replace(/\D+/g, "");
    const lines = [
      `${store.settings?.storeName || "المتجر"} — ${orderNowLabel}:`,
      activeProduct
        ? `• ${activeProduct.name} (${[prodColor, prodSize].filter(Boolean).join(" / ") || "قياسي"}) ×${prodQty}`
        : "• منتجات السلة",
      buyerName.trim() ? `• ${buyerName.trim()}` : "",
      buyerPhone.trim() ? `• ${buyerPhone.trim()}` : "",
      `• ${contactTimeLabel}: ${contactTime}`,
      `• ${destinationsMap[buyerWilaya] ? formatWilayaOption(destinationsMap[buyerWilaya]) : buyerWilaya}${buyerCommune ? ` - ${buyerCommune}` : ""}`,
      `• ${deliveryType === "home" ? t.homeDelivery : t.stopDesk}`,
      `• ${orderTotal.toLocaleString()} ${currency}`,
    ].filter(Boolean);

    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`
      : `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const renderContactTimeField = () => (
    <label style={{ fontSize: 12.5, fontWeight: 700 }}>
      {contactTimeLabel}:
      <select
        value={contactTime}
        onChange={(e) => setContactTime(e.target.value)}
        className="st-field"
        style={{ marginTop: 4 }}
      >
        {CALL_TIME_OPTIONS.map((slot) => (
          <option key={slot} value={slot}>
            {slot}
          </option>
        ))}
      </select>
    </label>
  );

  const renderFreeShippingBanner = (subtotalAmount: number) => {
    const threshold = Number(policies.freeShippingThreshold || 0);
    if (!threshold || threshold <= 0) return null;
    if (subtotalAmount >= threshold) {
      return (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "8px 12px",
            borderRadius: 12,
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          {t.freeShippingUnlocked}
        </div>
      );
    }
    const diff = threshold - subtotalAmount;
    const msg = t.freeShippingRemaining
      .replace("{amount}", diff.toLocaleString())
      .replace("{currency}", currency);
    return (
      <div
        style={{
          background: activeTheme.accentSoft,
          border: `1px solid ${activeTheme.accent}33`,
          color: activeTheme.accentDark,
          padding: "8px 12px",
          borderRadius: 12,
          fontSize: 12.5,
          fontWeight: 700,
        }}
      >
        {msg}
      </div>
    );
  };

  const renderWilayaAndCommuneSelector = () => {
    const currentDest = destinationsMap[buyerWilaya];
    const communes = currentDest?.communes || [];
    const homeFee = getWilayaShippingPrice(buyerWilaya, "home");
    const deskFee = getWilayaShippingPrice(buyerWilaya, "stopdesk");

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label style={{ fontSize: 12.5, fontWeight: 700 }}>
          {t.wilayaLabel}:
          <select
            value={buyerWilaya}
            onChange={(e) => {
              const code = e.target.value;
              setBuyerWilaya(code);
              const nextComs = destinationsMap[code]?.communes || [];
              setBuyerCommune(nextComs[0] || "");
            }}
            className="st-field st-wilaya-select"
            style={{ marginTop: 4 }}
          >
            {allDestinations.map((w) => (
              <option key={w.code} value={w.code}>
                {formatWilayaOption(w)}
              </option>
            ))}
          </select>
        </label>

        {communes.length > 0 ? (
          <label style={{ fontSize: 12.5, fontWeight: 700 }}>
            {t.communeLabel}:
            <select
              value={buyerCommune}
              onChange={(e) => setBuyerCommune(e.target.value)}
              className="st-field"
              style={{ marginTop: 4 }}
            >
              {communes.map((com) => (
                <option key={com} value={com}>
                  {com}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <input
            type="text"
            value={buyerCommune}
            onChange={(e) => setBuyerCommune(e.target.value)}
            placeholder={t.communeLabel}
            className="st-field"
          />
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button
            type="button"
            onClick={() => setDeliveryType("home")}
            className={`st-opt ${deliveryType === "home" ? "selected" : ""}`}
            style={{ justifyContent: "center" }}
          >
            🏠 {t.homeDelivery} ({homeFee} {currency})
          </button>
          <button
            type="button"
            onClick={() => setDeliveryType("stopdesk")}
            className={`st-opt ${deliveryType === "stopdesk" ? "selected" : ""}`}
            style={{ justifyContent: "center" }}
          >
            🏢 {t.stopDesk} ({deskFee} {currency})
          </button>
        </div>
      </div>
    );
  };

  const renderPromoField = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          type="text"
          dir="ltr"
          value={promoInput}
          onChange={(e) => setPromoInput(e.target.value)}
          placeholder={t.promoPlaceholder}
          className="st-field"
          style={{ flex: 1 }}
        />
        <button type="button" onClick={applyPromoCode} className="st-opt">
          {t.applyPromo}
        </button>
      </div>
      {promoMessage && (
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: orderDiscount > 0 ? "#059669" : "#dc2626",
          }}
        >
          {promoMessage}
        </div>
      )}
    </div>
  );

  const handleOpenSettings = () => {
    setJsonText(JSON.stringify(store, null, 2));
    setAdminNotice("");
    setSettingsOpen(true);
  };

  const copySupportPhone = async () => {
    const phone = store.settings?.supportPhone || "";
    try {
      await navigator.clipboard.writeText(phone);
      setPhoneCopied(true);
      notifyFeedback("success", "تم النسخ.");
      setTimeout(() => setPhoneCopied(false), 1800);
    } catch {
      notifyFeedback("error", "تعذر النسخ تلقائياً.");
    }
  };

  const createPhoneOrderFromAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOrdName.trim() || !phoneOrdPhone.trim()) {
      notifyFeedback("error", "أدخل الاسم ورقم الهاتف.");
      return;
    }
    const prod =
      (store.products || []).find((p) => p.id === phoneOrdProductId) ||
      store.products?.[0];
    if (!prod) {
      notifyFeedback("error", "لا يوجد منتج متاح.");
      return;
    }
    const unitPrice =
      phoneOrdCustomPrice.trim() !== ""
        ? Math.max(0, Number(phoneOrdCustomPrice) || 0)
        : Number(prod.price) || 0;
    const qty = Math.max(1, Number(phoneOrdQty) || 1);
    const subtotal = unitPrice * qty;
    const shipping = getWilayaShippingPrice(phoneOrdWilaya, phoneOrdDelivery);
    const total = subtotal + shipping;
    const dest = destinationsMap[phoneOrdWilaya];

    const phoneOrder: Order = {
      id: `PHN-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      status: "confirmed",
      source: "phone",
      customer: {
        name: phoneOrdName.trim(),
        phone: phoneOrdPhone.trim(),
        wilaya: dest ? formatWilayaOption(dest) : phoneOrdWilaya,
        wilayaCode: phoneOrdWilaya,
        commune: phoneOrdCommune || dest?.communes?.[0] || "",
        deliveryType: phoneOrdDelivery,
      },
      items: [
        {
          id: prod.id,
          name: prod.name,
          price: unitPrice,
          color: phoneOrdColor || prod.colors?.[0] || "",
          size: phoneOrdSize || prod.sizes?.[0] || "",
          qty,
          image: getSafeProductImages(prod.images)[0],
        },
      ],
      subtotal,
      discount: 0,
      shipping,
      total,
    };

    persistStore(
      {
        ...store,
        orders: [phoneOrder, ...(store.orders || [])],
      },
      `تمت إضافة الطلب ${phoneOrder.id}.`
    );
    setPhoneOrdName("");
    setPhoneOrdPhone("");
    setPhoneOrdCustomPrice("");
    setPhoneOrdQty(1);
  };

  const openEditOrder = (ord: Order) => {
    setEditingOrderId(ord.id);
    setEditOrdName(ord.customer.name);
    setEditOrdPhone(ord.customer.phone);
    const matchedCode =
      ord.customer.wilayaCode ||
      allDestinations.find(
        (d) =>
          ord.customer.wilaya.includes(d.ar) ||
          ord.customer.wilaya.includes(d.code)
      )?.code ||
      "16";
    setEditOrdWilayaCode(matchedCode);
    setEditOrdCommune(
      ord.customer.commune || destinationsMap[matchedCode]?.communes?.[0] || ""
    );
    setEditOrdDelivery(ord.customer.deliveryType || "home");
    setEditOrdItems(ord.items.map((it) => ({ ...it })));
    setEditOrdShipping(Number(ord.shipping) || 0);
    setEditOrdCustomTotal(String(Number(ord.total) || 0));
  };

  const saveEditedOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrderId) return;
    if (!editOrdName.trim() || !editOrdPhone.trim()) {
      notifyFeedback("error", "الاسم ورقم الهاتف مطلوبان.");
      return;
    }
    const subtotal = editOrdItems.reduce(
      (sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1),
      0
    );
    const shipping = Math.max(0, Number(editOrdShipping) || 0);
    const total =
      editOrdCustomTotal.trim() !== ""
        ? Math.max(0, Number(editOrdCustomTotal) || 0)
        : subtotal + shipping;
    const dest = destinationsMap[editOrdWilayaCode];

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
                  wilaya: dest ? formatWilayaOption(dest) : editOrdWilayaCode,
                  wilayaCode: editOrdWilayaCode,
                  commune: editOrdCommune,
                  deliveryType: editOrdDelivery,
                },
                items: editOrdItems,
                subtotal,
                shipping,
                total,
              }
            : o
        ),
      },
      `تم حفظ تعديل الطلب ${editingOrderId}.`
    );
    setEditingOrderId(null);
  };

  const printOrderReceipt = (ord: Order) => {
    const win = window.open("", "_blank", "width=520,height=680");
    if (!win) return;
    win.document.write(`
      <html dir="rtl" lang="ar">
      <head><title>وصل الطلب ${ord.id}</title></head>
      <body style="font-family: sans-serif; padding: 24px; line-height: 1.7;">
        <h2>${store.settings.storeName} — وصل طلب #${ord.id}</h2>
        <p><strong>العميل:</strong> ${ord.customer.name} (${ord.customer.phone})</p>
        <p><strong>الوجهة:</strong> ${ord.customer.wilaya}${ord.customer.commune ? ` · ${ord.customer.commune}` : ""} (${ord.customer.deliveryType === "home" ? "منزل" : "Stop Desk"})</p>
        <p><strong>المنتجات:</strong> ${ord.items.map((i) => `${i.name} ×${i.qty}`).join("، ")}</p>
        <p><strong>المجموع:</strong> ${Number(ord.total).toLocaleString()} ${currency}</p>
        <button onclick="window.print()" style="padding:8px 16px;font-size:14px;">طباعة</button>
      </body></html>
    `);
    win.document.close();
  };

  const dispatchOrderToCourier = (orderId: string) => {
    const chosenId = selectedCourierByOrder[orderId] || couriersList[0]?.id;
    const courierObj =
      couriersList.find((c) => c.id === chosenId) || couriersList[0];
    setDispatchingOrderId(orderId);
    window.setTimeout(() => {
      const tracking = `TRK-${Math.floor(100000 + Math.random() * 900000)}`;
      persistStore(
        {
          ...store,
          orders: (store.orders || []).map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "confirmed",
                  dispatchedCourier: courierObj?.providerName || "شركة التوصيل",
                  dispatchedAt: new Date().toISOString(),
                  trackingCode: o.trackingCode || tracking,
                }
              : o
          ),
        },
        `تم إرسال ${orderId} إلى ${courierObj?.providerName || "شركة التوصيل"}.`
      );
      setDispatchingOrderId(null);
    }, 350);
  };

  const addNewCountryDestination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCountryAr.trim()) {
      notifyFeedback("error", "أدخل اسم البلد.");
      return;
    }
    const code =
      newCountryCode.trim().toUpperCase() ||
      `CTR-${Date.now().toString().slice(-4)}`;
    const communes = newCountryCitiesText
      .split(/[,،]+/)
      .map((c) => c.trim())
      .filter(Boolean);

    const entry: WilayaEntry = {
      code,
      ar: newCountryAr.trim(),
      fr: newCountryFr.trim() || newCountryAr.trim(),
      home: Math.max(0, Number(newCountryHomePrice) || 0),
      desk: Math.max(0, Number(newCountryDeskPrice) || 0),
      communes: communes.length > 0 ? communes : [newCountryAr.trim()],
      isCustomCountry: true,
    };

    persistStore(
      {
        ...store,
        customDestinations: [...(store.customDestinations || []), entry],
      },
      `تمت إضافة "${entry.ar}".`
    );
    setNewCountryAr("");
    setNewCountryFr("");
    setNewCountryCode("");
    setNewCountryCitiesText("");
  };

  const addNewCourierCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourierName.trim()) {
      notifyFeedback("error", "أدخل اسم شركة التوصيل.");
      return;
    }
    const createdCourier: CourierCompany = {
      id: `courier-${Date.now()}`,
      providerName: newCourierName.trim(),
      apiUrl: newCourierApiUrl.trim(),
      apiId: newCourierApiId.trim(),
      apiToken: newCourierApiToken.trim(),
      autoSync: false,
    };
    const nextList = [...couriersList, createdCourier];
    persistStore(
      {
        ...store,
        courier: nextList[0],
        couriers: nextList,
      },
      `تمت إضافة "${createdCourier.providerName}".`
    );
    setNewCourierName("");
    setNewCourierApiUrl("");
    setNewCourierApiId("");
    setNewCourierApiToken("");
  };

  const exportOrdersAndProductsCsv = () => {
    const rows = [
      ["OrderID", "Customer", "Phone", "Wilaya", "Status", "Total"],
      ...(store.orders || []).map((o) => [
        o.id,
        o.customer.name,
        o.customer.phone,
        o.customer.wilaya,
        o.status,
        String(o.total),
      ]),
    ];
    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "store-orders.csv";
    a.click();
    URL.revokeObjectURL(url);
    notifyFeedback("success", "تم تصدير CSV.");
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
    setEditColorDraft("");
    setEditSizeDraft("");
    window.setTimeout(() => {
      editBoxRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
  };

  const handleSaveEditedProductCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProductDraft) return;
    const numericPrice = Number(editingProductDraft.price);
    if (!editingProductDraft.name.trim() || !numericPrice || numericPrice <= 0) {
      notifyFeedback("error", "أدخل اسم المنتج وسعراً صحيحاً.");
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
        "منتج مختار بجودة جيدة والدفع عند الاستلام.",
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
      `✓ تم حفظ "${updatedProduct.name}".`
    );

    setEditingProductId(null);
    setEditingProductDraft(null);
    setEditImageUrlDraft("");
    setEditColorDraft("");
    setEditSizeDraft("");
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
        notifyFeedback("error", "تعذر قراءة الصورة المختارة.");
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
        if (compressed) {
          accepted.push(compressed);
        }
      } catch {
        notifyFeedback("error", `تعذر تحميل "${file.name}".`);
      }
    }

    e.target.value = "";

    if (accepted.length > 0) {
      onAppendValidUrls(accepted);
      notifyFeedback(
        "success",
        `تمت إضافة ${accepted.length === 1 ? "الصورة" : `${accepted.length} صور`}.`
      );
    }
  };

  const handleAddDirectImageUrl = (
    rawUrl: string,
    onAddValidUrl: (cleanUrl: string) => void,
    clearInput: () => void
  ) => {
    const normalized = sanitizeImageSrc(rawUrl, "");
    if (!normalized) {
      notifyFeedback("error", "أدخل رابط صورة صحيح يبدأ بـ https:// أو http://");
      return;
    }
    onAddValidUrl(normalized);
    clearInput();
    notifyFeedback("success", "تمت إضافة الرابط.");
  };

  const saveNewProductFromAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(newPrice);
    if (!newName.trim() || !numericPrice || numericPrice <= 0) {
      notifyFeedback("error", "أدخل اسم المنتج وسعراً صحيحاً.");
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
        newDesc.trim() || "منتج مختار بجودة جيدة والدفع عند الاستلام.",
      images: combinedNewImages,
      colors: finalColors,
      sizes: finalSizes,
      stock: Math.max(0, Number(newStock) || 0),
    };

    persistStore(
      { ...store, products: [payload, ...(store.products || [])] },
      `تمت إضافة "${payload.name}".`
    );
    resetNewProductForm();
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
        sum +
        (o.items || []).reduce((s, item) => s + (Number(item.qty) || 1), 0),
      0
    );
    const outgoingOrders = filteredOrdersByRange.filter((o) =>
      Boolean(o.dispatchedCourier)
    );
    const outgoingOrdersCount = outgoingOrders.length;
    const outgoingParcelsQty = outgoingOrders.reduce(
      (sum, o) =>
        sum +
        (o.items || []).reduce((s, item) => s + (Number(item.qty) || 1), 0),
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
          50% { transform: scale(1.015); box-shadow: 0 12px 26px ${activeTheme.accent}5c; }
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
        .st-buy-pulse { animation: stPulse 2s infinite ease-in-out; }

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
          height: 275px;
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
        @media (max-width: 640px) {
          .st-product-page { padding: 18px 16px 88px; border-radius: 22px; }
        }
        .st-product-layout {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
          gap: 32px;
        }
        .st-gallery-stage {
          position: relative;
          border-radius: 24px;
          overflow: hidden;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
        }
        .st-gallery-main-img {
          width: 100%;
          height: 490px;
          object-fit: cover;
          display: block;
        }
        @media (max-width: 640px) {
          .st-gallery-main-img { height: 370px; }
        }
        .st-gallery-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 44px;
          height: 44px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.45);
          background: rgba(15, 23, 42, 0.65);
          color: #ffffff;
          font-size: 22px;
          font-weight: 800;
          display: grid;
          place-items: center;
          cursor: pointer;
          backdrop-filter: blur(6px);
          transition: all 0.18s ease;
        }
        .st-gallery-arrow:hover {
          background: ${activeTheme.accentDark};
          transform: translateY(-50%) scale(1.06);
        }
        .st-gallery-arrow.prev { right: 12px; }
        .st-gallery-arrow.next { left: 12px; }
        .st-gallery-counter {
          position: absolute;
          bottom: 12px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 23, 42, 0.72);
          color: #ffffff;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
        }

        .st-mobile-bar {
          display: none;
        }
        @media (max-width: 768px) {
          .st-mobile-bar {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 40;
            background: rgba(255, 255, 255, 0.96);
            backdrop-filter: blur(12px);
            border-top: 1px solid #e2e8f0;
            padding: 10px 14px;
            display: flex;
            align-items: center;
            gap: 10px;
            box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.1);
          }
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
                  `اللغة: ${nextLang.toUpperCase()}`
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
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                marginBottom: 20,
              }}
            >
              <button
                type="button"
                onClick={() => setActiveProductId(null)}
                className="st-btn"
              >
                {isRtl ? "→" : "←"} {t.backToStore}
              </button>

              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: activeTheme.accent,
                  background: activeTheme.accentSoft,
                  padding: "5px 13px",
                  borderRadius: 999,
                }}
              >
                {activeProduct.category}
              </span>
            </div>

            <div className="st-product-layout">
              <div>
                <div className="st-gallery-stage">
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
                    className="st-gallery-main-img"
                  />

                  {safeActiveImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={goToPrevProductImage}
                        aria-label="الصورة السابقة"
                        className="st-gallery-arrow prev"
                      >
                        ›
                      </button>
                      <button
                        type="button"
                        onClick={goToNextProductImage}
                        aria-label="الصورة التالية"
                        className="st-gallery-arrow next"
                      >
                        ‹
                      </button>
                      <div className="st-gallery-counter" dir="ltr">
                        {prodImgIdx + 1} / {safeActiveImages.length}
                      </div>
                    </>
                  )}
                </div>

                {safeActiveImages.length > 1 && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      marginTop: 12,
                    }}
                  >
                    {safeActiveImages.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setProdImgIdx(idx)}
                        style={{
                          width: 72,
                          height: 72,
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
                  <h2
                    style={{
                      margin: "0 0 10px",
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
                        fontSize: 26,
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
                </div>
              </div>

              <form
                ref={orderFormRef}
                onSubmit={(e) => {
                  setCheckoutFromCart(false);
                  submitOrder(e);
                }}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 24,
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  alignSelf: "start",
                }}
              >
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                  {activeProduct.name}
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

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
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
                  >
                    🛒 {t.addToCart}
                  </button>
                </div>

                {renderFreeShippingBanner(orderSubtotal)}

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
                {renderContactTimeField()}
                {renderWilayaAndCommuneSelector()}
                {renderPromoField()}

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

                <button
                  type="submit"
                  onClick={() => setCheckoutFromCart(false)}
                  className="st-btn primary st-buy-pulse"
                >
                  {orderNowLabel}
                </button>

                <button
                  type="button"
                  onClick={openWhatsappWithOrderSummary}
                  className="st-btn whatsapp"
                >
                  <WhatsAppIcon size={17} />
                  <span>WhatsApp</span>
                </button>
              </form>
            </div>

            <div className="st-mobile-bar">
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
                style={{ flex: 1, justifyContent: "center" }}
              >
                🛒 {t.addToCart}
              </button>
              <button
                type="button"
                onClick={() =>
                  orderFormRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                className="st-btn primary"
                style={{ flex: 1.3 }}
              >
                {orderNowLabel}
              </button>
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
                    ✦ {buyLabel}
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
                        {buyLabel}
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
                            notifyFeedback("success", "تم الحذف.");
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
                {renderContactTimeField()}
                {renderWilayaAndCommuneSelector()}
                {renderPromoField()}
                <button
                  type="submit"
                  onClick={() => setCheckoutFromCart(true)}
                  className="st-btn primary st-buy-pulse"
                >
                  {orderNowLabel}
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
              أدخل رمز المرور.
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
                    notifyFeedback("success", "تم الدخول.");
                  } else {
                    notifyFeedback("error", "رمز غير صحيح.");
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
                    المبيعات: {totalSales.toLocaleString()} {currency} · الطلبات:{" "}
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
                      ["store", "🎨", "الحساب والمتجر"],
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
                          📞 إضافة طلب هاتفي سريع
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
                          + حفظ الطلب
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
                              ✏️ تعديل الطلب {editingOrderId}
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
                              التوصيل ({currency}):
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
                              الإجمالي ({currency}):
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
                            ✓ حفظ التعديل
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
                            📊 إحصائيات الطلبات والمخزون:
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
                                ["7d", "7 أيام"],
                                ["15d", "15 يوماً"],
                                ["all", "الكل"],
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
                              📥 CSV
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
                              📥 الطلبات
                            </div>
                            <div
                              style={{
                                fontSize: 17,
                                fontWeight: 800,
                                color: "#1d4ed8",
                                marginTop: 4,
                              }}
                            >
                              {periodStats.incomingOrdersCount}
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "#475569",
                                marginTop: 2,
                              }}
                            >
                              القطع: {periodStats.incomingParcelsQty}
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
                              📤 المرسلة
                            </div>
                            <div
                              style={{
                                fontSize: 17,
                                fontWeight: 800,
                                color: "#047857",
                                marginTop: 4,
                              }}
                            >
                              {periodStats.outgoingOrdersCount}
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
                              القيمة:{" "}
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
                              🛍️ المخزون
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
                        {(
                          [
                            ["all", "الكل"],
                            ["pending", "⏳ انتظار"],
                            ["confirmed", "✓ مؤكد"],
                            ["dispatched", "🚚 مرسل"],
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
                        <span
                          className="st-badge-pill"
                          style={{ background: "#fef3c7", color: "#92400e" }}
                        >
                          ⏳ انتظار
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
                          🚚 مرسل
                        </span>
                      </div>

                      {!visibleOrders.length ? (
                        <p style={{ color: "#64748b", fontSize: 13.5 }}>
                          لا توجد طلبات.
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
                                    label: "⏳ انتظار",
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
                                        🚚 {ord.dispatchedCourier}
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
                                      ? "⏳..."
                                      : "🚚 إرسال"}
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
                                        `حالة ${ord.id}: ${nextStatus}`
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
                                    <option value="pending">⏳ انتظار</option>
                                    <option value="confirmed">✓ مؤكد</option>
                                    <option value="cancelled">✕ ملغى</option>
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
                                        `تم حذف ${ord.id}.`
                                      )
                                    }
                                    className="st-opt"
                                    style={{
                                      background: "#fef2f2",
                                      borderColor: "#fecaca",
                                      color: "#dc2626",
                                    }}
                                  >
                                    🗑️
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
                                placeholder="ملاحظة / وقت الاتصال..."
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
                          ref={editBoxRef}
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
                              ✏️ تعديل: {editingProductDraft.name}
                            </strong>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProductId(null);
                                setEditingProductDraft(null);
                              }}
                              className="st-opt"
                            >
                              إلغاء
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
                                صور المنتج (
                                {(editingProductDraft.images || []).length}):
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  editImagesInputRef.current?.click()
                                }
                                className="st-opt"
                              >
                                + رفع صورة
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
                                placeholder="https://..."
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
                                إضافة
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
                                          alt=""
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
                                          aria-label="حذف"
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

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(220px, 1fr))",
                              gap: 8,
                            }}
                          >
                            <div>
                              <span
                                style={{
                                  display: "block",
                                  fontSize: 12,
                                  fontWeight: 700,
                                  marginBottom: 4,
                                }}
                              >
                                الألوان:
                              </span>
                              <div className="st-tag-box">
                                {(editingProductDraft.colors || []).map((c) => (
                                  <span key={c} className="st-tag-pill">
                                    <span>{c}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingProductDraft({
                                          ...editingProductDraft,
                                          colors: (
                                            editingProductDraft.colors || []
                                          ).filter((item) => item !== c),
                                        })
                                      }
                                      className="st-tag-del"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                                <input
                                  type="text"
                                  value={editColorDraft}
                                  onChange={(e) =>
                                    setEditColorDraft(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === ",") {
                                      e.preventDefault();
                                      const parts = editColorDraft
                                        .split(/[,،]+/)
                                        .map((s) => s.trim())
                                        .filter(Boolean);
                                      if (parts.length > 0) {
                                        setEditingProductDraft({
                                          ...editingProductDraft,
                                          colors: Array.from(
                                            new Set([
                                              ...(editingProductDraft.colors ||
                                                []),
                                              ...parts,
                                            ])
                                          ),
                                        });
                                        setEditColorDraft("");
                                      }
                                    }
                                  }}
                                  placeholder="لون + Enter..."
                                  style={{
                                    border: "none",
                                    outline: "none",
                                    flex: 1,
                                    minWidth: 90,
                                    fontSize: 12.5,
                                    background: "transparent",
                                  }}
                                />
                              </div>
                            </div>

                            <div>
                              <span
                                style={{
                                  display: "block",
                                  fontSize: 12,
                                  fontWeight: 700,
                                  marginBottom: 4,
                                }}
                              >
                                المقاسات:
                              </span>
                              <div className="st-tag-box">
                                {(editingProductDraft.sizes || []).map((s) => (
                                  <span key={s} className="st-tag-pill">
                                    <span>{s}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingProductDraft({
                                          ...editingProductDraft,
                                          sizes: (
                                            editingProductDraft.sizes || []
                                          ).filter((item) => item !== s),
                                        })
                                      }
                                      className="st-tag-del"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                                <input
                                  type="text"
                                  value={editSizeDraft}
                                  onChange={(e) =>
                                    setEditSizeDraft(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === ",") {
                                      e.preventDefault();
                                      const parts = editSizeDraft
                                        .split(/[,،]+/)
                                        .map((s) => s.trim())
                                        .filter(Boolean);
                                      if (parts.length > 0) {
                                        setEditingProductDraft({
                                          ...editingProductDraft,
                                          sizes: Array.from(
                                            new Set([
                                              ...(editingProductDraft.sizes ||
                                                []),
                                              ...parts,
                                            ])
                                          ),
                                        });
                                        setEditSizeDraft("");
                                      }
                                    }
                                  }}
                                  placeholder="مقاس + Enter..."
                                  style={{
                                    border: "none",
                                    outline: "none",
                                    flex: 1,
                                    minWidth: 90,
                                    fontSize: 12.5,
                                    background: "transparent",
                                  }}
                                />
                              </div>
                            </div>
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
                            placeholder="الوصف..."
                            className="st-field"
                          />

                          <button type="submit" className="st-btn primary">
                            ✓ حفظ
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
                        <strong style={{ fontSize: 13.5 }}>
                          + منتج جديد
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
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="اسم المنتج *"
                            className="st-field"
                          />
                          <input
                            type="text"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder="الفئة"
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
                              الصور ({newImagesList.length}):
                            </span>
                            <button
                              type="button"
                              onClick={() => newImagesInputRef.current?.click()}
                              className="st-opt"
                            >
                              رفع صورة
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
                              placeholder="https://..."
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
                              إضافة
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
                                    alt=""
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
                                    aria-label="حذف"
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
                            الألوان:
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
                            المقاسات:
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
                          إضافة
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
                                · {p.stock ?? 0}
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
                                    `تم حذف "${p.name}".`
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
                          🌍 إضافة وجهة جديدة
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
                            placeholder="الاسم بالعربية *"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCountryFr}
                            onChange={(e) => setNewCountryFr(e.target.value)}
                            placeholder="Name (EN/FR)"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCountryCode}
                            onChange={(e) => setNewCountryCode(e.target.value)}
                            placeholder="Code"
                            className="st-field"
                          />
                          <input
                            type="number"
                            min={0}
                            value={newCountryHomePrice}
                            onChange={(e) =>
                              setNewCountryHomePrice(e.target.value)
                            }
                            placeholder={`منزل (${currency})`}
                            className="st-field"
                          />
                          <input
                            type="number"
                            min={0}
                            value={newCountryDeskPrice}
                            onChange={(e) =>
                              setNewCountryDeskPrice(e.target.value)
                            }
                            placeholder={`Stop Desk (${currency})`}
                            className="st-field"
                          />
                        </div>

                        <input
                          type="text"
                          value={newCountryCitiesText}
                          onChange={(e) =>
                            setNewCountryCitiesText(e.target.value)
                          }
                          placeholder="المدن مفصولة بفاصلة..."
                          className="st-field"
                        />

                        <button type="submit" className="st-btn primary">
                          + إضافة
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
                          placeholder="بحث..."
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
                              "تمت الاستعادة."
                            )
                          }
                          className="st-opt"
                        >
                          ↺ استعادة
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
                                      `${w.ar}: ${val} ${currency}`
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
                                      `${w.ar}: ${val} ${currency}`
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
                                      `تم حذف "${w.ar}".`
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
                          🔐 إدارة الحساب ورمز الدخول
                        </strong>
                        <input
                          type="text"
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
                          placeholder="رمز مرور لوحة الإدارة (اتركه فارغاً للدخول المباشر)"
                          className="st-field"
                        />
                        <input
                          type="text"
                          value={store.settings.currency}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                currency: e.target.value,
                              },
                            })
                          }
                          placeholder="العملة (مثال: د.ج)"
                          className="st-field"
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            marginBottom: 8,
                          }}
                        >
                          الثيم:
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
                                    `الثيم: ${th.labelAr}`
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
                        value={store.settings.announcementText}
                        onChange={(e) =>
                          persistStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              announcementText: e.target.value,
                            },
                          })
                        }
                        placeholder="الشريط العلوي"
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
                        placeholder="رقم الهاتف"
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
                          placeholder="Logo URL"
                          className="st-field"
                        />
                        <label className="st-opt">
                          رفع شعار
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
                          placeholder="Hero URL"
                          className="st-field"
                        />
                        <label className="st-opt">
                          رفع خلفية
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
                                  TikTok
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: (marketing.tiktokPixelId || "").trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: (marketing.tiktokPixelId || "").trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {(marketing.tiktokPixelId || "").trim()
                                ? "✓"
                                : "—"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            Pixel ID:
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
                            Access Token:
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
                              placeholder="Token"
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
                                  Facebook
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: (
                                  marketing.facebookPixelId || ""
                                ).trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: (marketing.facebookPixelId || "").trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {(marketing.facebookPixelId || "").trim()
                                ? "✓"
                                : "—"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            Pixel ID:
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
                            Access Token:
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
                              placeholder="EAA..."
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
                                  WhatsApp
                                </div>
                              </div>
                            </div>
                            <span
                              className="st-badge-pill"
                              style={{
                                background: (
                                  marketing.whatsappNumber || ""
                                ).trim()
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: (marketing.whatsappNumber || "").trim()
                                  ? "#166534"
                                  : "#475569",
                              }}
                            >
                              {(marketing.whatsappNumber || "").trim()
                                ? "✓"
                                : "—"}
                            </span>
                          </div>

                          <label style={{ fontSize: 12, fontWeight: 700 }}>
                            رقم واتساب:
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
                          gap: 10,
                          alignItems: "center",
                          padding: "12px 14px",
                          background: "#f8fafc",
                          borderRadius: 14,
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: 12.5,
                            fontWeight: 700,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={marketing.orderSoundEnabled !== false}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  marketing: {
                                    ...marketing,
                                    orderSoundEnabled: e.target.checked,
                                  },
                                },
                              })
                            }
                          />
                          <span>صوت التنبيه</span>
                        </label>

                        <button
                          type="button"
                          onClick={playOrderAlertSound}
                          className="st-opt"
                        >
                          🔔 تجربة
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
                      <strong style={{ fontSize: 14 }}>
                        🚚 شركات التوصيل ({couriersList.length})
                      </strong>

                      {couriersList.map((cItem, cIdx) => (
                        <div
                          key={cItem.id}
                          style={{
                            border:
                              cIdx === 0
                                ? `1.5px solid ${activeTheme.accent}`
                                : "1px solid #e2e8f0",
                            borderRadius: 14,
                            padding: 13,
                            background:
                              cIdx === 0 ? activeTheme.accentSoft : "#f8fafc",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <strong style={{ fontSize: 13 }}>
                              {cItem.providerName}
                            </strong>
                            <div style={{ display: "flex", gap: 6 }}>
                              {cIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const reordered = [
                                      cItem,
                                      ...couriersList.filter(
                                        (x) => x.id !== cItem.id
                                      ),
                                    ];
                                    persistStore(
                                      {
                                        ...store,
                                        courier: reordered[0],
                                        couriers: reordered,
                                      },
                                      `الافتراضية: ${cItem.providerName}`
                                    );
                                  }}
                                  className="st-opt"
                                >
                                  افتراضية
                                </button>
                              )}
                              {couriersList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const remaining = couriersList.filter(
                                      (x) => x.id !== cItem.id
                                    );
                                    persistStore(
                                      {
                                        ...store,
                                        courier: remaining[0],
                                        couriers: remaining,
                                      },
                                      `تم حذف "${cItem.providerName}".`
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
                              value={cItem.providerName}
                              onChange={(e) => {
                                const updated = couriersList.map((x) =>
                                  x.id === cItem.id
                                    ? { ...x, providerName: e.target.value }
                                    : x
                                );
                                persistStore({
                                  ...store,
                                  courier: updated[0],
                                  couriers: updated,
                                });
                              }}
                              placeholder="اسم الشركة"
                              className="st-field"
                            />
                            <input
                              type="url"
                              dir="ltr"
                              value={cItem.apiUrl}
                              onChange={(e) => {
                                const updated = couriersList.map((x) =>
                                  x.id === cItem.id
                                    ? { ...x, apiUrl: e.target.value }
                                    : x
                                );
                                persistStore({
                                  ...store,
                                  courier: updated[0],
                                  couriers: updated,
                                });
                              }}
                              placeholder="API URL"
                              className="st-field"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={cItem.apiId}
                              onChange={(e) => {
                                const updated = couriersList.map((x) =>
                                  x.id === cItem.id
                                    ? { ...x, apiId: e.target.value }
                                    : x
                                );
                                persistStore({
                                  ...store,
                                  courier: updated[0],
                                  couriers: updated,
                                });
                              }}
                              placeholder="API ID"
                              className="st-field"
                            />
                            <input
                              type="password"
                              dir="ltr"
                              value={cItem.apiToken}
                              onChange={(e) => {
                                const updated = couriersList.map((x) =>
                                  x.id === cItem.id
                                    ? { ...x, apiToken: e.target.value }
                                    : x
                                );
                                persistStore({
                                  ...store,
                                  courier: updated[0],
                                  couriers: updated,
                                });
                              }}
                              placeholder="API Token"
                              className="st-field"
                            />
                          </div>
                        </div>
                      ))}

                      <form
                        onSubmit={addNewCourierCompany}
                        style={{
                          border: "1px dashed #94a3b8",
                          borderRadius: 14,
                          padding: 13,
                          background: "#ffffff",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>+ شركة توصيل</strong>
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
                            value={newCourierName}
                            onChange={(e) => setNewCourierName(e.target.value)}
                            placeholder="اسم الشركة *"
                            className="st-field"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            value={newCourierApiUrl}
                            onChange={(e) =>
                              setNewCourierApiUrl(e.target.value)
                            }
                            placeholder="API URL"
                            className="st-field"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={newCourierApiId}
                            onChange={(e) => setNewCourierApiId(e.target.value)}
                            placeholder="API ID"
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
                        </div>
                        <button
                          type="submit"
                          className="st-btn"
                          style={{ alignSelf: "flex-start" }}
                        >
                          + إضافة
                        </button>
                      </form>

                      <strong style={{ fontSize: 14, marginTop: 4 }}>
                        🛡️ السياسات والخصم
                      </strong>

                      <input
                        type="text"
                        value={policies.shippingNote}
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
                        placeholder="ملاحظة التوصيل"
                        className="st-field"
                      />
                      <input
                        type="text"
                        value={policies.returnPolicy}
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
                        placeholder="سياسة الاسترجاع"
                        className="st-field"
                      />
                      <textarea
                        rows={3}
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
                        placeholder="سياسة الخصوصية..."
                        className="st-field"
                      />
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(160px, 1fr))",
                          gap: 8,
                        }}
                      >
                        <input
                          type="number"
                          min={0}
                          value={policies.freeShippingThreshold}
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
                          placeholder={`شحن مجاني (${currency})`}
                          className="st-field"
                        />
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
                          placeholder="كود الخصم"
                          className="st-field"
                        />
                        <input
                          type="number"
                          min={0}
                          max={90}
                          value={policies.promoDiscountPercent ?? 0}
                          onChange={(e) =>
                            persistStore({
                              ...store,
                              settings: {
                                ...store.settings,
                                policies: {
                                  ...policies,
                                  promoDiscountPercent: Math.min(
                                    90,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                },
                              },
                            })
                          }
                          placeholder="الخصم %"
                          className="st-field"
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 14,
                          alignItems: "center",
                        }}
                      >
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12.5,
                            fontWeight: 700,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(policies.codEnabled)}
                            onChange={(e) =>
                              persistStore({
                                ...store,
                                settings: {
                                  ...store.settings,
                                  policies: {
                                    ...policies,
                                    codEnabled: e.target.checked,
                                  },
                                },
                              })
                            }
                          />
                          <span>الدفع عند الاستلام</span>
                        </label>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12.5,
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
                          <span>إيقاف الطلبات</span>
                        </label>
                      </div>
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
                              if (!Array.isArray(parsed.products)) {
                                notifyFeedback("error", "JSON غير صالح.");
                                return;
                              }
                              persistStore(
                                normalizeStore(parsed),
                                "تم حفظ JSON."
                              );
                            } catch {
                              notifyFeedback("error", "صيغة JSON غير صحيحة.");
                            }
                          }}
                          className="st-btn primary"
                        >
                          حفظ JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            persistStore(INITIAL_STORE, "تمت إعادة الضبط.");
                            resetNewProductForm();
                            setEditingProductId(null);
                            setEditingProductDraft(null);
                          }}
                          className="st-opt"
                          style={{ color: "#dc2626" }}
                        >
                          إعادة ضبط المصنع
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
          <div className="st-confirm-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 44 }}>✅</div>
            <h3 style={{ margin: "10px 0 6px", fontSize: 22, fontWeight: 800 }}>
              {t.orderSuccessTitle}
            </h3>
            <p
              style={{
                margin: "0 0 14px",
                fontSize: 14,
                color: "#475569",
                lineHeight: 1.6,
              }}
            >
              {t.orderSuccessSub}
            </p>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 16,
                padding: 14,
                fontSize: 13.5,
                textAlign: isRtl ? "right" : "left",
                lineHeight: 1.75,
              }}
            >
              <div>
                <strong>رقم الطلب:</strong>{" "}
                <span dir="ltr">{confirmedOrder.id}</span>
              </div>
              <div>
                <strong>الزبون:</strong> {confirmedOrder.customer.name} (
                {confirmedOrder.customer.phone})
              </div>
              {confirmedOrder.adminNote && (
                <div>
                  <strong>وقت الاتصال:</strong> {confirmedOrder.adminNote}
                </div>
              )}
              <div>
                <strong>الوجهة:</strong> {confirmedOrder.customer.wilaya}
                {confirmedOrder.customer.commune
                  ? ` · ${confirmedOrder.customer.commune}`
                  : ""}{" "}
                (
                {confirmedOrder.customer.deliveryType === "home"
                  ? t.homeDelivery
                  : t.stopDesk}
                )
              </div>
              <div>
                <strong>المنتجات:</strong>{" "}
                {confirmedOrder.items
                  .map((i) => `${i.name} ×${i.qty}`)
                  .join("، ")}
              </div>
              {confirmedOrder.discount && confirmedOrder.discount > 0 ? (
                <div style={{ color: "#059669", fontWeight: 700 }}>
                  <strong>الخصم:</strong> -
                  {confirmedOrder.discount.toLocaleString()} {currency}
                </div>
              ) : null}
              <div
                style={{
                  color: "#059669",
                  fontWeight: 800,
                  marginTop: 4,
                  fontSize: 15,
                }}
              >
                {t.total}: {confirmedOrder.total.toLocaleString()} {currency}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="st-btn primary"
              style={{ marginTop: 18, width: "100%" }}
            >
              {t.backToStore}
            </button>
          </div>
        </div>
      )}

      {privacyOpen && (
        <div className="st-overlay" onClick={() => setPrivacyOpen(false)}>
          <div className="st-confirm-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", fontSize: 19, fontWeight: 800 }}>
              {t.privacyTitle}
            </h3>
            <div
              style={{
                textAlign: isRtl ? "right" : "left",
                fontSize: 13.5,
                color: "#334155",
                lineHeight: 1.75,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <p style={{ margin: 0 }}>
                {policies.privacyPolicy ||
                  "نستخدم بياناتك لمعالجة وتأكيد وشحن طلبك فقط."}
              </p>
              {policies.shippingNote && (
                <p style={{ margin: 0 }}>🚚 {policies.shippingNote}</p>
              )}
              {policies.returnPolicy && (
                <p style={{ margin: 0 }}>↩️ {policies.returnPolicy}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPrivacyOpen(false)}
              className="st-btn primary"
              style={{ marginTop: 18, width: "100%" }}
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
            gap: 18,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#ffffff" }}>
              {store.settings?.storeName}
            </div>
            <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
              {store.settings?.storeTagline} · {store.settings?.supportPhone}
            </div>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              style={{
                background: "none",
                border: "none",
                color: "#93c5fd",
                padding: 0,
                marginTop: 8,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              {t.privacyLink}
            </button>
          </div>

          <div className="st-socials">
            {socials.facebook && (
              <a
                href={socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="st-soc-link"
              >
                <FacebookIcon size={16} />
                <span>Facebook</span>
              </a>
            )}
            {socials.instagram && (
              <a
                href={socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="st-soc-link"
              >
                <span>Instagram</span>
              </a>
            )}
            {socials.tiktok && (
              <a
                href={socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="st-soc-link"
              >
                <TikTokIcon size={16} />
                <span>TikTok</span>
              </a>
            )}
            {socials.youtube && (
              <a
                href={socials.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="st-soc-link"
              >
                <span>YouTube</span>
              </a>
            )}
            {socials.whatsapp && (
              <a
                href={socials.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="st-soc-link"
              >
                <WhatsAppIcon size={16} />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
