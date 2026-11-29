// Generates the Belo payment QR codes used in the hackathon demo.
// Run: node scripts/generate-demo-qr.mjs  →  public/demo-qr/*.png + index.html
import { mkdir, writeFile } from "node:fs/promises";
import QRCode from "qrcode";

const OUT_DIR = new URL("../public/demo-qr/", import.meta.url);

// Payload format must match src/lib/qr.ts (safesend:pay?to=…&amount=…&currency=…)
const CODES = [
  { file: "carlos-50-pen", name: "Carlos Méndez", to: "@carlos", amount: 50, currency: "PEN", label: "S/ 50", risk: "Riesgo bajo · contacto frecuente" },
  { file: "sofia-120-pen", name: "Sofía Herrera", to: "@sofia.safesend", amount: 120, currency: "PEN", label: "S/ 120", risk: "Riesgo bajo · contacto frecuente" },
  { file: "mateo-100-brl", name: "Mateo Silva", to: "@mateo.dev", amount: 100, currency: "BRL", label: "R$ 100", risk: "Riesgo bajo · primer envío" },
  { file: "lucia-500-eur", name: "Lucía Fernández", to: "@lucia.es", amount: 500, currency: "EUR", label: "€ 500", risk: "Riesgo medio · monto atípico + primer envío" },
  { file: "andres-1500-usd", name: "Andrés Castro", to: "@andres.us", amount: 1500, currency: "USD", label: "US$ 1,500", risk: "Riesgo alto · pide código SMS" },
];

function payload({ to, amount, currency }) {
  return `safesend:pay?${new URLSearchParams({ to, amount: String(amount), currency }).toString()}`;
}

await mkdir(OUT_DIR, { recursive: true });

for (const code of CODES) {
  const png = await QRCode.toBuffer(payload(code), { width: 512, margin: 2, errorCorrectionLevel: "M" });
  await writeFile(new URL(`${code.file}.png`, OUT_DIR), png);
}

const cards = CODES.map(
  (code) => `
    <figure>
      <img src="${code.file}.png" alt="QR de cobro de ${code.name} por ${code.label}" />
      <figcaption><strong>${code.name}</strong><span>${code.label}</span><em>${code.risk}</em></figcaption>
    </figure>`,
).join("");

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>QR de cobro · SafeSend AI</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f6f4ff; color: #1d1a2f; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  p { margin: 0 0 20px; color: #5f5a7a; font-size: 14px; }
  main { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  figure { margin: 0; background: #fff; border-radius: 20px; padding: 16px; box-shadow: 0 6px 20px rgba(80, 60, 160, .1); text-align: center; }
  img { width: 100%; max-width: 260px; image-rendering: pixelated; }
  figcaption { display: grid; gap: 2px; margin-top: 8px; font-size: 14px; }
  figcaption span { font-size: 20px; font-weight: 800; color: #6d4ae0; }
  figcaption em { font-style: normal; font-size: 12px; color: #5f5a7a; }
  @media print { body { background: #fff; } figure { box-shadow: none; border: 1px solid #ddd; break-inside: avoid; } }
</style>
</head>
<body>
  <h1>QR de cobro · SafeSend AI</h1>
  <p>Abre Guru chat → 📷 y apunta a uno de estos códigos (desde otra pantalla o impreso).</p>
  <main>${cards}
  </main>
</body>
</html>
`;
await writeFile(new URL("index.html", OUT_DIR), html);
console.log(`Generated ${CODES.length} QR codes in public/demo-qr/`);
