import { useEffect, useState } from "react";
import { Send, CheckCircle2, RotateCcw, AlertCircle, Wrench, MessageCircle } from "lucide-react";

const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxG6ySGNg1hNw3fjQleIoUmKLGnQjYnzeXRImprGFxKBuXdYRy_yhK_Lc5DJINnNJ8gtg/exec";

const DEPARTMENTS = [
  "الطوارئ",
  "الرعاية",
  "العمليات",
  "الداخلي",
  "عيادة 1",
  "عيادة 2",
  "عيادة 3 + وحدة الإنبدي",
  "عيادة 4",
  "الاستقبال والممرات",
  "الخدمات والمبنى",
  "المعمل",
  "الأشعة",
  "الصيدلية",
  "أخرى"
];

const MAINTENANCE_TYPES = ["طبي", "غير طبي"];

const PRIORITIES = [
  { value: "عادي", label: "عادي" },
  { value: "عاجل", label: "عاجل" },
  { value: "طارئ", label: "طارئ" }
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function generateRequestId() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `REQ-${y}${m}${d}-${rand}`;
}

export default function App() {
  const [date, setDate] = useState(todayISO());
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [customDepartment, setCustomDepartment] = useState("");
  const [maintenanceType, setMaintenanceType] = useState("طبي");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("عادي");
  const [reporterName, setReporterName] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  useEffect(() => {
    if (!submittedId || !whatsappUrl) return;
    const timer = setTimeout(() => {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }, 2000);
    return () => clearTimeout(timer);
  }, [submittedId, whatsappUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const finalDept =
      department === "أخرى" && customDepartment.trim()
        ? customDepartment.trim()
        : department;

    if (!date || !finalDept || !description.trim() || !reporterName.trim()) {
      setError("يرجى استكمال جميع الحقول المطلوبة.");
      return;
    }

    const requestId = generateRequestId();
    const faultText = description.trim();

    const payload = {
      action: "upsert",
      date,
      dept: finalDept,
      type: maintenanceType,
      desc: faultText,
      title: faultText,
      description: faultText,
      priority,
      receiver: reporterName.trim(),
      status: "مفتوح",
      ticket: {
        id: requestId,
        createdAt: date,
        date,
        dept: finalDept,
        department: finalDept,
        type: maintenanceType,
        maintenanceType,
        desc: faultText,
        title: faultText,
        description: faultText,
        priority,
        receiver: reporterName.trim(),
        reportedBy: reporterName.trim(),
        status: "مفتوح"
      }
    };

    setSubmitting(true);
    try {
      const res = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`فشل الإرسال (${res.status})`);
      }

      const waText = [
        "🛠️ *طلب صيانة جديد - مستشفى كيور*",
        `رقم البلاغ: ${requestId}`,
        `التاريخ: ${date}`,
        `القسم: ${finalDept}`,
        `نوع الصيانة: ${maintenanceType}`,
        `درجة الأولوية: ${priority}`,
        `وصف العطل: ${faultText}`,
        `اسم المبلّغ: ${reporterName.trim()}`
      ].join("\n");

      setWhatsappUrl(`https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`);
      setSubmittedId(requestId);
    } catch (err) {
      setError(
        err instanceof Error
          ? `تعذر إرسال الطلب: ${err.message}`
          : "حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مرة أخرى."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedId("");
    setWhatsappUrl("");
    setDate(todayISO());
    setDepartment(DEPARTMENTS[0]);
    setCustomDepartment("");
    setMaintenanceType("طبي");
    setDescription("");
    setPriority("عادي");
    setReporterName("");
    setError("");
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              طلب صيانة - مستشفى كيور
            </h1>
            <p className="text-xs text-slate-500">
              نموذج إرسال بلاغ صيانة مخصص لأقسام المستشفى
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="max-w-lg mx-auto">
          {submittedId ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-bold text-slate-900">
                  تم إرسال طلب الصيانة بنجاح
                </h2>
                <p className="text-sm text-slate-600">
                  تم تسجيل البلاغ وإحالته إلى قسم الصيانة للمتابعة.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 py-3 px-4">
                <div className="text-xs text-slate-500 mb-1">رقم البلاغ</div>
                <div className="text-lg font-bold text-emerald-700 tracking-wide" dir="ltr">
                  {submittedId}
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>إرسال نسخة إلى جروب الواتساب</span>
                </a>

                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إرسال طلب صيانة آخر</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"
            >
              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 text-xs sm:text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  1. التاريخ *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  2. القسم *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {department === "أخرى" && (
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    اسم القسم (اختياري)
                  </label>
                  <input
                    type="text"
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    placeholder="اكتب اسم القسم..."
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  3. نوع الصيانة *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MAINTENANCE_TYPES.map((t) => {
                    const active = maintenanceType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setMaintenanceType(t)}
                        className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                          active
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  4. وصف العطل *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اكتب تفاصيل العطل أو المشكلة..."
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  5. درجة الأولوية *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PRIORITIES.map((p) => {
                    const active = priority === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setPriority(p.value)}
                        className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                          active
                            ? p.value === "طارئ"
                              ? "bg-rose-600 border-rose-600 text-white"
                              : p.value === "عاجل"
                              ? "bg-amber-500 border-amber-500 text-white"
                              : "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                  6. اسم المبلّغ *
                </label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="اسم الموظف أو المشرف المبلّغ"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? "جارٍ الإرسال..." : "إرسال طلب الصيانة"}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
