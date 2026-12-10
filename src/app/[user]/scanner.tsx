"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Full-screen camera that calls onDetected(code) once it reads a product barcode.
 * Uses the browser's BarcodeDetector when there is one (Chrome on Android); otherwise
 * (iPhone Safari) loads a WebAssembly polyfill, only when the scanner is opened.
 */
export function Scanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    (async () => {
      try {
        const { BarcodeDetector: Ponyfill } = await import("barcode-detector/ponyfill");
        if (stopped) return; // closed while the polyfill was loading
        const Detector = (globalThis as { BarcodeDetector?: typeof Ponyfill }).BarcodeDetector ?? Ponyfill;
        const detector = new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "itf"] });

        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (stopped || !video.current) {
          // closed while the permission prompt was up: turn the camera back off
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();

        let failures = 0;
        const tick = async () => {
          if (stopped || !video.current) return;
          try {
            const [hit] = await detector.detect(video.current);
            failures = 0;
            if (hit?.rawValue) {
              stopped = true;
              navigator.vibrate?.(50);
              onDetected(hit.rawValue);
              return;
            }
          } catch {
            // A frame that isn't ready fails once or twice. Failing for ~5 s in a row means the
            // decoder itself didn't load (e.g. the .wasm download from the CDN was blocked).
            if (++failures >= 25) {
              stopped = true;
              stream?.getTracks().forEach((t) => t.stop());
              setError("โหลดตัวอ่านบาร์โค้ดไม่ได้ เช็กเน็ตแล้วลองใหม่ หรือพิมพ์ชื่อเองได้เลย");
              return;
            }
          }
          timer = setTimeout(tick, 200);
        };
        tick();
      } catch (e) {
        const name = (e as Error).name;
        setError(
          name === "NotAllowedError"
            ? "ไม่ได้รับอนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องให้เว็บนี้ก่อน"
            : name === "NotFoundError"
              ? "ไม่เจอกล้องในเครื่องนี้"
              : "เปิดกล้องไม่ได้ (ต้องเปิดเว็บผ่าน https)",
        );
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onDetected]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" role="dialog" aria-label="สแกนบาร์โค้ด">
      <div className="flex items-center justify-between text-white">
        <p className="font-medium">ส่องบาร์โค้ดบนห่อ</p>
        <button type="button" onClick={onClose} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">
          ปิด
        </button>
      </div>
      <div className="relative mx-auto mt-6 w-full max-w-md overflow-hidden rounded-2xl bg-black">
        <video ref={video} playsInline muted className="aspect-[3/4] w-full object-cover" />
        {/* aiming box */}
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-28 -translate-y-1/2 rounded-xl border-2 border-emerald-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
      </div>
      {error && <p className="mx-auto mt-4 max-w-md rounded-xl bg-red-500/20 p-3 text-sm text-red-100">{error}</p>}
    </div>
  );
}
