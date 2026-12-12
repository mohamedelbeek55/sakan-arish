"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Search as SearchIcon } from "lucide-react";
import PropertyCard, { type Property } from "@/components/property/PropertyCard";
import PropertyFilters from "@/components/property/PropertyFilters";
import AreaCards from "@/components/home/AreaCards";
import { normalizeArabicText, sortProperties } from "@/lib/utils";

interface HomeListingsClientProps {
  allProperties: Property[];
  masaeedCount: number;
  dahiyaCount: number;
}

export default function HomeListingsClient({
  allProperties,
  masaeedCount,
  dahiyaCount,
}: HomeListingsClientProps) {
  const searchParams = useSearchParams();

  const area = searchParams.get("area") || undefined;
  const gender = searchParams.get("gender") || undefined;
  const type = searchParams.get("type") || undefined;
  const price = searchParams.get("price") || undefined;
  const sort = searchParams.get("sort") || "newest";
  const q = searchParams.get("q") || undefined;

  const sorted = useMemo(() => {
    const normalizedQuery = q ? normalizeArabicText(q) : "";

    const filtered = allProperties.filter((p) => {
      if (area && area !== "all" && p.area !== area) return false;
      if (gender && gender !== "all" && p.gender !== gender) return false;
      if (type && type !== "all" && p.rental_type !== type) return false;

      if (price && price !== "all") {
        if (price === "under_1500" && p.price >= 1500) return false;
        if (price === "1500_2500" && (p.price < 1500 || p.price > 2500)) return false;
        if (price === "over_2500" && p.price <= 2500) return false;
      }

      if (normalizedQuery) {
        const targetText = normalizeArabicText(
          `${p.code} ${p.title} ${p.location_desc || ""} ${p.description || ""} ${p.area} ${(p.amenities || []).join(" ")}`
        );
        if (!targetText.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });

    return sortProperties(filtered, sort);
  }, [allProperties, area, gender, type, price, sort, q]);

  const sectionTitle =
    area === "al_masaeed"
      ? "سكنات جامعة سيناء — المساعيد"
      : area === "al_dahiya"
      ? "سكنات جامعة العريش — الضاحية"
      : "أحدث السكنات المعروضة بالعريش";

  const currentCount =
    area === "al_masaeed"
      ? masaeedCount
      : area === "al_dahiya"
      ? dahiyaCount
      : allProperties.length;

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <AreaCards
          currentArea={area}
          masaeedCount={masaeedCount}
          dahiyaCount={dahiyaCount}
        />

        <div className="max-w-5xl mx-auto mt-6">
          <PropertyFilters />
        </div>
      </div>

      {/* Main Listings Section */}
      <section
        id="browse-listings"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-[#0D3B4C]">
                {sectionTitle}
              </h2>
              <span className="bg-[#0F766E]/15 text-[#0F766E] text-xs font-bold px-2.5 py-1 rounded-full">
                {currentCount} سكن معروض
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              سكنات من الملاك مباشرة وعبر وسطاء عقاريين — بدون أي رسوم على الطالب
            </p>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="text-center py-16 space-y-3 bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <SearchIcon className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="text-base font-bold text-slate-800">
              لا توجد سكنات مطابقة للبحث حالياً
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              جرّب إزالة بعض الفلاتر أو تصفّح سكنات جامعة أخرى من الأعلى.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
