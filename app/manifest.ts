import type { MetadataRoute } from "next";
import { SCHOOL, BRAND } from "@/lib/school.config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.appName} — ${SCHOOL.nama}`,
    short_name: "Portal Siswa",
    description: BRAND.tagline,
    start_url: "/portal",
    display: "standalone",
    background_color: "#050811",
    theme_color: "#8b5cf6",
    icons: [
      {
        src: "/logo_sekolah.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/logo_sekolah.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
