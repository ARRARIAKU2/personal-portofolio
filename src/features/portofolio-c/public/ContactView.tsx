"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuCircleCheck, LuClock, LuMail, LuMapPin, LuPhone, LuShieldCheck } from "react-icons/lu";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { sendContactMessage } from "@/stores/portofolio-c/actions";
import { BASE } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import { Emblem } from "@/components/portofolio-c/ui/art";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/portofolio-c/ui/form";
import { Callout, Card, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { Container, PageIntro } from "./common";

const SUBJEK = ["Informasi", "Pelatihan", "Webinar", "Pengaduan", "Lainnya"] as const;

/** Validation from FSD F-05. */
const schema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter.").max(100, "Nama maksimal 100 karakter."),
  email: z.string().trim().email("Format email tidak valid."),
  noHp: z
    .string()
    .trim()
    .refine((v) => v === "" || /^(\+62|08)\d{8,13}$/.test(v.replace(/[\s-]/g, "")), "No. HP 10–15 digit dengan awalan 08 atau +62."),
  subjek: z.enum(SUBJEK, { message: "Pilih subjek pesan." }),
  pesan: z.string().trim().min(10, "Pesan minimal 10 karakter.").max(2000, "Pesan maksimal 2.000 karakter."),
  captcha: z.literal(true, { message: "Centang verifikasi untuk melanjutkan." }),
});
type Values = z.input<typeof schema>;

function MockCaptcha({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  const [checking, setChecking] = useState(false);
  return (
    <div>
      <div className={cn("flex w-full max-w-xs items-center justify-between rounded-xl border bg-stone-50 px-3.5 py-3", error ? "border-rose-400" : "border-stone-300")}>
        <label className="flex cursor-pointer items-center gap-3 text-[14px] text-stone-800">
          <span className="relative grid size-6 place-items-center">
            {checking ? (
              <span className="size-5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" aria-hidden />
            ) : (
              <input
                type="checkbox"
                className="size-5 cursor-pointer accent-teal-700"
                checked={checked}
                onChange={(e) => {
                  if (!e.target.checked) return onChange(false);
                  setChecking(true);
                  setTimeout(() => {
                    setChecking(false);
                    onChange(true);
                  }, 700);
                }}
                aria-describedby="captcha-note"
              />
            )}
          </span>
          Saya bukan robot
        </label>
        <span className="flex flex-col items-center text-[9px] text-stone-400"><LuShieldCheck className="size-5" />captcha</span>
      </div>
      <p id="captcha-note" className={cn("mt-1.5 text-[12.5px]", error ? "text-rose-600" : "text-stone-500")}>{error ?? "Simulasi reCAPTCHA/hCaptcha untuk demo."}</p>
    </div>
  );
}

export function ContactView() {
  const s = usePortal();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { nama: "", email: "", noHp: "", subjek: undefined, pesan: "", captcha: false as unknown as true },
  });
  const pesan = watch("pesan") ?? "";
  const captcha = watch("captcha");

  if (!s) return <PageSkeleton />;
  const k = s.settings.kontak;

  const onSubmit = handleSubmit((v) => {
    const res = sendContactMessage({ nama: v.nama.trim(), email: v.email.trim(), noHp: v.noHp?.trim() || undefined, subjek: v.subjek, pesan: v.pesan.trim() });
    if (!res.ok) return setServerError(res.error);
    setServerError(undefined);
    setSent(true);
    reset();
  });

  return (
    <>
      <PageIntro kicker="Kontak" title="Hubungi kami" description="Ada pertanyaan seputar pelatihan, webinar, atau layanan lain? Kirim pesan, tim kami membalas lewat email." crumbs={[{ href: BASE, label: "Beranda" }, { label: "Kontak" }]} />
      <Container className="grid gap-10 py-10 md:py-14 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <Card className="overflow-hidden">
            {/* Map placeholder — the real portal embeds a map from the stored coordinates. */}
            <div className="relative aspect-[16/10] bg-[#e9efe9]" role="img" aria-label={`Peta lokasi kantor, koordinat ${k.koordinat}`}>
              <svg viewBox="0 0 320 200" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
                <path d="M0 140 C60 120 90 160 160 130 S260 90 320 110" stroke="#c9d8cf" strokeWidth="18" fill="none" />
                <path d="M110 0 L130 200" stroke="#fff" strokeWidth="9" />
                <path d="M0 70 L320 52" stroke="#fff" strokeWidth="7" />
                <path d="M220 0 L240 200" stroke="#fff" strokeWidth="5" />
                <rect x="140" y="80" width="60" height="38" rx="4" fill="#d7e3db" />
                <rect x="30" y="90" width="50" height="30" rx="4" fill="#d7e3db" />
                <rect x="250" y="130" width="50" height="40" rx="4" fill="#d7e3db" />
              </svg>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
                <div className="flex flex-col items-center">
                  <Emblem size={34} className="drop-shadow-md" />
                  <span className="-mt-0.5 size-3 rotate-45 bg-teal-800" />
                </div>
              </div>
              <span className="absolute bottom-2 right-2 rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10.5px] text-stone-600">{k.koordinat}</span>
            </div>
            <ul className="divide-y divide-stone-100 text-[14px]">
              <li className="flex gap-3 px-5 py-4"><LuMapPin className="mt-0.5 size-4 shrink-0 text-teal-700" /><span>{k.alamat}</span></li>
              <li className="flex gap-3 px-5 py-4"><LuPhone className="mt-0.5 size-4 shrink-0 text-teal-700" /><a href={`tel:${k.telepon.replace(/[^\d+]/g, "")}`} className="hover:text-teal-800">{k.telepon}</a></li>
              <li className="flex gap-3 px-5 py-4"><LuMail className="mt-0.5 size-4 shrink-0 text-teal-700" /><a href={`mailto:${k.email}`} className="break-all hover:text-teal-800">{k.email}</a></li>
              <li className="flex gap-3 px-5 py-4"><LuClock className="mt-0.5 size-4 shrink-0 text-teal-700" /><span>{k.jamLayanan}</span></li>
            </ul>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card className="p-5 md:p-8">
            {sent ? (
              <div className="py-10 text-center" role="status">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-50 text-2xl text-teal-700"><LuCircleCheck /></div>
                <p className="mt-4 text-lg font-semibold text-stone-900">Pesan terkirim. Kami membalas lewat email dalam 2 hari kerja.</p>
                <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>Kirim pesan lain</Button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="grid gap-5">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-stone-900">Kirim pesan</h2>
                  <p className="text-[13.5px] text-stone-500">Kolom bertanda * wajib diisi.</p>
                </div>
                {serverError && <Callout tone="rose">{serverError}</Callout>}
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Nama" required error={errors.nama?.message}>{(p) => <Input {...p} autoComplete="name" {...register("nama")} />}</Field>
                  <Field label="Email" required error={errors.email?.message}>{(p) => <Input {...p} type="email" autoComplete="email" {...register("email")} />}</Field>
                  <Field label="No. HP" hint="Opsional, awalan 08 atau +62" error={errors.noHp?.message}>{(p) => <Input {...p} type="tel" autoComplete="tel" {...register("noHp")} />}</Field>
                  <Field label="Subjek" required error={errors.subjek?.message}>
                    {(p) => (
                      <Select {...p} defaultValue="" {...register("subjek")}>
                        <option value="" disabled>Pilih subjek…</option>
                        {SUBJEK.map((x) => <option key={x} value={x}>{x}</option>)}
                      </Select>
                    )}
                  </Field>
                </div>
                <Field label="Pesan" required error={errors.pesan?.message} hint={`${pesan.length.toLocaleString("id-ID")} / 2.000 karakter`}>
                  {(p) => <Textarea {...p} rows={6} maxLength={2000} {...register("pesan")} />}
                </Field>
                <MockCaptcha checked={captcha === true} onChange={(v) => setValue("captcha", v as true, { shouldValidate: true })} error={errors.captcha?.message} />
                <div className="flex flex-col-reverse gap-3 border-t border-stone-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[12.5px] text-stone-500">Data Anda hanya dipakai untuk membalas pesan ini.</p>
                  <Button type="submit" size="lg" loading={isSubmitting}>Kirim pesan</Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </Container>
    </>
  );
}
