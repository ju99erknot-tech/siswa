import { toast } from "sonner";

/** Escape user/database strings before interpolating into HTML print templates */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface PrintOptions {
  title: string;
  bodyHtml: string;
  styles?: string;
  autoPrint?: boolean;
}

/** Safe wrapper around window.open() printing with consistent toast feedback */
export function openPrintWindow({
  title,
  bodyHtml,
  styles = "",
  autoPrint = true,
}: PrintOptions): boolean {
  const win = window.open("", "_blank");
  if (!win) {
    toast.error("Pop-up diblokir oleh browser. Izinkan pop-up untuk mencetak.");
    return false;
  }

  const safeTitle = escapeHtml(title);
  const printScript = autoPrint
    ? `<script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>`
    : "";

  win.document.open();
  win.document.write(
    `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    @page { margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: #0f172a; background: #fff; margin: 0; }
    ${styles}
  </style>
</head>
<body>${bodyHtml}${printScript}</body>
</html>`,
  );
  win.document.close();
  return true;
}
