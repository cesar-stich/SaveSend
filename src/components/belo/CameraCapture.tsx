import { useEffect, useRef, useState } from "react";
import { Camera, SwitchCamera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodeQrFromCanvas } from "@/lib/qr";

const SCAN_INTERVAL_MS = 300;
const SCAN_WIDTH = 480;
const PHOTO_MAX_SIDE = 1280;

/** Live camera works only on localhost/HTTPS; elsewhere callers fall back to the native picker. */
export function isLiveCameraSupported() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

function drawFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d", { willReadFrequently: true })?.drawImage(video, 0, 0, canvas.width, canvas.height);
}

// Full-panel camera inside Guru chat: scans QR codes continuously and can take a photo.
export function CameraCapture({
  onPhoto,
  onQr,
  onClose,
}: {
  onPhoto: (dataUrl: string) => void;
  onQr: (text: string, snapshot: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onQrRef = useRef(onQr);
  onQrRef.current = onQr;
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    setError(null);
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 } }, audio: false })
      .then(async (media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = media;
        await video.play().catch(() => undefined);
        setReady(true);
      })
      .catch((err: unknown) => {
        const name = err instanceof DOMException ? err.name : "";
        setError(
          name === "NotAllowedError"
            ? "Permite el acceso a la cámara en tu navegador para tomar fotos."
            : name === "NotFoundError"
              ? "No encontramos una cámara en este dispositivo."
              : "No pudimos abrir la cámara.",
        );
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facingMode]);

  // Continuous QR scanning on a small frame copy (fast enough on phones).
  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video || doneRef.current || video.readyState < 2 || video.videoWidth === 0) return;
      const canvas = (scanCanvasRef.current ??= document.createElement("canvas"));
      drawFrame(video, canvas, SCAN_WIDTH);
      const text = decodeQrFromCanvas(canvas);
      if (text) {
        doneRef.current = true;
        onQrRef.current(text, canvas.toDataURL("image/jpeg", 0.8));
      }
    }, SCAN_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [ready]);

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || doneRef.current) return;
    doneRef.current = true;
    const canvas = document.createElement("canvas");
    drawFrame(video, canvas, PHOTO_MAX_SIDE);
    onPhoto(canvas.toDataURL("image/jpeg", 0.85));
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-foreground" role="dialog" aria-label="Cámara">
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`size-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
        />
        {!error && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4">
            <div className="size-52 rounded-[28px] border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
            <p className="rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white">
              {ready ? "Apunta a un código QR o toma una foto" : "Abriendo cámara…"}
            </p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <p className="text-sm font-semibold text-white">{error}</p>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-around bg-black/80 px-6 py-4">
        <Button type="button" variant="secondary" size="icon" onClick={onClose} aria-label="Cerrar cámara" className="size-11 rounded-full">
          <X className="size-5" />
        </Button>
        <button
          type="button"
          onClick={takePhoto}
          disabled={!ready}
          aria-label="Tomar foto"
          className="flex size-16 items-center justify-center rounded-full border-4 border-white bg-white/25 text-white transition-transform active:scale-90 disabled:opacity-40"
        >
          <Camera className="size-6" />
        </button>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => setFacingMode((mode) => (mode === "environment" ? "user" : "environment"))}
          aria-label="Cambiar de cámara"
          className="size-11 rounded-full"
        >
          <SwitchCamera className="size-5" />
        </Button>
      </div>
    </div>
  );
}
