import { useRef, useState } from "react";
import { ScanBarcode, LoaderCircle } from "lucide-react";
import { useCustomerText } from "@/features/locale/customerText";
export function ScanSku({ onCode }: { onCode: (code: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const t = useCustomerText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function scan(file: File) {
    setBusy(true);
    setError(false);
    try {
      const lib = await import("@zxing/library");
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      try {
        ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      } finally {
        bitmap.close();
      }
      if (!ctx) throw Error();
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const pixels = new Uint8ClampedArray(data.length / 4);
      for (let i = 0; i < pixels.length; i++)
        pixels[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) >> 2;
      const image = new lib.BinaryBitmap(
        new lib.HybridBinarizer(new lib.RGBLuminanceSource(pixels, canvas.width, canvas.height)),
      );
      const hints = new Map();
      hints.set(lib.DecodeHintType.TRY_HARDER, true);
      hints.set(
        lib.DecodeHintType.POSSIBLE_FORMATS,
        ["EAN_13", "EAN_8", "UPC_A", "UPC_E", "CODE_128", "CODE_39", "ITF"].map(
          (k) => lib.BarcodeFormat[k as keyof typeof lib.BarcodeFormat],
        ),
      );
      const code = new lib.MultiFormatReader().decode(image, hints).getText().trim();
      if (!code || code.length > 40) throw Error();
      if (input.current) onCode(code);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative shrink-0">
      <input
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        ref={input}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void scan(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        title={t("ops.scan")}
        aria-label={t("ops.scan")}
        onClick={() => input.current?.click()}
        className="flex size-11 items-center justify-center rounded-2xl border border-slate-200 bg-white hover:bg-lime-100"
      >
        {busy ? <LoaderCircle size={18} className="animate-spin" /> : <ScanBarcode size={19} />}
      </button>
      {error && (
        <button
          type="button"
          role="alert"
          onClick={() => setError(false)}
          className="absolute right-0 top-full z-20 w-40 rounded-xl bg-slate-900 p-3 text-left text-xs text-white shadow-lg"
        >
          {t("ops.scanError")} ×
        </button>
      )}
    </div>
  );
}
