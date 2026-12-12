import Link from "next/link";
import {
  MessageSquare,
  CheckCircle2,
  Camera,
  MapPin,
  Bed,
  Wallet,
  Building2,
  ChevronLeft,
  AlertCircle,
} from "lucide-react";
import { buildOwnerWhatsAppUrl, getWhatsAppNumber } from "@/lib/utils";

export default function ListYourPropertyPage() {
  const whatsappNumber = getWhatsAppNumber();
  const whatsappUrl = buildOwnerWhatsAppUrl(whatsappNumber);

  return (
    <div className="min-h-screen bg-[#FBF9F5] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs sm:text-sm text-stone-500 font-medium">
          <Link href="/" className="hover:text-[#0369A1] transition-colors">
            الرئيسية
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span className="text-stone-900 font-bold">اعرض سكنك عبر واتساب</span>
        </nav>

        {/* Main Header Card */}
        <section className="rounded-2xl border border-[#EBE6DC] bg-white p-6 sm:p-8 shadow-2xs space-y-5 text-right">
          <div className="inline-flex items-center gap-2 rounded-lg bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-bold text-[#0369A1]">
            <Building2 className="h-4 w-4" />
            لأصحاب العقارات والوسطاء العقاريين في العريش
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-stone-900 leading-snug">
              اعرض سكنك لطلاب العريش مباشرة عبر واتساب
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-2xl">
              بنرحب بأصحاب الشقق مباشرة وبإخواننا الوسطاء العقاريين في المساعيد والضاحية.
              ابعت بيانات السكن والصور على واتساب إدارة المنصة، وإحنا هنراجعه وننشره للطلاب فوراً.
            </p>
          </div>

          {/* Transparent Success Fee Highlight */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-black text-[#166534]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>نظام واضح وبسيط: النشر مجاني، والرسوم عند التسكين فقط</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
              • المنصة مجانية تماماً للطالب بدون أي رسوم أو عمولات.
              <br />• رسوم المنصة ثابتة{" "}
              <strong className="text-stone-900">500 جنيه فقط</strong> على مقدم السكن
              (المالك أو الوسيط) بعد إتمام الإيجار الفعلي بنجاح، بغض النظر عن قيمة الإيجار أو مدة العقد.
            </p>
          </div>

          {/* Direct WhatsApp CTA */}
          <div className="pt-2">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white px-7 py-3.5 text-sm sm:text-base font-extrabold shadow-xs transition-all cursor-pointer"
              >
                <MessageSquare className="h-5 w-5" />
                <span>تواصل مع الإدارة لعرض سكنك على واتساب</span>
              </a>
            ) : (
              <div className="inline-flex w-full sm:w-auto items-center gap-2.5 rounded-xl border border-[#EBE6DC] bg-[#FAF7F0] text-stone-500 px-5 py-3.5 text-xs sm:text-sm font-bold">
                <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
                <span>
                  رقم واتساب الإدارة غير متاح حالياً، يرجى المحاولة لاحقاً.
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Simple Checklist of What to Send */}
        <section className="rounded-2xl border border-[#EBE6DC] bg-white p-6 sm:p-8 shadow-2xs space-y-5 text-right">
          <div className="border-b border-[#EBE6DC] pb-4 space-y-1">
            <h2 className="text-base sm:text-lg font-black text-stone-900">
              إيه اللي تبعته على الواتساب عشان سكنك ينزل بسرعة؟
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              تقدر تكتبهم في رسالة بسيطة أو تبعتهم في فويس نوت سريع مع الصور:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#EBE6DC] bg-[#FAF7F0] p-4 flex items-start gap-3">
              <MapPin className="h-5 w-5 text-[#0369A1] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                  المنطقة والموقع
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  المساعيد (قرب جامعة سيناء) أو الضاحية (قرب جامعة العريش)، ووصف الشارع أو لوكيشن.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EBE6DC] bg-[#FAF7F0] p-4 flex items-start gap-3">
              <Bed className="h-5 w-5 text-[#0369A1] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                  الفئة ونظام التأجير
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  شباب ولا طالبات؟ والتأجير بالسرير ولا بالغرفة ولا شقة كاملة، وكام مكان فاضي.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EBE6DC] bg-[#FAF7F0] p-4 flex items-start gap-3">
              <Wallet className="h-5 w-5 text-[#0369A1] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                  الإيجار والمرافق
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  السعر الشهري، شامل الفواتير ولا لأ، التأمين إن وجد، والدور والمرافق (واي فاي، تكييف، سخان...).
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EBE6DC] bg-[#FAF7F0] p-4 flex items-start gap-3">
              <Camera className="h-5 w-5 text-[#0369A1] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                  الصور الحقيقية وصفتك
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  صور واضحة للسكن (لحد 10 صور أو فيديو قصير)، وهل حضرتك المالك مباشرة أم وسيط عقاري.
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-stone-500 pt-1">
            ملاحظة: رقم تليفونك بيُحفظ لدى الإدارة فقط لتنسيق المعاينة ولا يظهر للطلاب على الموقع.
          </p>
        </section>
      </div>
    </div>
  );
}
