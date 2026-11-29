import jsQR from "jsqr";

// Belo payment QR payload: safesend:pay?to=@carlos&amount=50&currency=PEN
export const BELO_QR_PREFIX = "safesend:pay?";

export interface BeloQrPayment {
  belotag: string;
  amount: number;
  currency: string;
}

export function buildBeloQrPayload({ belotag, amount, currency }: BeloQrPayment) {
  const params = new URLSearchParams({ to: belotag, amount: String(amount), currency });
  return `${BELO_QR_PREFIX}${params.toString()}`;
}

export function parseBeloQrPayload(text: string): BeloQrPayment | null {
  const trimmed = text.trim();
  if (!trimmed.toLowerCase().startsWith(BELO_QR_PREFIX)) return null;
  const params = new URLSearchParams(trimmed.slice(BELO_QR_PREFIX.length));
  const belotag = params.get("to")?.trim() ?? "";
  const amount = Number(params.get("amount"));
  const currency = (params.get("currency") ?? "PEN").trim().toUpperCase();
  if (!belotag || !Number.isFinite(amount) || amount <= 0) return null;
  return { belotag: belotag.startsWith("@") ? belotag : `@${belotag}`, amount, currency };
}

/** Reads a QR from pixels already drawn on a canvas. */
export function decodeQrFromCanvas(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, width, height, { inversionAttempts: "attemptBoth" })?.data ?? null;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo leer la imagen"));
    img.src = src;
  });
}

/** Reads a QR from a photo (data URL). Downscales large photos so decoding stays fast. */
export async function decodeQrFromImage(src: string, maxSide = 1024): Promise<string | null> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return decodeQrFromCanvas(canvas);
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
}
