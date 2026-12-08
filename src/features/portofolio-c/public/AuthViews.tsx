"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuArrowLeft, LuEye, LuEyeOff, LuKeyRound, LuMailCheck, LuShieldCheck, LuUserRound } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { isStrongPassword } from "@/lib/portofolio-c/rules";
import { DEMO_ACCOUNTS, DEMO_TOTP } from "@/mocks/portofolio-c/seed";
import { cancelChallenge, login, logout, register, verify2fa, verifyEmail } from "@/stores/portofolio-c/actions";
import { BASE, currentUser, isAdmin } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Checkbox, Field, Input } from "@/components/portofolio-c/ui/form";
import { Badge, Callout, Card, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { Container } from "./common";

/** Only allow redirects back into the portal. */
function safeRedirect(raw: string | null): string | undefined {
  return raw && raw.startsWith(BASE) && !raw.startsWith("//") ? raw : undefined;
}

function AuthFrame({ title, description, children, aside }: { title: string; description?: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <Container className="py-10 md:py-16">
      <div className={cn("mx-auto grid gap-6", aside ? "max-w-5xl lg:grid-cols-[1fr_380px]" : "max-w-md")}>
        <Card className="p-6 md:p-9">
          <h1 className="text-[26px] font-bold tracking-tight text-stone-900">{title}</h1>
          {description && <p className="mt-1.5 text-[14px] text-stone-500">{description}</p>}
          <div className="mt-7">{children}</div>
        </Card>
        {aside}
      </div>
    </Container>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-stone-500 hover:bg-stone-100" aria-label={show ? "Sembunyikan password" : "Tampilkan password"}>
        {show ? <LuEyeOff className="size-4" /> : <LuEye className="size-4" />}
      </button>
    </div>
  );
}

// ================================================================== Login

export function LoginView() {
  const s = usePortal();
  const router = useRouter();
  const params = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<{ msg: string; code?: string }>();
  const [busy, setBusy] = useState(false);

  if (!s) return <PageSkeleton />;
  const user = currentUser(s);
  const challengeUser = s.challenge ? s.users.find((u) => u.id === s.challenge!.userId) : undefined;

  const go = (fallback: string, admin: boolean) => {
    // Admins only follow redirects into /admin, learners anywhere but /admin.
    const ok = redirect && (admin ? redirect.startsWith(`${BASE}/admin`) : !redirect.startsWith(`${BASE}/admin`));
    router.push(ok ? redirect! : fallback);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return setError({ msg: "Isi email/NIP dan password." });
    setBusy(true);
    const res = login(identifier, password);
    setBusy(false);
    if (!res.ok) return setError({ msg: res.error, code: res.code });
    setError(undefined);
    if (res.needs2fa) return setCode("");
    toast("Selamat datang kembali!");
    go(res.redirect, false);
  };

  const submit2fa = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = verify2fa(code);
    setBusy(false);
    if (!res.ok) return setError({ msg: res.error, code: res.code });
    setError(undefined);
    toast("Verifikasi 2FA berhasil.");
    go(res.redirect, true);
  };

  const demoPanel = (
    <aside className="space-y-4">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700">Akun demo</p>
          <Badge tone="amber">Demo</Badge>
        </div>
        <p className="mt-1 text-[13px] text-stone-500">Klik untuk mengisi otomatis.</p>
        <ul className="mt-4 space-y-2">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <button
                type="button"
                onClick={() => {
                  if (s.challenge) cancelChallenge();
                  setIdentifier(a.email);
                  setPassword(a.password);
                  setError(undefined);
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", a.role === "user" ? "bg-teal-50 text-teal-700" : "bg-violet-50 text-violet-700")}>
                  {a.role === "user" ? <LuUserRound className="size-4" /> : <LuShieldCheck className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-stone-900">{a.label}</span>
                  <span className="block truncate font-mono text-[11.5px] text-stone-500">{a.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-xl bg-stone-100 px-3 py-2.5 text-[12.5px] text-stone-600">
          <p className="flex items-center gap-1.5 font-semibold text-stone-800"><LuKeyRound className="size-3.5" /> Kode 2FA admin</p>
          <p className="mt-0.5">Gunakan <span className="font-mono font-semibold text-stone-900">{DEMO_TOTP}</span> sebagai kode authenticator.</p>
        </div>
      </Card>
      <p className="px-1 text-[12.5px] leading-relaxed text-stone-500">5 kali gagal (termasuk kode 2FA salah) mengunci akun selama {s.settings.keamanan.durasiKunciMenit} menit.</p>
    </aside>
  );

  if (user && !challengeUser) {
    const dash = isAdmin(user) ? `${BASE}/admin` : `${BASE}/dashboard`;
    const needs2fa = isAdmin(user) && !s.session?.twoFactorPassed;
    return (
      <AuthFrame title="Anda sudah masuk" description={`Masuk sebagai ${user.nama}.`}>
        {needs2fa && <Callout tone="amber" className="mb-4">Sesi admin belum lolos 2FA. Silakan keluar dan masuk ulang.</Callout>}
        <div className="flex flex-wrap gap-2">
          {!needs2fa && <ButtonLink href={redirect ?? dash}>Lanjutkan</ButtonLink>}
          <Button variant="secondary" onClick={() => logout()}>Keluar & ganti akun</Button>
        </div>
      </AuthFrame>
    );
  }

  if (challengeUser) {
    return (
      <AuthFrame title="Verifikasi dua langkah" description={`Masukkan kode 6 digit dari aplikasi authenticator untuk ${challengeUser.email}.`} aside={demoPanel}>
        <form onSubmit={submit2fa} className="grid gap-5" noValidate>
          {error && <Callout tone="rose">{error.msg}</Callout>}
          <Field label="Kode verifikasi" required hint="Atau gunakan salah satu kode cadangan Anda.">
            {(p) => (
              <Input
                {...p}
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\s/g, ""))}
                className="h-14 text-center font-mono text-[24px] tracking-[0.5em]"
                placeholder="••••••"
              />
            )}
          </Field>
          <Button type="submit" size="lg" loading={busy} disabled={code.length < 6}>Verifikasi</Button>
          <button type="button" onClick={() => { cancelChallenge(); setError(undefined); }} className="inline-flex items-center justify-center gap-1.5 text-[13.5px] font-semibold text-stone-500 hover:text-stone-800">
            <LuArrowLeft className="size-4" /> Kembali ke login
          </button>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Masuk" description={<>Belum punya akun? <Link href={`${BASE}/daftar`} className="font-semibold text-teal-700 hover:underline">Daftar gratis</Link></>} aside={demoPanel}>
      {redirect && <Callout tone="sky" className="mb-5">Masuk untuk melanjutkan ke halaman yang Anda tuju.</Callout>}
      <form onSubmit={submit} className="grid gap-5" noValidate>
        {error && (
          <Callout tone="rose">
            {error.msg}
            {error.code === "unverified" && <> <button type="button" className="font-semibold underline" onClick={() => toast("Link verifikasi dikirim ulang (demo).", "info")}>Kirim ulang link</button></>}
          </Callout>
        )}
        <Field label="Email atau NIP" required>
          {(p) => <Input {...p} autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="nama@instansi.go.id" />}
        </Field>
        <Field label="Password" required>
          {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <div className="-mt-2 text-right">
          <Link href={`${BASE}/lupa-password`} className="text-[13px] font-semibold text-teal-700 hover:underline">Lupa password?</Link>
        </div>
        <Button type="submit" size="lg" loading={busy}>Masuk</Button>
      </form>
    </AuthFrame>
  );
}

// =============================================================== Register

const PW_RULES = [
  { test: (p: string) => p.length >= 8, label: "Minimal 8 karakter" },
  { test: (p: string) => /[A-Z]/.test(p), label: "Huruf besar" },
  { test: (p: string) => /[a-z]/.test(p), label: "Huruf kecil" },
  { test: (p: string) => /\d/.test(p), label: "Angka" },
];

export function RegisterView() {
  const s = usePortal();
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string>();
  const [pending, setPending] = useState<{ userId: string; email: string }>();

  if (!s) return <PageSkeleton />;
  const reg = s.settings.registrasi;

  if (pending) {
    return (
      <AuthFrame title="Cek email Anda" description={<>Kami mengirim link verifikasi ke <b className="text-stone-800">{pending.email}</b>. Link berlaku 24 jam.</>}>
        <div className="flex flex-col items-center rounded-2xl bg-teal-50/60 px-6 py-8 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-white text-2xl text-teal-700 shadow-sm"><LuMailCheck /></span>
          <p className="mt-4 text-[14px] text-stone-600">Klik link di email untuk mengaktifkan akun. Setelah aktif, Anda bisa langsung belajar — data identitas diminta saat pertama kali mendaftar pelatihan atau webinar.</p>
        </div>
        <Callout tone="amber" className="mt-5" title="Mode demo">Tidak ada email yang benar-benar dikirim. Gunakan tombol di bawah untuk mensimulasikan klik link verifikasi.</Callout>
        <Button
          size="lg"
          className="mt-5 w-full"
          onClick={() => {
            const res = verifyEmail(pending.userId);
            if (!res.ok) return toast(res.error, "error");
            toast("Email terverifikasi. Akun Anda aktif.");
            router.push(`${BASE}/dashboard`);
          }}
        >
          Buka link verifikasi (demo)
        </Button>
      </AuthFrame>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (nama.trim().length < 3 || nama.trim().length > 100) errs.nama = "Nama 3–100 karakter.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Format email tidak valid.";
    if (!isStrongPassword(password)) errs.password = "Password belum memenuhi syarat.";
    if (!agree) errs.agree = "Setujui syarat & kebijakan privasi untuk melanjutkan.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = register({ nama, email, password });
    if (!res.ok) return setServerError(res.error);
    setServerError(undefined);
    setPending({ userId: res.userId, email: email.trim().toLowerCase() });
  };

  return (
    <AuthFrame title="Buat akun" description={<>Sudah punya akun? <Link href={`${BASE}/masuk`} className="font-semibold text-teal-700 hover:underline">Masuk</Link></>}>
      {!reg.buka ? (
        <Callout tone="amber" title="Registrasi sedang ditutup">Silakan coba lagi nanti atau hubungi kami lewat halaman Kontak.</Callout>
      ) : (
        <form onSubmit={submit} className="grid gap-5" noValidate>
          {serverError && <Callout tone="rose">{serverError}</Callout>}
          <Field label="Nama lengkap" required hint="Ditulis persis seperti yang akan tercetak di sertifikat." error={errors.nama}>
            {(p) => <Input {...p} autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} />}
          </Field>
          <Field label="Email" required error={errors.email} hint={reg.domainDiizinkan.length ? `Hanya domain: ${reg.domainDiizinkan.join(", ")}` : undefined}>
            {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Field label="Password" required error={errors.password}>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <ul className="-mt-2 grid grid-cols-2 gap-1.5 text-[12.5px]" aria-label="Syarat password">
            {PW_RULES.map((r) => {
              const ok = r.test(password);
              return (
                <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-teal-700" : "text-stone-400")}>
                  <span className={cn("grid size-3.5 place-items-center rounded-full text-[9px] text-white", ok ? "bg-teal-600" : "bg-stone-300")} aria-hidden>✓</span>
                  {r.label}
                  <span className="sr-only">{ok ? "terpenuhi" : "belum terpenuhi"}</span>
                </li>
              );
            })}
          </ul>
          <div>
            <Checkbox
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              label={<>Saya menyetujui <a href="#" className="font-semibold text-teal-700 underline">syarat penggunaan</a> dan <a href="#" className="font-semibold text-teal-700 underline">kebijakan privasi</a> sesuai UU No. 27/2022.</>}
            />
            {errors.agree && <p className="mt-1.5 text-[12.5px] text-rose-600">{errors.agree}</p>}
          </div>
          <Button type="submit" size="lg">Daftar</Button>
          <p className="text-center text-[12.5px] text-stone-500">Langkah 1 dari 2 · NIP dan instansi diminta saat Anda pertama kali mendaftar pelatihan.</p>
        </form>
      )}
    </AuthFrame>
  );
}

// ========================================================= Forgot password

export function ForgotPasswordView() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <AuthFrame title="Lupa password" description="Masukkan email akun Anda. Kami kirim link untuk membuat password baru.">
      {sent ? (
        <div role="status">
          <Callout tone="teal" icon={<LuMailCheck />} title="Periksa email Anda">
            Jika email tersebut terdaftar, kami telah mengirim link reset password. Link berlaku 1 jam dan hanya bisa dipakai sekali.
          </Callout>
          <ButtonLink href={`${BASE}/masuk`} variant="secondary" className="mt-5 w-full">Kembali ke login</ButtonLink>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.trim()) return;
            // Same response whether or not the account exists (no account enumeration).
            setSent(true);
          }}
          className="grid gap-5"
        >
          <Field label="Email" required>
            {(p) => <Input {...p} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Button type="submit" size="lg">Kirim link reset</Button>
          <Link href={`${BASE}/masuk`} className="inline-flex items-center justify-center gap-1.5 text-[13.5px] font-semibold text-stone-500 hover:text-stone-800">
            <LuArrowLeft className="size-4" /> Kembali ke login
          </Link>
        </form>
      )}
    </AuthFrame>
  );
}
