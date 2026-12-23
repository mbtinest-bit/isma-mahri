"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { routeForStep } from "@/lib/onboarding";
import { resizeImage } from "@/lib/image";

type Gender = "male" | "female";
type Screen = "who" | "about" | "details1" | "details2" | "hobbies" | "photo";

const SCREENS: Screen[] = ["who", "about", "details1", "details2", "hobbies", "photo"];
const TITLES: Record<Screen, string> = {
  who: "من أنت؟",
  about: "نبذة عنك",
  details1: "مواصفاتك",
  details2: "حياتك وزواجك",
  hobbies: "هواياتك",
  photo: "صورتك",
};

// ترتيب الخطوات في قاعدة البيانات، حتى لا نرجّع المستخدم للخلف إذا عدّل صفحة سابقة
const STEP_RANK: Record<string, number> = { basics: 1, specs: 2, hobbies: 3, photo: 4, done: 5 };

const SKIN = ["أبيض", "حنطي", "أسمر فاتح", "أسمر", "أسمر داكن"];
const EDUCATION = ["ثانوي أو أقل", "دبلوم", "بكالوريوس", "ماجستير", "دكتوراه"];
const MARITAL_FEMALE = [
  { v: "single", l: "عزباء" },
  { v: "divorced", l: "منفصلة" },
  { v: "widowed", l: "أرملة" },
];
const MARITAL_MALE = [
  { v: "single", l: "أعزب" },
  { v: "divorced", l: "منفصل" },
  { v: "widowed", l: "أرمل" },
  { v: "married", l: "متزوج (معدّد)" },
];

interface Form {
  gender: Gender | null;
  display_name: string;
  age: string;
  mahr: string;
  bio: string;
  conditions: string[];
  father_nationality: string;
  mother_nationality: string;
  marital_status: string;
  children_count: string;
  height_cm: string;
  weight_kg: string;
  skin_color: string;
  smoker: boolean | null;
  chronic_illness: boolean | null;
  chronic_illness_details: string;
  sect: string;
  wedding_type: string;
  veil: string;
  education: string;
  employed: boolean | null;
  job_title: string;
  city: string;
  can_relocate: boolean | null;
}

const EMPTY: Form = {
  gender: null,
  display_name: "",
  age: "",
  mahr: "",
  bio: "",
  conditions: [],
  father_nationality: "",
  mother_nationality: "",
  marital_status: "",
  children_count: "",
  height_cm: "",
  weight_kg: "",
  skin_color: "",
  smoker: null,
  chronic_illness: null,
  chronic_illness_details: "",
  sect: "",
  wedding_type: "",
  veil: "",
  education: "",
  employed: null,
  job_title: "",
  city: "",
  can_relocate: null,
};

interface Hobby {
  id: number;
  name_ar: string;
}

const inputClass =
  "w-full rounded-xl bg-[#0f0f13] border border-zinc-700 focus:border-purple-500 focus:outline-none p-3 text-sm text-white placeholder:text-zinc-600";

function errMsg(e: unknown): string {
  if (typeof e === "object" && e !== null && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "حدث خطأ، حاول مرة أخرى.";
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm text-zinc-300">{label}</label>
      {children}
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

function Choice({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { v: string; l: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`px-4 py-2 rounded-xl border text-sm transition ${
            value === o.v
              ? "border-purple-500 bg-purple-950/50 text-white"
              : "border-zinc-700 bg-[#0f0f13] text-zinc-300 hover:border-purple-500"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

function YesNo({
  value,
  onChange,
  yes = "نعم",
  no = "لا",
}: {
  value: boolean | null;
  onChange: (v: boolean) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <Choice
      value={value === null ? "" : value ? "y" : "n"}
      options={[
        { v: "y", l: yes },
        { v: "n", l: no },
      ]}
      onChange={(v) => onChange(v === "y")}
    />
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [uid, setUid] = useState("");
  const [currentStep, setCurrentStep] = useState("basics");
  const [screen, setScreen] = useState<Screen>("who");
  const [form, setForm] = useState<Form>(EMPTY);
  const [genderLocked, setGenderLocked] = useState(false);
  const [confirmGender, setConfirmGender] = useState(false);
  const [hobbies, setHobbies] = useState<Hobby[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          router.replace("/");
          return;
        }

        const [profileRes, condRes, hobbyRes, mineRes] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).single(),
          supabase.from("marriage_conditions").select("body").eq("profile_id", user.id).order("position"),
          supabase.from("hobbies").select("id, name_ar").order("id"),
          supabase.from("profile_hobbies").select("hobby_id").eq("profile_id", user.id),
        ]);
        if (!active) return;
        if (profileRes.error || !profileRes.data) throw profileRes.error ?? new Error("no profile");
        if (hobbyRes.error) throw hobbyRes.error;

        const p = profileRes.data;
        if (!(p.onboarding_step in STEP_RANK)) {
          router.replace(routeForStep(p.onboarding_step));
          return;
        }
        if (p.onboarding_step === "done") {
          router.replace("/app");
          return;
        }

        setUid(user.id);
        setCurrentStep(p.onboarding_step);
        setGenderLocked(!!p.gender);
        setForm({
          gender: p.gender ?? null,
          display_name: p.display_name ?? "",
          age: p.age != null ? String(p.age) : "",
          mahr: p.mahr != null ? String(Number(p.mahr)) : "",
          bio: p.bio ?? "",
          conditions: (condRes.data ?? []).map((c: { body: string }) => c.body),
          father_nationality: p.father_nationality ?? "",
          mother_nationality: p.mother_nationality ?? "",
          marital_status: p.marital_status ?? "",
          children_count: p.children_count != null ? String(p.children_count) : "",
          height_cm: p.height_cm != null ? String(p.height_cm) : "",
          weight_kg: p.weight_kg != null ? String(p.weight_kg) : "",
          skin_color: p.skin_color ?? "",
          smoker: p.smoker ?? null,
          chronic_illness: p.chronic_illness ?? null,
          chronic_illness_details: p.chronic_illness_details ?? "",
          sect: p.sect ?? "",
          wedding_type: p.wedding_type ?? "",
          veil: p.veil ?? "",
          education: p.education ?? "",
          employed: p.employed ?? null,
          job_title: p.job_title ?? "",
          city: p.city ?? "",
          can_relocate: p.can_relocate ?? null,
        });
        setHobbies(hobbyRes.data ?? []);
        setPicked((mineRes.data ?? []).map((r: { hobby_id: number }) => r.hobby_id));
        setExistingPhoto(p.photo_path ?? null);

        const start: Record<string, Screen> = {
          basics: p.gender ? "about" : "who",
          specs: "details1",
          hobbies: "hobbies",
          photo: "photo",
        };
        setScreen(start[p.onboarding_step] ?? "who");
        setReady(true);
      } catch (e) {
        if (active) setLoadError(errMsg(e) || "تعذر تحميل بياناتك، حدّث الصفحة.");
      }
    })();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  const isFemale = form.gender === "female";
  const idx = SCREENS.indexOf(screen);

  function validate(s: Screen): string {
    const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
    const text = (v: string, min: number) => v.trim().length >= min;

    if (s === "who") {
      if (!form.gender) return "اختر جنسك.";
      if (!genderLocked && !confirmGender) return "أكّد أنك فهمت أن الجنس لا يمكن تغييره بعد الحفظ.";
      if (!text(form.display_name, 2)) return "اكتب اسمك (حرفان على الأقل).";
      const age = num(form.age);
      if (!Number.isInteger(age) || age < 18 || age > 80) return "العمر يجب أن يكون بين 18 و80 سنة.";
    }

    if (s === "about") {
      if (isFemale) {
        const m = num(form.mahr);
        if (!Number.isFinite(m) || m < 0 || m > 10000000) return "اكتب المهر كرقم صحيح بالريال.";
      }
      if (form.bio.trim().length < 10) return "النبذة يجب أن تكون 10 أحرف على الأقل.";
      if (form.bio.length > 900) return "النبذة لا تزيد عن 900 حرف.";
    }

    if (s === "details1") {
      if (!text(form.father_nationality, 2)) return "اكتب جنسية الأب.";
      if (!text(form.mother_nationality, 2)) return "اكتب جنسية الأم.";
      if (!form.marital_status) return "اختر حالتك الاجتماعية.";
      if (form.children_count === "") return "اختر عدد الأولاد.";
      const h = num(form.height_cm);
      if (!Number.isInteger(h) || h < 120 || h > 230) return "الطول بالسنتيمتر بين 120 و230.";
      const w = num(form.weight_kg);
      if (!Number.isInteger(w) || w < 30 || w > 250) return "الوزن بالكيلو بين 30 و250.";
      if (!form.skin_color) return "اختر لون البشرة.";
      if (form.smoker === null) return "حدّد هل تدخّن.";
      if (form.chronic_illness === null) return "حدّد هل تعاني من مرض مزمن.";
      if (form.chronic_illness && !text(form.chronic_illness_details, 2)) return "اذكر المرض المزمن.";
    }

    if (s === "details2") {
      if (!form.sect) return "اختر المذهب.";
      if (!form.wedding_type) return "اختر نوع حفل الزواج.";
      if (isFemale && !form.veil) return "اختر حجاب أو نقاب.";
      if (!form.education) return "اختر مستوى التعليم.";
      if (form.employed === null) return "حدّد حالتك الوظيفية.";
      if (form.employed && !text(form.job_title, 2)) return "اكتب وظيفتك.";
      if (!text(form.city, 2)) return "اكتب مدينتك الحالية.";
      if (form.can_relocate === null) return "حدّد هل تستطيع الانتقال لمدينة أخرى.";
    }

    if (s === "hobbies") {
      if (picked.length < 10) return `اختر 10 هوايات على الأقل (اخترت ${picked.length}).`;
    }

    if (s === "photo") {
      if (!photoBlob && !existingPhoto) return "اختر صورة تعبّر عنك، وهي إجبارية.";
    }
    return "";
  }

  function stepToWrite(target: string) {
    return (STEP_RANK[target] ?? 0) > (STEP_RANK[currentStep] ?? 0) ? target : currentStep;
  }

  async function updateProfile(values: Record<string, unknown>) {
    const { error: e } = await supabase.from("profiles").update(values).eq("id", uid);
    if (e) throw e;
  }

  async function save(s: Screen) {
    if (s === "who") {
      await updateProfile({
        gender: form.gender,
        display_name: form.display_name.trim(),
        age: Number(form.age),
      });
      setGenderLocked(true);
      setScreen("about");
    }

    if (s === "about") {
      if (isFemale) {
        const conds = form.conditions.map((c) => c.trim()).filter(Boolean);
        const del = await supabase.from("marriage_conditions").delete().eq("profile_id", uid);
        if (del.error) throw del.error;
        if (conds.length > 0) {
          const ins = await supabase
            .from("marriage_conditions")
            .insert(conds.map((body, i) => ({ profile_id: uid, position: i, body })));
          if (ins.error) throw ins.error;
        }
      }
      const step = stepToWrite("specs");
      await updateProfile({
        bio: form.bio.trim(),
        mahr: isFemale ? Number(form.mahr) : null,
        onboarding_step: step,
      });
      setCurrentStep(step);
      setScreen("details1");
    }

    if (s === "details1") {
      await updateProfile({
        father_nationality: form.father_nationality.trim(),
        mother_nationality: form.mother_nationality.trim(),
        marital_status: form.marital_status,
        children_count: Number(form.children_count),
        height_cm: Number(form.height_cm),
        weight_kg: Number(form.weight_kg),
        skin_color: form.skin_color,
        smoker: form.smoker,
        chronic_illness: form.chronic_illness,
        chronic_illness_details: form.chronic_illness ? form.chronic_illness_details.trim() : null,
      });
      setScreen("details2");
    }

    if (s === "details2") {
      const step = stepToWrite("hobbies");
      await updateProfile({
        sect: form.sect,
        wedding_type: form.wedding_type,
        veil: isFemale ? form.veil : null,
        education: form.education,
        employed: form.employed,
        job_title: form.employed ? form.job_title.trim() : null,
        city: form.city.trim(),
        can_relocate: form.can_relocate,
        onboarding_step: step,
      });
      setCurrentStep(step);
      setScreen("hobbies");
    }

    if (s === "hobbies") {
      const del = await supabase.from("profile_hobbies").delete().eq("profile_id", uid);
      if (del.error) throw del.error;
      const ins = await supabase
        .from("profile_hobbies")
        .insert(picked.map((hobby_id) => ({ profile_id: uid, hobby_id })));
      if (ins.error) throw ins.error;
      const step = stepToWrite("photo");
      await updateProfile({ onboarding_step: step });
      setCurrentStep(step);
      setScreen("photo");
    }

    if (s === "photo") {
      let path = existingPhoto;
      if (photoBlob) {
        const newPath = `${uid}/avatar-${Date.now()}.jpg`;
        const up = await supabase.storage
          .from("photos")
          .upload(newPath, photoBlob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw up.error;
        if (existingPhoto) await supabase.storage.from("photos").remove([existingPhoto]);
        path = newPath;
      }
      await updateProfile({ photo_path: path, onboarding_step: "done" });
      router.push("/app");
    }
  }

  async function next() {
    setError("");
    const problem = validate(screen);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      await save(screen);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  function back() {
    setError("");
    if (idx > 0) setScreen(SCREENS[idx - 1]);
  }

  async function onPickPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("اختر ملف صورة فقط.");
      return;
    }
    try {
      const blob = await resizeImage(file);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoBlob(blob);
      setPhotoPreview(URL.createObjectURL(blob));
    } catch {
      setError("تعذر قراءة هذه الصورة، جرّب صورة بصيغة JPG أو PNG.");
    }
  }

  function togglePick(id: number) {
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  const shell = "min-h-screen bg-[#0b0b0e] text-white flex items-start sm:items-center justify-center p-4";

  if (!ready) {
    return (
      <main dir="rtl" className={shell}>
        <p className="text-sm text-zinc-400 mt-20">{loadError || "جاري التحميل..."}</p>
      </main>
    );
  }

  const maritalOptions = isFemale ? MARITAL_FEMALE : MARITAL_MALE;

  return (
    <main dir="rtl" className={shell}>
      <div className="w-full max-w-xl bg-[#141419] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 my-4">
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>
              {TITLES[screen]} ({idx + 1} من {SCREENS.length})
            </span>
            <span>تقدر تعدّل كل هذا لاحقاً من ملفك</span>
          </div>
          <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-purple-500 transition-all" style={{ width: `${((idx + 1) / SCREENS.length) * 100}%` }} />
          </div>
        </div>

        {screen === "who" && (
          <div className="space-y-5">
            <Field label="الجنس">
              {genderLocked ? (
                <p className="text-sm text-zinc-300 bg-[#0f0f13] border border-zinc-700 rounded-xl p-3">
                  {form.gender === "female" ? "أنثى" : "ذكر"} <span className="text-xs text-zinc-500">(لا يمكن تغييره)</span>
                </p>
              ) : (
                <>
                  <Choice
                    value={form.gender ?? ""}
                    options={[
                      { v: "male", l: "ذكر" },
                      { v: "female", l: "أنثى" },
                    ]}
                    onChange={(v) => set("gender", v as Gender)}
                  />
                  <label className="flex items-start gap-3 cursor-pointer select-none bg-amber-950/30 border border-amber-500/40 rounded-xl p-3">
                    <input
                      type="checkbox"
                      checked={confirmGender}
                      onChange={(e) => setConfirmGender(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-purple-600"
                    />
                    <span className="text-xs text-amber-100/90 leading-relaxed">
                      أفهم أن الجنس <b>لا يمكن تغييره أبداً</b> بعد الحفظ.
                    </span>
                  </label>
                </>
              )}
            </Field>
            <Field label="الاسم الذي سيظهر للآخرين" hint="اسمك الأول أو اسم مستعار مناسب">
              <input
                className={inputClass}
                value={form.display_name}
                maxLength={40}
                onChange={(e) => set("display_name", e.target.value)}
              />
            </Field>
            <Field label="العمر">
              <input
                className={inputClass}
                type="number"
                inputMode="numeric"
                min={18}
                max={80}
                value={form.age}
                onChange={(e) => set("age", e.target.value)}
              />
            </Field>
          </div>
        )}

        {screen === "about" && (
          <div className="space-y-5">
            {isFemale && (
              <Field label="المهر الذي تطلبينه (بالريال السعودي)">
                <input
                  className={inputClass}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.mahr}
                  onChange={(e) => set("mahr", e.target.value)}
                />
              </Field>
            )}
            <Field label="نبذة تعريفية عنك" hint="من 10 إلى 900 حرف">
              <textarea
                className={`${inputClass} resize-none`}
                rows={6}
                maxLength={900}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
              />
              <p className={`text-xs ${form.bio.trim().length < 10 ? "text-amber-400" : "text-zinc-500"}`}>
                {form.bio.length} / 900
              </p>
            </Field>
            {isFemale && (
              <Field label="شروطك في الزواج" hint="اختياري. أضيفي ما تشائين من الشروط، شرطاً في كل خانة.">
                <div className="space-y-2">
                  {form.conditions.map((c, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        className={inputClass}
                        value={c}
                        maxLength={300}
                        placeholder={`الشرط ${i + 1}`}
                        onChange={(e) =>
                          set(
                            "conditions",
                            form.conditions.map((x, j) => (j === i ? e.target.value : x))
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            "conditions",
                            form.conditions.filter((_, j) => j !== i)
                          )
                        }
                        className="px-3 rounded-xl border border-zinc-700 text-zinc-400 hover:border-red-500 hover:text-red-400"
                        aria-label="حذف الشرط"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {form.conditions.length < 20 && (
                    <button
                      type="button"
                      onClick={() => set("conditions", [...form.conditions, ""])}
                      className="w-full py-2 rounded-xl border border-dashed border-purple-500/60 text-purple-300 text-sm hover:bg-purple-950/30"
                    >
                      + إضافة شرط
                    </button>
                  )}
                </div>
              </Field>
            )}
          </div>
        )}

        {screen === "details1" && (
          <div className="space-y-5">
            <Field label="جنسية الأب">
              <input
                className={inputClass}
                value={form.father_nationality}
                maxLength={40}
                onChange={(e) => set("father_nationality", e.target.value)}
              />
            </Field>
            <Field label="جنسية الأم">
              <input
                className={inputClass}
                value={form.mother_nationality}
                maxLength={40}
                onChange={(e) => set("mother_nationality", e.target.value)}
              />
            </Field>
            <Field label="الحالة الاجتماعية">
              <Choice value={form.marital_status} options={maritalOptions} onChange={(v) => set("marital_status", v)} />
            </Field>
            <Field label="عدد الأولاد">
              <select
                className={inputClass}
                value={form.children_count}
                onChange={(e) => set("children_count", e.target.value)}
              >
                <option value="">اختر</option>
                {Array.from({ length: 11 }, (_, n) => (
                  <option key={n} value={n}>
                    {n === 10 ? "10 أو أكثر" : n}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الطول (سم)">
                <input
                  className={inputClass}
                  type="number"
                  inputMode="numeric"
                  value={form.height_cm}
                  onChange={(e) => set("height_cm", e.target.value)}
                />
              </Field>
              <Field label="الوزن (كجم)">
                <input
                  className={inputClass}
                  type="number"
                  inputMode="numeric"
                  value={form.weight_kg}
                  onChange={(e) => set("weight_kg", e.target.value)}
                />
              </Field>
            </div>
            <Field label="لون البشرة">
              <Choice
                value={form.skin_color}
                options={SKIN.map((s) => ({ v: s, l: s }))}
                onChange={(v) => set("skin_color", v)}
              />
            </Field>
            <Field label="التدخين">
              <YesNo value={form.smoker} onChange={(v) => set("smoker", v)} yes="أدخّن" no="لا أدخّن" />
            </Field>
            <Field label="هل تعاني من مرض مزمن؟">
              <YesNo value={form.chronic_illness} onChange={(v) => set("chronic_illness", v)} />
              {form.chronic_illness && (
                <input
                  className={`${inputClass} mt-2`}
                  placeholder="اذكر المرض"
                  maxLength={300}
                  value={form.chronic_illness_details}
                  onChange={(e) => set("chronic_illness_details", e.target.value)}
                />
              )}
            </Field>
          </div>
        )}

        {screen === "details2" && (
          <div className="space-y-5">
            <Field label="المذهب">
              <Choice
                value={form.sect}
                options={[
                  { v: "sunni", l: "سني" },
                  { v: "shia", l: "شيعي" },
                ]}
                onChange={(v) => set("sect", v)}
              />
            </Field>
            <Field label="نوع حفل الزواج">
              <Choice
                value={form.wedding_type}
                options={[
                  { v: "simple", l: "مختصر" },
                  { v: "grand", l: "كبير" },
                ]}
                onChange={(v) => set("wedding_type", v)}
              />
            </Field>
            {isFemale && (
              <Field label="الحجاب">
                <Choice
                  value={form.veil}
                  options={[
                    { v: "hijab", l: "حجاب" },
                    { v: "niqab", l: "نقاب" },
                  ]}
                  onChange={(v) => set("veil", v)}
                />
              </Field>
            )}
            <Field label="التعليم">
              <Choice
                value={form.education}
                options={EDUCATION.map((e) => ({ v: e, l: e }))}
                onChange={(v) => set("education", v)}
              />
            </Field>
            <Field label="العمل">
              <YesNo value={form.employed} onChange={(v) => set("employed", v)} yes="أعمل" no="عاطل عن العمل" />
              {form.employed && (
                <input
                  className={`${inputClass} mt-2`}
                  placeholder="وظيفتك"
                  maxLength={80}
                  value={form.job_title}
                  onChange={(e) => set("job_title", e.target.value)}
                />
              )}
            </Field>
            <Field label="مدينتك الحالية">
              <input
                className={inputClass}
                value={form.city}
                maxLength={60}
                onChange={(e) => set("city", e.target.value)}
              />
            </Field>
            <Field label="هل تستطيع الانتقال لمدينة أخرى؟">
              <YesNo value={form.can_relocate} onChange={(v) => set("can_relocate", v)} />
            </Field>
          </div>
        )}

        {screen === "hobbies" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-zinc-300">اختر 10 هوايات على الأقل</p>
              <span className={`text-sm font-bold ${picked.length >= 10 ? "text-emerald-400" : "text-amber-400"}`}>
                {picked.length} / 10
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {hobbies.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => togglePick(h.id)}
                  className={`px-3 py-2 rounded-xl border text-sm transition ${
                    picked.includes(h.id)
                      ? "border-purple-500 bg-purple-950/50 text-white"
                      : "border-zinc-700 bg-[#0f0f13] text-zinc-300 hover:border-purple-500"
                  }`}
                >
                  {h.name_ar}
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === "photo" && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-zinc-300">اختر صورة تعبّر عنك من الاستديو (إجباري)</p>
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickPhoto(e.target.files?.[0])}
              />
              <div className="mx-auto w-48 h-48 rounded-2xl border-2 border-dashed border-purple-500/60 flex items-center justify-center overflow-hidden bg-[#0f0f13] hover:bg-purple-950/20">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoPreview} alt="معاينة الصورة" className="w-full h-full object-cover" />
                ) : existingPhoto ? (
                  <span className="text-xs text-emerald-400 px-3">✓ تم رفع صورة سابقاً، اضغط لتغييرها</span>
                ) : (
                  <span className="text-sm text-purple-300 px-3">اضغط لاختيار صورة</span>
                )}
              </div>
            </label>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-lg p-2 text-center">{error}</p>
        )}

        <div className="flex gap-3">
          {idx > 0 && (
            <button
              type="button"
              onClick={back}
              disabled={saving}
              className="px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300 hover:border-purple-500 disabled:opacity-40"
            >
              السابق
            </button>
          )}
          <button
            type="button"
            onClick={next}
            disabled={saving}
            className="flex-1 py-3 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500 transition"
          >
            {saving ? "جاري الحفظ..." : screen === "photo" ? "إنهاء وفتح التطبيق" : "التالي"}
          </button>
        </div>
      </div>
    </main>
  );
}
