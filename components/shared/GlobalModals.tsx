"use client";

import { useAppStore } from "@/store/app.store";
import {
  LazyWhatsAppBlast as WhatsAppBlast,
  LazySiswaDetail360 as SiswaDetail360,
} from "./LazyComponents";
import { ConfirmDialogHost } from "./ConfirmDialog";
import { useRouter } from "next/navigation";

export function GlobalModals() {
  const router = useRouter();
  const { waBlastOpen, setWaBlastOpen, detailSiswa, setDetailSiswa } =
    useAppStore();

  return (
    <>
      <WhatsAppBlast open={waBlastOpen} onClose={() => setWaBlastOpen(false)} />

      <SiswaDetail360
        siswa={detailSiswa}
        onClose={() => setDetailSiswa(null)}
        onEdit={() => {
          if (detailSiswa) {
            router.push(`/siswa/tambah?edit=${detailSiswa.id}`);
            setDetailSiswa(null);
          }
        }}
      />
      <ConfirmDialogHost />
    </>
  );
}
