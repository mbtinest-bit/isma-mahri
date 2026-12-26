"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TabsShell } from "@/components/tabs-shell";
import { Choice, Field, YesNo, inputClass } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { signedUrlMap } from "@/lib/photos";
import { resizeImage } from "@/lib/image";
import { MARITAL_LABELS, errMsg } from "@/lib/format";

const SKIN = ["أبيض", "حنطي", "أسمر فاتح", "أسمر", "أسمر داكن"];
const EDUCATION = ["ثانوي أو أقل", "دبلوم", "بكالوريوس", "ماجستير", "دكتوراه"];

interface Form {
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

interface Hobby {
  id: number;
  name_ar: string;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-[#141419] border border-zinc-800 rounded-2xl p-4 space-y-4">
      <h2 className="font-bold text-purple-300">{title}</h2>
      {children}
    </section>
  );
}

function MyProfile() {
  const { supabase, userId, gender } = useApp();
  const isFemale = gender === "female";

  const [f, setF] = useState<Form | null>(null);
  const [hobbies, setHobbies] = useState<Hobby[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setF((cur) => (cur ? { ...cur, [key]: value } : cur));
    setSaved(false);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const [pRes, cRes, hRes, mRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).single(),
        supabase.from("marriage_conditions").select("body").eq("profile_id", userId).order("position"),
        supabase.from("hobbies").select("id, name_ar").order("id"),
        supabase.from("profile_hobbies").select("hobby_id").eq("profile_id", userId),
      ]);
      if (!active) return;
      if (pRes.error || !pRes.data) {
        setError("تعذر تحميل ملفك، حدّث الصفحة.");
        return;
      }
      const p = pRes.data;
      setF({
        display_name: p.display_name ?? "",
        age: p.age != null ? String(p.age) : "",
        mahr: p.mahr != null ? String(Number(p.mahr)) : "",
        bio: p.bio ?? "",
        conditions: (cRes.data ?? []).map((c: { body: string }) => c.body),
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
      setHobbies(hRes.data ?? []);
      setPicked((mRes.data ?? []).map((r: { hobby_id: number }) => r.hobby_id));
      setExistingPhoto(p.photo_path ?? null);
      if (p.photo_path) {
        const map = await signedUrlMap(supabase, [p.photo_path]);
        if (active) setPhotoUrl(map[p.photo_path] ?? null);
      }
    })();
    return () => {
      active = false;
    };
  }, [supabase, userId]);

  if (!f) {
    return <p className="text-center text-sm text-zinc-500 py-10">{error || "جاري التحميل..."}</p>;
  }

  const maritalOptions = Object.entries(MARITAL_LABELS[gender]).map(([v, l]) => ({ v, l }));

  function validate(form: Form): string {
    const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
    const text = (v: string, min: number) => v.trim().length >= min;
    const age = num(form.age);
    if (!text(form.display_name, 2)) return "اكتب اسمك (حرفان على الأقل).";
    if (!Number.isInteger(age) || age < 18 || age > 80) return "العمر يجب أن يكون بين 18 و80 سنة.";
    if (isFemale) {
      const m = num(form.mahr);
      if (!Number.isFinite(m) || m < 0 || m > 10000000) return "اكتب المهر كرقم صحيح بالريال.";
      if (!form.veil) return "اختر حجاب أو نقاب.";
    }
    if (form.bio.trim().length < 10) return "النبذة يجب أن تكون 10 أحرف على الأقل.";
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
    if (!form.sect) return "اختر المذهب.";
    if (!form.wedding_type) return "اختر نوع حفل الزواج.";
    if (!form.education) return "اختر مستوى التعليم.";
    if (form.employed === null) return "حدّد حالتك الوظيفية.";
    if (form.employed && !text(form.job_title, 2)) return "اكتب وظيفتك.";
    if (!text(form.city, 2)) return "اكتب مدينتك الحالية.";
    if (form.can_relocate === null) return "حدّد هل تستطيع الانتقال لمدينة أخرى.";
    if (picked.length < 10) return `اختر 10 هوايات على الأقل (اخترت ${picked.length}).`;
    return "";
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
      if (photoUrl && photoBlob) URL.revokeObjectURL(photoUrl);
      setPhotoBlob(blob);
      setPhotoUrl(URL.createObjectURL(blob));
      setSaved(false);
    } catch {
      setError("تعذر قراءة هذه الصورة، جرّب صورة بصيغة JPG أو PNG.");
    }
  }

  async function save() {
    if (!f) return;
    setError("");
    setSaved(false);
    const problem = validate(f);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      let photoPath = existingPhoto;
      if (photoBlob) {
        const newPath = `${userId}/avatar-${Date.now()}.jpg`;
        const up = await supabase.storage
          .from("photos")
          .upload(newPath, photoBlob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw up.error;
        if (existingPhoto) await supabase.storage.from("photos").remove([existingPhoto]);
        photoPath = newPath;
      }

      const upd = await supabase
        .from("profiles")
        .update({
          display_name: f.display_name.trim(),
          age: Number(f.age),
          bio: f.bio.trim(),
          mahr: isFemale ? Number(f.mahr) : null,
          veil: isFemale ? f.veil : null,
          father_nationality: f.father_nationality.trim(),
          mother_nationality: f.mother_nationality.trim(),
          marital_status: f.marital_status,
          children_count: Number(f.children_count),
          height_cm: Number(f.height_cm),
          weight_kg: Number(f.weight_kg),
          skin_color: f.skin_color,
          smoker: f.smoker,
          chronic_illness: f.chronic_illness,
          chronic_illness_details: f.chronic_illness ? f.chronic_illness_details.trim() : null,
          sect: f.sect,
          wedding_type: f.wedding_type,
          education: f.education,
          employed: f.employed,
          job_title: f.employed ? f.job_title.trim() : null,
          city: f.city.trim(),
          can_relocate: f.can_relocate,
          photo_path: photoPath,
        })
        .eq("id", userId);
      if (upd.error) throw upd.error;

      if (isFemale) {
        const conds = f.conditions.map((c) => c.trim()).filter(Boolean);
        const del = await supabase.from("marriage_conditions").delete().eq("profile_id", userId);
        if (del.error) throw del.error;
        if (conds.length > 0) {
          const ins = await supabase
            .from("marriage_conditions")
            .insert(conds.map((body, i) => ({ profile_id: userId, position: i, body })));
          if (ins.error) throw ins.error;
        }
      }

      const delH = await supabase.from("profile_hobbies").delete().eq("profile_id", userId);
      if (delH.error) throw delH.error;
      const insH = await supabase
        .from("profile_hobbies")
        .insert(picked.map((hobby_id) => ({ profile_id: userId, hobby_id })));
      if (insH.error) throw insH.error;

      setExistingPhoto(photoPath);
      setPhotoBlob(null);
      setSaved(true);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 space-y-4">
      <Section title="الصورة">
        <label className="block cursor-pointer text-center">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onPickPhoto(e.target.files?.[0])} />
          <div className="mx-auto w-40 h-40 rounded-2xl border-2 border-dashed border-purple-500/60 flex items-center justify-center overflow-hidden bg-[#0f0f13]">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="صورتك" className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm text-purple-300">اختر صورة</span>
            )}
          </div>
          <span className="text-xs text-purple-300 mt-2 inline-block">اضغط لتغيير الصورة</span>
        </label>
      </Section>

      <Section title="معلوماتك">
        <Field label="الجنس">
          <p className="text-sm text-zinc-300 bg-[#0f0f13] border border-zinc-700 rounded-xl p-3">
            {isFemale ? "أنثى" : "ذكر"} <span className="text-xs text-zinc-500">(مقفل ولا يمكن تغييره)</span>
          </p>
        </Field>
        <Field label="الاسم الظاهر للآخرين">
          <input className={inputClass} value={f.display_name} maxLength={40} onChange={(e) => set("display_name", e.target.value)} />
        </Field>
        <Field label="العمر">
          <input className={inputClass} type="number" inputMode="numeric" value={f.age} onChange={(e) => set("age", e.target.value)} />
        </Field>
        <Field label="نبذة عنك" hint="من 10 إلى 900 حرف">
          <textarea
            className={`${inputClass} resize-none`}
            rows={5}
            maxLength={900}
            value={f.bio}
            onChange={(e) => set("bio", e.target.value)}
          />
          <p className="text-xs text-zinc-500">{f.bio.length} / 900</p>
        </Field>
        <p className="text-xs text-zinc-500">نمط شخصيتك مخفي عن الجميع ولا يمكن تعديله.</p>
      </Section>

      {isFemale && (
        <Section title="المهر والشروط">
          <Field label="المهر (بالريال السعودي)">
            <input className={inputClass} type="number" inputMode="numeric" min={0} value={f.mahr} onChange={(e) => set("mahr", e.target.value)} />
          </Field>
          <Field label="شروطك في الزواج">
            <div className="space-y-2">
              {f.conditions.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className={inputClass}
                    value={c}
                    maxLength={300}
                    placeholder={`الشرط ${i + 1}`}
                    onChange={(e) => set("conditions", f.conditions.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                  <button
                    type="button"
                    aria-label="حذف الشرط"
                    onClick={() => set("conditions", f.conditions.filter((_, j) => j !== i))}
                    className="px-3 rounded-xl border border-zinc-700 text-zinc-400 hover:border-red-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              ))}
              {f.conditions.length < 20 && (
                <button
                  type="button"
                  onClick={() => set("conditions", [...f.conditions, ""])}
                  className="w-full py-2 rounded-xl border border-dashed border-purple-500/60 text-purple-300 text-sm hover:bg-purple-950/30"
                >
                  + إضافة شرط
                </button>
              )}
            </div>
          </Field>
        </Section>
      )}

      <Section title="المواصفات">
        <Field label="جنسية الأب">
          <input className={inputClass} value={f.father_nationality} maxLength={40} onChange={(e) => set("father_nationality", e.target.value)} />
        </Field>
        <Field label="جنسية الأم">
          <input className={inputClass} value={f.mother_nationality} maxLength={40} onChange={(e) => set("mother_nationality", e.target.value)} />
        </Field>
        <Field label="الحالة الاجتماعية">
          <Choice value={f.marital_status} options={maritalOptions} onChange={(v) => set("marital_status", v)} />
        </Field>
        <Field label="عدد الأولاد">
          <select className={inputClass} value={f.children_count} onChange={(e) => set("children_count", e.target.value)}>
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
            <input className={inputClass} type="number" inputMode="numeric" value={f.height_cm} onChange={(e) => set("height_cm", e.target.value)} />
          </Field>
          <Field label="الوزن (كجم)">
            <input className={inputClass} type="number" inputMode="numeric" value={f.weight_kg} onChange={(e) => set("weight_kg", e.target.value)} />
          </Field>
        </div>
        <Field label="لون البشرة">
          <Choice value={f.skin_color} options={SKIN.map((s) => ({ v: s, l: s }))} onChange={(v) => set("skin_color", v)} />
        </Field>
        <Field label="التدخين">
          <YesNo value={f.smoker} onChange={(v) => set("smoker", v)} yes="أدخّن" no="لا أدخّن" />
        </Field>
        <Field label="هل تعاني من مرض مزمن؟">
          <YesNo value={f.chronic_illness} onChange={(v) => set("chronic_illness", v)} />
          {f.chronic_illness && (
            <input
              className={`${inputClass} mt-2`}
              placeholder="اذكر المرض"
              maxLength={300}
              value={f.chronic_illness_details}
              onChange={(e) => set("chronic_illness_details", e.target.value)}
            />
          )}
        </Field>
      </Section>

      <Section title="حياتك وزواجك">
        <Field label="المذهب">
          <Choice
            value={f.sect}
            options={[
              { v: "sunni", l: "سني" },
              { v: "shia", l: "شيعي" },
            ]}
            onChange={(v) => set("sect", v)}
          />
        </Field>
        <Field label="نوع حفل الزواج">
          <Choice
            value={f.wedding_type}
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
              value={f.veil}
              options={[
                { v: "hijab", l: "حجاب" },
                { v: "niqab", l: "نقاب" },
              ]}
              onChange={(v) => set("veil", v)}
            />
          </Field>
        )}
        <Field label="التعليم">
          <Choice value={f.education} options={EDUCATION.map((e) => ({ v: e, l: e }))} onChange={(v) => set("education", v)} />
        </Field>
        <Field label="العمل">
          <YesNo value={f.employed} onChange={(v) => set("employed", v)} yes="أعمل" no="عاطل عن العمل" />
          {f.employed && (
            <input
              className={`${inputClass} mt-2`}
              placeholder="وظيفتك"
              maxLength={80}
              value={f.job_title}
              onChange={(e) => set("job_title", e.target.value)}
            />
          )}
        </Field>
        <Field label="مدينتك الحالية">
          <input className={inputClass} value={f.city} maxLength={60} onChange={(e) => set("city", e.target.value)} />
        </Field>
        <Field label="هل تستطيع الانتقال لمدينة أخرى؟">
          <YesNo value={f.can_relocate} onChange={(v) => set("can_relocate", v)} />
        </Field>
      </Section>

      <Section title="الهوايات">
        <p className={`text-sm font-bold ${picked.length >= 10 ? "text-emerald-400" : "text-amber-400"}`}>
          {picked.length} / 10 على الأقل
        </p>
        <div className="flex flex-wrap gap-2">
          {hobbies.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                setPicked((cur) => (cur.includes(h.id) ? cur.filter((x) => x !== h.id) : [...cur, h.id]));
                setSaved(false);
              }}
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
      </Section>

      <div className="sticky bottom-[76px] z-10 space-y-2">
        {error && (
          <p className="text-sm text-red-300 bg-red-950/90 border border-red-800 rounded-lg p-2 text-center">{error}</p>
        )}
        {saved && (
          <p className="text-sm text-emerald-300 bg-emerald-950/90 border border-emerald-800 rounded-lg p-2 text-center">
            تم حفظ التعديلات ✓
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full py-3.5 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500 shadow-lg"
        >
          {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
        </button>
      </div>
    </div>
  );
}

export default function MePage() {
  return (
    <TabsShell active="me">
      <MyProfile />
    </TabsShell>
  );
}
