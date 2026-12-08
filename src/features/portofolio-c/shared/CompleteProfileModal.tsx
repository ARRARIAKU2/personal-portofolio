"use client";
// Step 2 of the two-step registration (F-06): shown the first time a user
// enrols or registers for a webinar. On success the original action resumes.
import { useState } from "react";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Segmented } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Callout } from "@/components/portofolio-c/ui/primitives";
import { completeProfile } from "@/stores/portofolio-c/actions";
import { usePortal } from "@/stores/portofolio-c/store";
import type { Kategori } from "@/types/portofolio-c";

export function CompleteProfileModal({ open, onClose, onDone, reason }: { open: boolean; onClose: () => void; onDone: () => void; reason?: string }) {
  const s = usePortal();
  const [kategori, setKategori] = useState<Kategori>("asn");
  const [nip, setNip] = useState("");
  const [instansiId, setInstansiId] = useState("");
  const [instansiLain, setInstansiLain] = useState("");
  const [noHp, setNoHp] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [nik, setNik] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const kumpulkanNik = s?.settings.registrasi.kumpulkanNik ?? false;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = completeProfile({
      kategori,
      nip: kategori === "asn" ? nip.trim() : undefined,
      instansiId: instansiId && instansiId !== "lain" ? instansiId : undefined,
      instansiLain: instansiId === "lain" ? instansiLain : undefined,
      noHp: noHp.trim(),
      jabatan: jabatan.trim() || undefined,
      nik: kumpulkanNik ? nik.trim() : undefined,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setError(undefined);
    onDone();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lengkapi profil"
      description={reason ?? "Data ini dibutuhkan sekali sebelum enroll pelatihan atau mendaftar webinar pertama."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Nanti saja</Button>
          <Button type="submit" form="complete-profile" loading={busy}>Simpan & lanjutkan</Button>
        </>
      }
    >
      <form id="complete-profile" onSubmit={submit} className="grid gap-4" noValidate>
        {error && <Callout tone="rose">{error}</Callout>}
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-stone-800">Kategori peserta</span>
          <Segmented<Kategori> value={kategori} onChange={setKategori} options={[{ value: "asn", label: "ASN" }, { value: "non_asn", label: "Non-ASN" }]} />
        </div>
        {kategori === "asn" && (
          <Field label="NIP" required hint="18 digit, tercetak di sertifikat dalam bentuk termasking.">
            {(p) => <Input {...p} inputMode="numeric" maxLength={18} value={nip} onChange={(e) => setNip(e.target.value.replace(/\D/g, ""))} placeholder="19890312 201503 2 004" data-autofocus />}
          </Field>
        )}
        <Field label="Instansi / unit kerja" required>
          {(p) => (
            <Select {...p} value={instansiId} onChange={(e) => setInstansiId(e.target.value)}>
              <option value="">Pilih instansi…</option>
              {s?.instansi.map((i) => <option key={i.id} value={i.id}>{i.nama}</option>)}
              <option value="lain">Lainnya (isi manual)</option>
            </Select>
          )}
        </Field>
        {instansiId === "lain" && (
          <Field label="Nama instansi" required>
            {(p) => <Input {...p} value={instansiLain} onChange={(e) => setInstansiLain(e.target.value)} />}
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="No. HP" required hint="Awalan 08 atau +62">
            {(p) => <Input {...p} type="tel" value={noHp} onChange={(e) => setNoHp(e.target.value)} placeholder="0812…" />}
          </Field>
          <Field label="Jabatan" hint="Opsional">
            {(p) => <Input {...p} value={jabatan} onChange={(e) => setJabatan(e.target.value)} />}
          </Field>
        </div>
        {kumpulkanNik && (
          <Field label="NIK" required hint="16 digit, disimpan terenkripsi dan ditampilkan termasking.">
            {(p) => <Input {...p} inputMode="numeric" maxLength={16} value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} />}
          </Field>
        )}
      </form>
    </Modal>
  );
}
