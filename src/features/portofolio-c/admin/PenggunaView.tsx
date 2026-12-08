"use client";
// F-19 Manajemen pengguna.
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LuEye, LuKeyRound, LuPencil, LuShieldOff, LuTrash2, LuUpload, LuUserCheck, LuUserPlus, LuUserX } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Avatar, Badge, Callout, Card, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { relativeTime } from "@/lib/portofolio-c/format";
import { maskEmail, maskId } from "@/lib/portofolio-c/rules";
import {
  createUser,
  deleteUser,
  editUser,
  hasLearningActivity,
  importUsers,
  parseUserImport,
  processDeletion,
  reset2fa,
  resetPassword,
  setUserActive,
  viewNik,
  type ImportRow,
  type UserInput,
} from "@/stores/portofolio-c/actions-admin";
import { ROLE_LABEL } from "@/features/portofolio-c/shared/nav";
import { instansiName } from "@/stores/portofolio-c/selectors";
import type { Role, User } from "@/types/portofolio-c";
import { UserDetailDrawer } from "./UserDetailDrawer";
import { ConfirmDialog, done, EmptyRow, isSuper, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th } from "./ui";

const USER_STATUS = {
  active: { label: "Aktif", tone: "emerald" as const },
  inactive: { label: "Nonaktif", tone: "neutral" as const },
  unverified: { label: "Belum verifikasi", tone: "amber" as const },
  anonymized: { label: "Dianonimkan", tone: "stone" as const },
};

const PAGE = 25;

export function PenggunaView() {
  const { s, user: admin } = useApp();
  const params = useSearchParams();
  const superAdmin = isSuper(admin);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("semua");
  const [status, setStatus] = useState("semua");
  const [kategori, setKategori] = useState("semua");
  const [instansi, setInstansi] = useState("semua");
  const [filter, setFilter] = useState(params.get("filter") ?? "semua");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<string>();
  const [form, setForm] = useState<{ user?: User } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [nik, setNik] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<{ kind: "reset_pw" | "reset_2fa" | "toggle" | "delete" | "tolak" | "setujui"; u: User } | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return s.users
      .filter((u) => role === "semua" || u.role === role)
      .filter((u) => status === "semua" || u.status === status)
      .filter((u) => kategori === "semua" || u.kategori === kategori)
      .filter((u) => instansi === "semua" || u.instansiId === instansi)
      .filter((u) => filter !== "hapus" || u.deletionRequest?.status === "pending")
      .filter((u) => filter !== "belum_lengkap" || (u.role === "user" && !u.profilLengkapAt))
      .filter((u) => !needle || u.nama.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle) || (u.nip ?? "").includes(needle))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [s.users, q, role, status, kategori, instansi, filter]);

  const pending = s.users.filter((u) => u.deletionRequest?.status === "pending");
  const paged = rows.slice(page * PAGE, page * PAGE + PAGE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));

  const revealNik = (u: User) => {
    if (nik[u.id]) return setNik(({ [u.id]: _, ...rest }) => rest);
    const r = viewNik(u.id);
    if (r.ok) {
      setNik((m) => ({ ...m, [u.id]: r.value || "—" }));
      toast("Akses NIP lengkap tercatat di audit log.", "info");
    } else toast(r.error, "error");
  };

  return (
    <div>
      <PageHeader
        kicker="F-19"
        title="Pengguna"
        description="Kelola akun peserta & admin, verifikasi kelengkapan profil, dan proses permintaan hapus akun."
        actions={superAdmin && (
          <>
            <Button variant="secondary" onClick={() => setImportOpen(true)}><LuUpload className="size-4" /> Import</Button>
            <Button onClick={() => setForm({})}><LuUserPlus className="size-4" /> Tambah pengguna</Button>
          </>
        )}
      />

      {!superAdmin && (
        <Callout tone="sky" className="mt-4" title="Mode baca">Admin Konten dapat melihat data pengguna dan progresnya. Perubahan akun hanya oleh Super Admin.</Callout>
      )}

      {superAdmin && pending.length > 0 && (
        <Card className="mt-5 border-amber-200 bg-amber-50/50 p-4">
          <p className="text-[14px] font-semibold text-amber-900">{pending.length} permintaan hapus akun menunggu (UU PDP — tindak lanjut maks. 3×24 jam)</p>
          <ul className="mt-3 space-y-2">
            {pending.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-[13px] ring-1 ring-amber-100">
                <span className="min-w-0">
                  <span className="font-semibold">{u.nama}</span> · <span className="text-stone-500">diajukan {relativeTime(u.deletionRequest!.at)}</span>
                  {u.deletionRequest!.alasan && <span className="block text-stone-500">“{u.deletionRequest!.alasan}”</span>}
                </span>
                <span className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "tolak", u })}>Tolak</Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirm({ kind: "setujui", u })}>Setujui & anonimkan</Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <TableCard
        className="mt-5"
        toolbar={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="Cari nama, email, atau NIP…" />
            <MiniSelect label="Role" value={role} onChange={setRole} options={[{ value: "semua", label: "Semua role" }, ...(["user", "admin_konten", "super_admin"] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))]} />
            <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, ...Object.entries(USER_STATUS).map(([value, m]) => ({ value, label: m.label }))]} />
            <MiniSelect label="Kategori" value={kategori} onChange={setKategori} options={[{ value: "semua", label: "ASN & Non-ASN" }, { value: "asn", label: "ASN" }, { value: "non_asn", label: "Non-ASN" }]} />
            <MiniSelect label="Instansi" value={instansi} onChange={setInstansi} options={[{ value: "semua", label: "Semua instansi" }, ...s.instansi.map((i) => ({ value: i.id, label: i.nama }))]} />
            <MiniSelect label="Filter cepat" value={filter} onChange={setFilter} options={[{ value: "semua", label: "Tanpa filter cepat" }, { value: "hapus", label: "Minta hapus akun" }, { value: "belum_lengkap", label: "Profil belum lengkap" }]} />
          </>
        }
        footer={
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono">{rows.length} pengguna</span>
            <span className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
              <span className="font-mono">{page + 1}/{pages}</span>
              <Button size="sm" variant="ghost" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
            </span>
          </div>
        }
      >
        <thead>
          <tr>
            <Th>Pengguna</Th>
            <Th>Role</Th>
            <Th>NIP</Th>
            <Th>Instansi</Th>
            <Th>Profil</Th>
            <Th>2FA</Th>
            <Th>Status</Th>
            <Th>Login terakhir</Th>
            {superAdmin && <Th className="text-right">Aksi</Th>}
          </tr>
        </thead>
        <tbody>
          {paged.length === 0 && <EmptyRow cols={superAdmin ? 9 : 8} />}
          {paged.map((u) => (
            <tr key={u.id} className="hover:bg-stone-50/60">
              <Td>
                <button type="button" onClick={() => setDetail(u.id)} className="flex items-center gap-2.5 text-left">
                  <Avatar name={u.nama} size={30} />
                  <span className="min-w-0">
                    <span className="block max-w-[220px] truncate font-semibold text-stone-900 hover:text-teal-800">{u.nama}</span>
                    <span className="block text-[12px] text-stone-500">{maskEmail(u.email)}</span>
                  </span>
                </button>
              </Td>
              <Td><Badge tone={u.role === "super_admin" ? "violet" : u.role === "admin_konten" ? "teal" : "neutral"}>{ROLE_LABEL[u.role]}</Badge></Td>
              <Td className="whitespace-nowrap font-mono text-[12.5px]">
                {u.nip ? (
                  <span className="inline-flex items-center gap-1">
                    {nik[u.id] ?? maskId(u.nip)}
                    {superAdmin && (
                      <button type="button" onClick={() => revealNik(u)} className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label={nik[u.id] ? "Sembunyikan NIP" : "Lihat NIP lengkap"} title={nik[u.id] ? "Sembunyikan" : "Lihat lengkap (tercatat di audit)"}>
                        <LuEye className="size-3.5" />
                      </button>
                    )}
                  </span>
                ) : <span className="text-stone-400">{u.kategori === "non_asn" ? "Non-ASN" : "—"}</span>}
              </Td>
              <Td className="max-w-[200px] truncate">{instansiName(s, u.instansiId)}</Td>
              <Td>{u.role !== "user" ? <span className="text-stone-400">—</span> : u.profilLengkapAt ? <Badge tone="emerald">Lengkap</Badge> : <Badge tone="amber">Belum</Badge>}</Td>
              <Td>{u.role === "user" ? <span className="text-stone-400">—</span> : u.twoFactorEnabled ? <Badge tone="emerald">Aktif</Badge> : <Badge tone="rose">Belum</Badge>}</Td>
              <Td><StatusBadge status={u.status} map={USER_STATUS} /></Td>
              <Td className="whitespace-nowrap text-[12.5px] text-stone-500">{u.lastLoginAt ? relativeTime(u.lastLoginAt) : "Belum pernah"}</Td>
              {superAdmin && (
                <Td className="whitespace-nowrap text-right">
                  {u.status !== "anonymized" && (
                    <span className="inline-flex gap-0.5">
                      <IconBtn label="Ubah data" onClick={() => setForm({ user: u })}><LuPencil /></IconBtn>
                      <IconBtn label="Kirim link reset password" onClick={() => setConfirm({ kind: "reset_pw", u })}><LuKeyRound /></IconBtn>
                      {u.role !== "user" && <IconBtn label="Reset 2FA" onClick={() => setConfirm({ kind: "reset_2fa", u })}><LuShieldOff /></IconBtn>}
                      <IconBtn label={u.status === "active" ? "Nonaktifkan" : "Aktifkan"} onClick={() => setConfirm({ kind: "toggle", u })}>{u.status === "active" ? <LuUserX /> : <LuUserCheck />}</IconBtn>
                      <IconBtn label="Hapus pengguna" danger onClick={() => setConfirm({ kind: "delete", u })}><LuTrash2 /></IconBtn>
                    </span>
                  )}
                </Td>
              )}
            </tr>
          ))}
        </tbody>
      </TableCard>

      <UserDetailDrawer userId={detail} onClose={() => setDetail(undefined)} />
      {form && <UserForm user={form.user} onClose={() => setForm(null)} />}
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />

      {confirm && <UserConfirm c={confirm} onClose={() => setConfirm(null)} activity={hasLearningActivity(s, confirm.u.id)} />}
    </div>
  );
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`grid size-8 place-items-center rounded-lg text-[15px] ${danger ? "text-rose-600 hover:bg-rose-50" : "text-stone-500 hover:bg-stone-100 hover:text-stone-800"}`}>
      {children}
    </button>
  );
}

function UserConfirm({ c, onClose, activity }: { c: { kind: string; u: User }; onClose: () => void; activity: boolean }) {
  const { u } = c;
  if (c.kind === "reset_pw")
    return <ConfirmDialog open onClose={onClose} title="Kirim link reset password" confirmLabel="Kirim link" description={<>Link reset (berlaku 30 menit) dikirim ke <b>{maskEmail(u.email)}</b>. Password lama tetap berlaku sampai diganti.</>} onConfirm={() => done(resetPassword(u.id), "Link reset password terkirim.")} />;
  if (c.kind === "reset_2fa")
    return <ConfirmDialog open onClose={onClose} title="Reset 2FA" danger confirmLabel="Reset 2FA" description={<><b>{u.nama}</b> wajib menyiapkan ulang aplikasi authenticator saat login berikutnya.</>} onConfirm={() => done(reset2fa(u.id), "2FA direset.")} />;
  if (c.kind === "toggle") {
    const on = u.status !== "active";
    return <ConfirmDialog open onClose={onClose} title={on ? "Aktifkan pengguna" : "Nonaktifkan pengguna"} danger={!on} confirmLabel={on ? "Aktifkan" : "Nonaktifkan"} description={on ? `${u.nama} dapat login kembali.` : `${u.nama} tidak bisa login. Riwayat belajar & sertifikat tetap tersimpan.`} onConfirm={() => done(setUserActive(u.id, on), on ? "Pengguna diaktifkan." : "Pengguna dinonaktifkan.")} />;
  }
  if (c.kind === "delete")
    return activity ? (
      <ConfirmDialog open onClose={onClose} title="Tidak bisa dihapus" confirmLabel="Nonaktifkan saja" description={<>{u.nama} memiliki aktivitas belajar, pendaftaran webinar, atau sertifikat. Data ini harus tetap utuh — nonaktifkan akun sebagai gantinya.</>} onConfirm={() => done(setUserActive(u.id, false), "Pengguna dinonaktifkan.")} />
    ) : (
      <ConfirmDialog open onClose={onClose} title="Hapus pengguna" danger confirmLabel="Hapus permanen" typeToConfirm={u.nama} description="Akun tanpa aktivitas belajar akan dihapus permanen." onConfirm={(_r) => done(deleteUser(u.id, u.nama), "Pengguna dihapus.")} />
    );
  if (c.kind === "tolak")
    return <ConfirmDialog open onClose={onClose} title="Tolak permintaan hapus akun" confirmLabel="Tolak" reason={{ label: "Alasan penolakan (dikirim ke pengguna)" }} onConfirm={(r) => done(processDeletion(u.id, false, r), "Permintaan ditolak.")} />;
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      title="Setujui & anonimkan akun"
      danger
      confirmLabel="Anonimkan"
      typeToConfirm={u.nama}
      description="Data pribadi (nama, email, HP, NIP) dihapus. Snapshot sertifikat tetap ada agar verifikasi pihak ketiga tidak rusak. Tidak dapat dibatalkan."
      onConfirm={() => done(processDeletion(u.id, true), "Akun dianonimkan.")}
    />
  );
}

function UserForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const { s } = useApp();
  const [v, setV] = useState<UserInput>({
    nama: user?.nama ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "user",
    kategori: user?.kategori ?? "asn",
    nip: user?.nip ?? "",
    instansiId: user?.instansiId ?? "",
    noHp: user?.noHp ?? "",
    jabatan: user?.jabatan ?? "",
  });
  const [temp, setTemp] = useState<string>();
  const set = <K extends keyof UserInput>(k: K, val: UserInput[K]) => setV((x) => ({ ...x, [k]: val }));

  const submit = () => {
    const input = { ...v, instansiId: v.instansiId || undefined, noHp: v.noHp || undefined, jabatan: v.jabatan || undefined, nip: v.nip || undefined };
    if (user) {
      if (done(editUser(user.id, input), "Data pengguna disimpan.")) onClose();
      return;
    }
    const r = createUser(input);
    if (r.ok) {
      setTemp(r.tempPassword);
      toast("Pengguna dibuat. Email aktivasi terkirim.", "success");
    } else toast(r.error, "error");
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={user ? "Ubah pengguna" : "Tambah pengguna"}
      size="lg"
      footer={temp ? <Button onClick={onClose}>Selesai</Button> : (
        <>
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button onClick={submit}>{user ? "Simpan" : "Buat akun"}</Button>
        </>
      )}
    >
      {temp ? (
        <Callout tone="teal" title="Akun dibuat">
          Password sementara: <span className="font-mono font-semibold">{temp}</span>. Pengguna wajib menggantinya saat login pertama{v.role !== "user" ? " dan menyiapkan 2FA" : ""}.
        </Callout>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" required>{(p) => <Input {...p} value={v.nama} onChange={(e) => set("nama", e.target.value)} />}</Field>
          <Field label="Email" required>{(p) => <Input {...p} type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />}</Field>
          <Field label="Role" required hint={v.role !== "user" ? "Admin wajib mengaktifkan 2FA." : undefined}>
            {(p) => (
              <Select {...p} value={v.role} onChange={(e) => set("role", e.target.value as Role)}>
                {(["user", "admin_konten", "super_admin"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Kategori">
            {(p) => (
              <Select {...p} value={v.kategori} onChange={(e) => set("kategori", e.target.value as "asn" | "non_asn")}>
                <option value="asn">ASN</option>
                <option value="non_asn">Non-ASN</option>
              </Select>
            )}
          </Field>
          {v.kategori === "asn" && (
            <Field label="NIP" required hint="18 digit angka.">{(p) => <Input {...p} inputMode="numeric" className="font-mono" value={v.nip} onChange={(e) => set("nip", e.target.value.replace(/\D/g, "").slice(0, 18))} />}</Field>
          )}
          <Field label="Instansi">
            {(p) => (
              <Select {...p} value={v.instansiId} onChange={(e) => set("instansiId", e.target.value)}>
                <option value="">— Pilih —</option>
                {s.instansi.map((i) => <option key={i.id} value={i.id}>{i.nama}</option>)}
              </Select>
            )}
          </Field>
          <Field label="No. HP">{(p) => <Input {...p} inputMode="tel" value={v.noHp} onChange={(e) => set("noHp", e.target.value)} placeholder="08…" />}</Field>
          <Field label="Jabatan">{(p) => <Input {...p} value={v.jabatan} onChange={(e) => set("jabatan", e.target.value)} />}</Field>
        </div>
      )}
    </Modal>
  );
}

const SAMPLE = `nama;email;kategori;nip;instansi;no_hp
Rina Puspitasari;rina.p@arunika.go.id;ASN;198903122015032004;Dinas Pendidikan;081234567890
Yoga Pratama;yoga.pratama@gmail.com;Non-ASN;;;085712345678`;

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s } = useApp();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const valid = rows?.filter((r) => !r.errors.length).length ?? 0;
  const close = () => {
    setText("");
    setRows(null);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title="Import pengguna"
      description="Tempel isi Excel/CSV (pemisah ; , atau tab). Maks. 1.000 baris; baris bermasalah tidak diimpor."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={close}>Batal</Button>
          {rows ? (
            <Button disabled={!valid} onClick={() => { const r = importUsers(rows); if (r.ok) { toast(`${r.count} pengguna diimpor. Email aktivasi dikirim.`, "success"); close(); } else toast(r.error, "error"); }}>
              Impor {valid} baris valid
            </Button>
          ) : (
            <Button disabled={!text.trim()} onClick={() => setRows(parseUserImport(s, text))}>Pratinjau</Button>
          )}
        </>
      }
    >
      {!rows ? (
        <div className="space-y-3">
          <Field label="Data" hint="Kolom: nama; email; kategori (ASN/Non-ASN); nip; instansi; no_hp">
            {(p) => <Textarea {...p} value={text} onChange={(e) => setText(e.target.value)} className="min-h-48 font-mono text-[12.5px]" placeholder={SAMPLE} />}
          </Field>
          <Button size="sm" variant="ghost" onClick={() => setText(SAMPLE)}>Isi contoh</Button>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-[13px] text-stone-600">
            <span className="font-mono font-semibold text-emerald-700">{valid}</span> valid · <span className="font-mono font-semibold text-rose-600">{rows.length - valid}</span> bermasalah
            <button type="button" className="ml-3 text-teal-800 underline" onClick={() => setRows(null)}>Ubah data</button>
          </p>
          <div className="pc-scroll max-h-[50vh] overflow-auto rounded-xl border border-stone-200">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead className="sticky top-0 bg-stone-50">
                <tr>{["#", "Nama", "Email", "Kategori", "NIP", "Instansi", "Catatan"].map((h) => <th key={h} className="px-3 py-2 font-semibold text-stone-500">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.line} className={r.errors.length ? "bg-rose-50/60" : ""}>
                    <td className="px-3 py-1.5 font-mono">{r.line}</td>
                    <td className="px-3 py-1.5">{r.nama}</td>
                    <td className="px-3 py-1.5">{r.email}</td>
                    <td className="px-3 py-1.5">{r.kategori}</td>
                    <td className="px-3 py-1.5 font-mono">{r.nip}</td>
                    <td className="px-3 py-1.5">{r.instansi}</td>
                    <td className="px-3 py-1.5 text-rose-700">{r.errors.join(", ") || <span className="text-emerald-700">OK</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}

