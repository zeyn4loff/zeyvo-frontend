import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import type { StaffMember } from "../staff/staff";
import type { ServiceWorkPhoto } from "./services";
import { useCustomerText } from "@/features/locale/customerText";

export default function ServiceStaffWorks({
  member,
  photos,
  onChange,
}: {
  member: StaffMember;
  photos: ServiceWorkPhoto[];
  onChange: (photos: ServiceWorkPhoto[]) => void;
}) {
  const t = useCustomerText();
  const [error, setError] = useState("");
  const own = photos.filter((photo) => photo.staffId === member.id);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (
      selected.some(
        (file) => !["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5_000_000,
      )
    ) {
      setError(t("ui.chooseAPngJpgOrWebpImage"));
      return;
    }
    if (photos.length + selected.length > 20 || own.length + selected.length > 8) {
      setError(t("ui.addUpTo8PhotosPerSpecialist"));
      return;
    }
    try {
      const next: ServiceWorkPhoto[] = [];
      for (const file of selected) {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        next.push({ staffId: member.id, url: canvas.toDataURL("image/webp", 0.72) });
      }
      onChange([...photos, ...next]);
      setError("");
    } catch {
      setError(t("ui.failedToLoadImage"));
    }
  }

  return (
    <div className="rounded-2xl bg-slate-50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="text-xs font-bold text-slate-900">{t("ui.thisSpecialistSWork")}</strong>
          <p className="text-[11px] text-slate-500">
            {own.length}/8 · {t("ui.clientsWillSeeThesePhotosWithThe")}
          </p>
        </div>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-700">
          <ImagePlus size={16} />
          {t("ui.addPhoto")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="sr-only"
            onChange={(event) => {
              void add(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
      {own.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {own.map((photo, index) => (
            <div
              key={`${photo.url}-${index}`}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <img
                src={photo.url}
                alt={`${t("ui.workSample")} ${index + 1}`}
                className="aspect-square w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(photos.filter((item) => item !== photo))}
                aria-label={`${t("ui.deletePhoto")} ${index + 1}`}
                className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-lg bg-white/95 text-red-600 shadow-sm"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
