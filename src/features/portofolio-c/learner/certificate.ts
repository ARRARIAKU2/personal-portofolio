import type { CertificateData } from "@/components/portofolio-c/ui/CertificateSheet";
import type { Certificate, CertTemplate, PortalState } from "@/types/portofolio-c";

/** Template snapshot used when the certificate was issued (batch or webinar). */
export function templateFor(s: PortalState, c: Certificate): CertTemplate {
  const id = c.sourceType === "course" ? s.batches.find((b) => b.id === c.batchId)?.certTemplateId ?? s.batches.find((b) => b.courseId === c.sourceId)?.certTemplateId : s.webinars.find((w) => w.id === c.sourceId)?.certTemplateId;
  return s.templates.find((t) => t.id === id) ?? s.templates[0]!;
}

export function certData(c: Certificate): CertificateData {
  return {
    nama: c.snapshot.nama,
    nipMasked: c.snapshot.nipMasked,
    judul: c.snapshot.judul,
    jp: c.snapshot.jp,
    tanggal: c.snapshot.tanggal,
    nomor: c.nomor,
    token: c.token,
    jenis: c.sourceType,
    revoked: c.status === "dicabut",
  };
}
