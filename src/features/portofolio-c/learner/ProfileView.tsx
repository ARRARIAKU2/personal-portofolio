"use client";
import { useState } from "react";
import { LuCamera, LuFileDown, LuHistory, LuKeyRound, LuShieldCheck, LuTrash2, LuTriangleAlert } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Avatar, Badge, Callout, Card, CardHeader, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { CompleteProfileModal } from "@/features/portofolio-c/shared/CompleteProfileModal";
import { fmtDateTime, fmtShortDate } from "@/lib/portofolio-c/format";
import { maskId } from "@/lib/portofolio-c/rules";
import { changePassword, exportMyData, requestAccountDeletion, updateProfile } from "@/stores/portofolio-c/actions";
import { instansiName } from "@/stores/portofolio-c/selectors";
import { getState } from "@/stores/portofolio-c/store";

export function ProfileView() {
  const { s, user } = useApp();
  const [nama, setNama] = useState(user.nama);
  const [noHp, setNoHp] = useState(user.noHp ?? "");
  const [jabatan, setJabatan] = useState(user.jabatan ?? "");
  const [instansiId, setInstansiId] = useState(user.instansiId ?? "");
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwErr, setPwErr] = useState<string>();
  const [delOpen, setDelOpen] = useState(false);
  const [delPw, setDelPw] = useState("");
  const [delReason, setDelReason] = useState("");
  const [delErr, setDelErr] = useState<string>();
  const [profileOpen, setProfileOpen] = useState(false);

  const nameChanged = nama.trim() !== user.nama;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({ nama, noHp: noHp || undefined, jabatan: jabatan || undefined, instansiId: instansiId || undefined });
    if (!res.ok) return toast(res.error, "error");
    toast("Profil tersimpan.");
  };

  const download = () => {
    const data = exportMyData(getState());
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pribadi-${user.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Data pribadi diunduh (JSON).");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profil akun" description="Data ini dipakai untuk sertifikat dan rekap JP Anda." />

      {!user.profilLengkapAt && (
        <Callout tone="amber" title="Profil belum lengkap">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Kategori peserta, NIP (ASN), instansi, dan no. HP wajib sebelum enroll atau daftar webinar.</span>
            <Button size="sm" variant="accent" onClick={() => setProfileOpen(true)}>Lengkapi profil</Button>
          </div>
        </Callout>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Data diri" />
          <form onSubmit={save} className="grid gap-4 p-5">
            <div className="flex items-center gap-4">
              <Avatar name={nama || user.nama} size={64} />
              <div>
                <Button size="sm" variant="secondary" onClick={() => toast("Unggah foto (JPG/PNG/WEBP ≤ 2 MB) tidak tersedia di demo.", "info")}><LuCamera className="size-3.5" /> Ganti foto</Button>
                <p className="mt-1 text-[12px] text-stone-500">JPG, PNG, atau WEBP maksimal 2 MB.</p>
              </div>
            </div>
            <Field label="Nama lengkap" required hint={nameChanged ? undefined : "Dipakai di sertifikat."}>
              {(p) => <Input {...p} value={nama} onChange={(e) => setNama(e.target.value)} maxLength={100} />}
            </Field>
            {nameChanged && <Callout tone="amber" icon={<LuTriangleAlert />}>Nama ini dipakai untuk sertifikat berikutnya. Sertifikat yang sudah terbit tidak berubah.</Callout>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" hint="Ganti email memerlukan verifikasi ke alamat baru.">
                {(p) => <Input {...p} value={user.email} disabled />}
              </Field>
              <Field label="NIP" hint="Hanya bisa diubah admin.">
                {(p) => <Input {...p} value={user.nip ? maskId(user.nip) : user.kategori === "non_asn" ? "Non-ASN" : "—"} disabled className="font-mono" />}
              </Field>
              <Field label="No. HP">
                {(p) => <Input {...p} type="tel" value={noHp} onChange={(e) => setNoHp(e.target.value)} />}
              </Field>
              <Field label="Jabatan">
                {(p) => <Input {...p} value={jabatan} onChange={(e) => setJabatan(e.target.value)} />}
              </Field>
            </div>
            <Field label="Instansi / unit kerja">
              {(p) => (
                <Select {...p} value={instansiId} onChange={(e) => setInstansiId(e.target.value)}>
                  <option value="">—</option>
                  {s.instansi.map((i) => <option key={i.id} value={i.id}>{i.nama}</option>)}
                </Select>
              )}
            </Field>
            <div><Button type="submit">Simpan perubahan</Button></div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-[13px] text-stone-500">Akun</p>
            <p className="mt-1 font-semibold text-stone-900">{user.kategori === "asn" ? "ASN" : user.kategori === "non_asn" ? "Non-ASN" : "Kategori belum diisi"}</p>
            <p className="text-[13px] text-stone-600">{instansiName(s, user.instansiId)}</p>
            <p className="mt-2 text-[12.5px] text-stone-500">Terdaftar sejak {fmtShortDate(user.createdAt)}</p>
          </Card>
          <Card>
            <CardHeader title="Notifikasi" />
            <div className="p-5 pt-3">
              <Toggle checked={user.notifEmailOpsional} onChange={(v) => { updateProfile({ nama: user.nama, notifEmailOpsional: v }); toast(v ? "Email opsional diaktifkan." : "Email opsional dimatikan."); }} label="Email opsional" description="Mis. info kursus baru. Email penting (sertifikat, pengingat) tetap dikirim." />
              <p className="mt-3 text-[12px] text-stone-400">Notifikasi WhatsApp menyusul di v1.5.</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={<span className="flex items-center gap-2"><LuKeyRound className="text-teal-700" /> Ganti password</span>} />
          <form
            className="grid gap-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const res = changePassword(oldPw, newPw);
              if (!res.ok) return setPwErr(res.error);
              setPwErr(undefined);
              setOldPw("");
              setNewPw("");
              toast("Password diganti.");
            }}
          >
            {pwErr && <Callout tone="rose">{pwErr}</Callout>}
            <Field label="Password lama" required>{(p) => <Input {...p} type="password" autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />}</Field>
            <Field label="Password baru" required hint="Min. 8 karakter, huruf besar, huruf kecil, dan angka.">{(p) => <Input {...p} type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />}</Field>
            <div><Button type="submit" variant="secondary" disabled={!oldPw || !newPw}>Ganti password</Button></div>
          </form>
        </Card>

        <Card>
          <CardHeader title={<span className="flex items-center gap-2"><LuHistory className="text-teal-700" /> Riwayat login</span>} description="10 terakhir · IP termasking" />
          <ul className="divide-y divide-stone-100 p-5 pt-2">
            {user.loginHistory.length === 0 && <li className="py-4 text-sm text-stone-500">Belum ada riwayat.</li>}
            {user.loginHistory.slice(0, 10).map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                <span className="text-stone-800">{l.perangkat}{i === 0 && <Badge tone="teal" className="ml-2">Sesi ini</Badge>}</span>
                <span className="text-right text-stone-500">{fmtDateTime(l.at)}<span className="block font-mono text-[11.5px]">{l.ip}</span></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title={<span className="flex items-center gap-2"><LuShieldCheck className="text-teal-700" /> Data pribadi (UU PDP)</span>} description="Hak Anda sebagai subjek data." />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div className="rounded-xl border border-stone-200 p-4">
            <p className="font-semibold text-stone-900">Unduh data saya</p>
            <p className="mt-1 text-[13px] text-stone-500">Profil, enrollment, webinar, sertifikat, dan aktivitas belajar dalam format JSON.</p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={download}><LuFileDown className="size-3.5" /> Unduh JSON</Button>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
            <p className="font-semibold text-stone-900">Hapus akun</p>
            {user.deletionRequest?.status === "pending" ? (
              <>
                <p className="mt-1 text-[13px] text-stone-600">Permintaan dikirim {fmtShortDate(user.deletionRequest.at)} dan menunggu persetujuan admin.</p>
                <Badge tone="amber" className="mt-3">Menunggu diproses</Badge>
              </>
            ) : (
              <>
                <p className="mt-1 text-[13px] text-stone-600">Email, no. HP, NIP, foto, dan riwayat login dihapus. Snapshot sertifikat tetap disimpan agar verifikasi tetap berjalan.</p>
                {user.deletionRequest?.status === "rejected" && <p className="mt-1 text-[12.5px] text-rose-700">Permintaan sebelumnya ditolak: {user.deletionRequest.alasanTolak}</p>}
                <Button size="sm" variant="danger" className="mt-3" onClick={() => setDelOpen(true)}><LuTrash2 className="size-3.5" /> Ajukan hapus akun</Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <Modal
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title="Ajukan hapus akun"
        description="Setelah disetujui admin, akun dianonimisasi dan dinonaktifkan permanen."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDelOpen(false)}>Batal</Button>
            <Button
              variant="danger"
              disabled={!delPw}
              onClick={() => {
                const res = requestAccountDeletion(delPw, delReason.trim() || undefined);
                if (!res.ok) return setDelErr(res.error);
                setDelOpen(false);
                setDelPw("");
                toast("Permintaan hapus akun terkirim.", "info");
              }}
            >
              Kirim permintaan
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          {delErr && <Callout tone="rose">{delErr}</Callout>}
          <Field label="Konfirmasi password" required>{(p) => <Input {...p} type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} data-autofocus />}</Field>
          <Field label="Alasan" hint="Opsional">{(p) => <Textarea {...p} className="min-h-20" value={delReason} onChange={(e) => setDelReason(e.target.value)} />}</Field>
        </div>
      </Modal>
      <CompleteProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} onDone={() => { setProfileOpen(false); toast("Profil lengkap."); }} />
    </div>
  );
}
