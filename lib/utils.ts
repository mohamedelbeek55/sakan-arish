import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("ar-EG").format(price);
}

export function getRentalTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    bed: "سرير في غرفة",
    room: "غرفة خاصة",
    full_apartment: "شقة كاملة",
  };
  return labels[type] || type;
}

export function getRentalTypePriceLabel(type: string): string {
  const labels: Record<string, string> = {
    bed: "سرير شهرياً",
    room: "غرفة شهرياً",
    full_apartment: "شقة شهرياً",
  };
  return labels[type] || type;
}

export function getAreaLabel(area: string): string {
  const labels: Record<string, string> = {
    al_masaeed: "المساعيد",
    al_dahiya: "الضاحية",
  };
  return labels[area] || area;
}

export function getGenderLabel(gender: string): string {
  const labels: Record<string, string> = {
    male: "سكن شباب",
    female: "سكن طالبات",
  };
  return labels[gender] || gender;
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    available: "متاح للتسكين",
    one_bed_left: "متبقي سرير واحد",
    booked: "مكتمل الإشغال",
  };
  return labels[status] || status;
}

export function getStatusStyles(status: string): string {
  const styles: Record<string, string> = {
    available:
      "bg-emerald-50 text-[#15803D] border border-emerald-200/80",
    one_bed_left:
      "bg-amber-50 text-[#B45309] border border-amber-200/80",
    booked:
      "bg-slate-100 text-slate-500 border border-slate-200",
  };
  return styles[status] || "";
}

export function derivePropertyStatus(
  availableBeds: number,
  totalBeds: number = 1,
  rentalType?: string
): "available" | "one_bed_left" | "booked" {
  if (availableBeds <= 0) return "booked";
  if (availableBeds >= totalBeds) return "available";
  if (rentalType === "bed" && availableBeds === 1) return "one_bed_left";
  return "available";
}

export function normalizeArabicText(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u064B-\u065F\u0670]/g, "") // remove tashkeel/harakat
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim()
    .toLowerCase();
}

export function getWhatsAppNumber(): string | null {
  const num = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER?.replace(/\D/g, "").trim();
  return num || null;
}

export function getProviderTypeLabel(type?: string | null): string | null {
  if (type === "owner") return "من المالك مباشرة";
  if (type === "broker") return "عبر وسيط عقاري";
  return null;
}

export function buildBookingWhatsAppUrl({
  phoneNumber,
  code,
  title,
  location,
  price,
  propertyUrl,
}: {
  phoneNumber: string | null | undefined;
  code: string;
  title: string;
  location?: string | null;
  price: number;
  propertyUrl?: string;
}): string {
  const cleanPhone = phoneNumber?.replace(/\D/g, "").trim();
  if (!cleanPhone) return "";
  const locLine = location ? `\n📍 الموقع: ${location}` : "";
  const linkLine = propertyUrl ? `\n🔗 رابط الإعلان: ${propertyUrl}` : "";
  const message = `السلام عليكم، أرغب في حجز ومعاينة السكن التالي:
📌 كود السكن: ${code}
🏠 العنوان: ${title}${locLine}
💰 السعر: ${formatPrice(price)} ج.م${linkLine}
— تم الإرسال من منصة سكن طلاب العريش`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildOwnerWhatsAppUrl(phoneNumber: string | null | undefined): string {
  const cleanPhone = phoneNumber?.replace(/\D/g, "").trim();
  if (!cleanPhone) return "";
  const message = `السلام عليكم، أرغب في عرض سكن للطلاب على منصة «سكن طلاب العريش».`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppUrl(
  phoneNumber: string | null | undefined,
  code: string,
  location?: string | null,
  price?: number,
  title?: string,
  propertyUrl?: string
): string {
  const cleanPhone = phoneNumber?.replace(/\D/g, "").trim();
  if (!cleanPhone) return "";
  if (title && price) {
    return buildBookingWhatsAppUrl({
      phoneNumber: cleanPhone,
      code,
      title,
      location,
      price,
      propertyUrl,
    });
  }
  const locText = location ? ` في ${location}` : "";
  const priceText = price ? ` والمعروض بسعر ${formatPrice(price)} ج` : "";
  const linkText = propertyUrl ? `\n🔗 رابط الإعلان: ${propertyUrl}` : "";
  const message = `السلام عليكم، أرغب في حجز ومعاينة السكن كود: ${code}${locText}${priceText}${linkText}`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function getCardThumbnailUrl(imageUrl: string): string {
  if (!imageUrl) return imageUrl;
  if (imageUrl.includes("?thumb=1")) {
    return imageUrl.replace(/\.webp\?thumb=1$/i, "_thumb.webp");
  }
  return imageUrl;
}

export function isPrecompressedWebp(imageUrl: string): boolean {
  if (!imageUrl) return false;
  return /\.webp(\?.*)?$/i.test(imageUrl) && imageUrl.includes("/storage/v1/object/public/");
}

export function sortProperties<
  T extends {
    status: string;
    price: number;
    walking_minutes_to_university?: number | null;
    created_at: string;
  },
>(properties: T[], sort: string = "newest"): T[] {
  return [...properties].sort((a, b) => {
    const rankA = a.status === "booked" ? 1 : 0;
    const rankB = b.status === "booked" ? 1 : 0;
    if (rankA !== rankB) return rankA - rankB;
    if (sort === "price_asc") return a.price - b.price;
    if (sort === "price_desc") return b.price - a.price;
    if (sort === "walking_asc") {
      return (
        (a.walking_minutes_to_university ?? 9999) -
        (b.walking_minutes_to_university ?? 9999)
      );
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export const AMENITY_OPTIONS = [
  { value: "تكييف", label: "تكييف", icon: "Snowflake" },
  { value: "واي فاي", label: "واي فاي", icon: "Wifi" },
  { value: "غسالة", label: "غسالة", icon: "WashingMachine" },
  { value: "سخان", label: "سخان", icon: "Flame" },
  { value: "ثلاجة", label: "ثلاجة", icon: "Refrigerator" },
  { value: "بوتجاز", label: "بوتجاز", icon: "CookingPot" },
  { value: "غاز طبيعي", label: "غاز طبيعي", icon: "Fuel" },
  { value: "مكتب مذاكرة", label: "مكتب مذاكرة", icon: "BookOpen" },
  { value: "مصعد", label: "مصعد", icon: "ArrowUpDown" },
  { value: "أمن/بواب", label: "أمن/بواب", icon: "Shield" },
] as const;
