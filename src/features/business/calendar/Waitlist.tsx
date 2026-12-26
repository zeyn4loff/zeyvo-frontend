import { useState } from "react";
import { Trash2 } from "lucide-react";
import { businessPath, partnerGet, partnerPost, partnerDelete } from "../api/client";
import { useCustomerText } from "@/features/locale/customerText";
type Row = { id: string; phone: string; name: string; preferred: string; note: string | null };
export function Waitlist({
  businessId,
  branchId,
  today,
  book,
}: {
  businessId: string;
  branchId: string;
  today: string;
  book: (row: Row) => void;
}) {
  const t = useCustomerText();
  const path = businessPath(businessId, "bookings", "waitlist");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function run(action: () => Promise<{ rows: Row[] }>, form?: HTMLFormElement) {
    if (busy) return;
    setError(false);
    setBusy(true);
    try {
      setRows((await action()).rows);
      form?.reset();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const input =
    "min-w-0 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 h-11 text-base sm:text-sm";
  return (
    <details
      className="min-w-0 rounded-2xl border border-slate-200 bg-white px-3 sm:px-5"
      onToggle={(e) => {
        if (e.currentTarget.open)
          void run(() => partnerGet(path + "?branchId=" + encodeURIComponent(branchId)));
      }}
    >
      <summary className="cursor-pointer py-3 text-sm font-bold">{t("ops.queue")}</summary>
      <form
        className="grid min-w-0 gap-2 pb-3 sm:grid-cols-2 xl:grid-cols-5 xl:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const body = Object.fromEntries(new FormData(form));
          void run(() => partnerPost(path, { ...body, branchId }), form);
        }}
      >
        {(["person", "phone", "preferred", "wish"] as const).map((k, i) => (
          <label key={k} className="min-w-0 text-xs font-semibold">
            {t("ops." + k)}
            <input
              name={["name", "phone", "preferred", "note"][i]}
              className={input}
              type={["text", "tel", "date", "text"][i]}
              required={i !== 3}
              defaultValue={i === 2 ? today : undefined}
              minLength={i === 1 ? 7 : 1}
              maxLength={[100, 32, 10, 255][i]}
            />
          </label>
        ))}
        <button disabled={busy} className="min-h-11 rounded-xl bg-[#d5f77d] px-3 text-sm font-bold">
          {t("ops.addWait")}
        </button>
      </form>
      {error && (
        <p role="alert" className="pb-3 text-sm text-rose-700">
          {t("ops.failed")}
        </p>
      )}
      <div aria-busy={busy} className="max-h-80 overflow-auto">
        {rows.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-3 text-sm"
          >
            <div className="min-w-0 break-words">
              <b>{r.name}</b> · {r.preferred}
              <p>{r.phone}</p>
              <p className="text-slate-600">{r.note}</p>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                disabled={busy}
                onClick={() => book(r)}
                className="min-h-11 rounded-xl bg-lime-100 px-3 font-semibold"
              >
                {t("ops.book")}
              </button>
              <button
                disabled={busy}
                className="grid size-11 place-items-center text-rose-600"
                aria-label={t("ops.remove")}
                onClick={() => {
                  if (confirm(t("ops.remove")))
                    void run(() => partnerDelete(path + "/" + r.id, { branchId }));
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
