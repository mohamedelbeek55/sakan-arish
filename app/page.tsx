import { Suspense } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  MessageSquare,
  Footprints,
  Plus,
  Search as SearchIcon,
  GraduationCap,
  Landmark,
} from "lucide-react";
import PropertyCard, { type Property } from "@/components/property/PropertyCard";
import HomeListingsClient from "@/components/home/HomeListingsClient";
import { getPublicPropertyListings } from "@/lib/properties-store";
import { sortProperties } from "@/lib/utils";

export const revalidate = 300;

function DefaultListingsFallback({
  allProperties,
  masaeedCount,
  dahiyaCount,
}: {
  allProperties: Property[];
  masaeedCount: number;
  dahiyaCount: number;
}) {
  const defaultSorted = sortProperties(allProperties, "newest");

  return (
    <>
      {/* Static campus selector links shown in initial HTML before hydration */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div id="universities" className="max-w-3xl mx-auto my-4 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/?area=al_masaeed#browse-listings"
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 bg-white text-right"
            >
              <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 text-[#0D3B4C]">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-[#0D3B4C]">
                  جامعة سيناء — فرع العريش
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  حي المساعيد • شارع البحر • {masaeedCount} سكن متاح
                </p>
              </div>
            </Link>

            <Link
              href="/?area=al_dahiya#browse-listings"
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 bg-white text-right"
            >
              <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 text-[#0D3B4C]">
                <Landmark className="h-7 w-7" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-[#0D3B4C]">
                  جامعة العريش — الضاحية
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  حي الضاحية • وسط البلد • {dahiyaCount} سكن متاح
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Real unfiltered listings rendered in initial static HTML */}
      <section
        id="browse-listings"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-[#0D3B4C]">
                أحدث السكنات المعروضة بالعريش
              </h2>
              <span className="bg-[#0F766E]/15 text-[#0F766E] text-xs font-bold px-2.5 py-1 rounded-full">
                {defaultSorted.length} سكن معروض
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              سكنات من الملاك مباشرة وعبر وسطاء عقاريين — بدون أي رسوم على الطالب
            </p>
          </div>
        </div>

        {defaultSorted.length === 0 ? (
          <div className="text-center py-16 space-y-3 bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <SearchIcon className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="text-base font-bold text-slate-800">
              لا توجد سكنات معروضة حالياً
            </h3>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {defaultSorted.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default async function HomePage() {
  const allProperties = await getPublicPropertyListings();
  const masaeedCount = allProperties.filter((p) => p.area === "al_masaeed").length;
  const dahiyaCount = allProperties.filter((p) => p.area === "al_dahiya").length;

  return (
    <div className="min-h-screen space-y-12 pb-16">
      {/* Hero section rendered outside Suspense so h1 and intro are always in initial static HTML */}
      <section className="relative bg-gradient-to-b from-[#F1F5F9] to-[#F8FAFC] pt-12 lg:pt-16 pb-14 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F766E]/10 text-[#0F766E] text-xs font-bold shadow-2xs">
              <span>مجاني تماماً للطلاب • عروض من الملاك والوسطاء بشفافية</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0D3B4C] tracking-tight leading-tight">
              سكنك الجامعي المثالي في العريش بضغطة زر
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              اكتشف وقارن الشقق والغرف المتاحة بالقرب من جامعة سيناء (المساعيد) وجامعة العريش (الضاحية)، وتواصل عبر واتساب مع إدارة المنصة لتأكيد التوفر وتنسيق المعاينة.
            </p>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <DefaultListingsFallback
            allProperties={allProperties}
            masaeedCount={masaeedCount}
            dahiyaCount={dahiyaCount}
          />
        }
      >
        <HomeListingsClient
          allProperties={allProperties}
          masaeedCount={masaeedCount}
          dahiyaCount={dahiyaCount}
        />
      </Suspense>

      {/* Why Choose Platform Section */}
      <section id="how-it-works" className="py-14 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#0D3B4C]">
              لماذا يختار طلاب العريش منصتنا؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              صممت المنصة لرفع عناء البحث والتفاوض عن كاهل الطلاب وأولياء الأمور مع بداية كل عام دراسي.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#F8FAFC] p-6 rounded-2xl border border-slate-200 shadow-xs text-right space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#0F766E]/15 text-[#0F766E] flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#0D3B4C]">
                شفافية كاملة ومجانية للطالب
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                نوضح مصدر كل سكن (من المالك مباشرة أو عبر وسيط عقاري)، والمنصة مجانية تماماً للطلاب بدون أي رسوم.
              </p>
            </div>

            <div className="bg-[#F8FAFC] p-6 rounded-2xl border border-slate-200 shadow-xs text-right space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#0D3B4C]">
                تنسيق سريع عبر إدارة المنصة
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                تواصل عبر واتساب مع إدارة المنصة للاستفسار عن التوفر الحالي، التفاصيل الدقيقة، وتحديد موعد المعاينة.
              </p>
            </div>

            <div className="bg-[#F8FAFC] p-6 rounded-2xl border border-slate-200 shadow-xs text-right space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#D97706]/15 text-[#D97706] flex items-center justify-center">
                <Footprints className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#0D3B4C]">
                بيانات واضحة للمسافة والمواصفات
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                قارن بسهولة بين الأسعار والمرافق والمسافة إلى جامعة سيناء (المساعيد) وجامعة العريش (الضاحية) متى توفرت.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Provider CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0D3B4C] text-white rounded-3xl p-8 sm:p-12 shadow-md flex flex-col lg:flex-row items-center justify-between gap-8 text-right">
          <div className="space-y-3 max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#0F766E] text-white text-xs font-bold">
              لأصحاب العقارات والوسطاء في العريش
            </span>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight">
              عندك شقة أو غرف طلابية للإيجار؟
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              ابعت تفاصيل السكن والصور عبر واتساب وهننشره لطلاب العريش مجاناً. رسوم المنصة ثابتة 500 ج.م على مقدم السكن فقط بعد إتمام التعاقد بنجاح.
            </p>
          </div>

          <div className="shrink-0 w-full sm:w-auto">
            <Link
              href="/list-your-property"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-[#0D3B4C] hover:bg-slate-100 font-extrabold text-sm sm:text-base transition-all shadow-md"
            >
              <Plus className="h-5 w-5" />
              اعرض سكنك عبر واتساب
            </Link>
          </div>
        </div>
      </section>

      {/* Short About Section */}
      <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center space-y-2 shadow-xs">
          <h3 className="font-bold text-[#0D3B4C] text-sm sm:text-base">عن المنصة</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl mx-auto">
            منصة مستقلة لخدمة طلاب جامعة سيناء وجامعة العريش بمحافظة شمال سيناء. نعرض السكن المتاح من الملاك مباشرة والوسطاء العقاريين بشفافية كاملة، والتواصل مجاني للطلاب بدون أي رسوم من المنصة.
          </p>
        </div>
      </section>
    </div>
  );
}
