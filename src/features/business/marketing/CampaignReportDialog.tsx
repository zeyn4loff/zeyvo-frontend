import { useEffect, useState } from "react";
import { CheckCheck, CircleCheck, CircleX, Clock3, Send, X } from "lucide-react";
import type { Campaign, CampaignReport } from "./marketing";
import { fetchCampaignReport, sendMarketingCampaign } from "./marketingApi";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const labels: Record<string, string> = {
  pending: "Növbədə",
  sending: "Göndərilir",
  sent: "Göndərildi",
  delivered: "Çatdırıldı",
  read: "Oxundu",
  failed: "Uğursuz",
};

export default function CampaignReportDialog({
  campaign,
  businessId,
  canSend,
  onClose,
  onSent,
}: {
  campaign: Campaign;
  businessId: string;
  canSend: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const translateUi = useCustomerText();
  const [report, setReport] = useState<CampaignReport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  async function refresh() {
    try {
      setReport(await fetchCampaignReport(businessId, campaign.id));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Hesabat yüklənmədi.");
    }
  }
  useEffect(() => {
    let active = true;
    fetchCampaignReport(businessId, campaign.id)
      .then((value) => {
        if (active) setReport(value);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Hesabat yüklənmədi.");
      });
    return () => {
      active = false;
    };
  }, [businessId, campaign.id]);
  async function send() {
    setBusy(true);
    try {
      setReport(await sendMarketingCampaign(businessId, campaign.id));
      setConfirming(false);
      onSent();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Göndəriş başlamadı.");
    } finally {
      setBusy(false);
    }
  }
  const stats = report
    ? [
        { label: "Cəmi", value: report.total, icon: Send },
        { label: "Göndərildi", value: report.sent, icon: CircleCheck },
        { label: "Çatdırıldı", value: report.delivered, icon: CheckCheck },
        { label: "Oxundu", value: report.read, icon: CheckCheck },
        { label: "Uğursuz", value: report.failed, icon: CircleX },
        { label: "Növbədə", value: report.pending, icon: Clock3 },
      ]
    : [];
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-2 sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={translateUi("ui.campaignReport")}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-4 sm:p-6">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              <LocalizedText value={"ui.deliveryReport"} />
            </h2>
            <p className="mt-1 truncate text-sm text-slate-500">{campaign.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={translateUi("ui.close")}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              <LocalizedText value={error} />
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <Icon className="mb-2 text-emerald-700" size={18} />
                <strong className="block text-xl text-slate-900">{value}</strong>
                <span className="text-xs text-slate-500">
                  <LocalizedText value={label} />
                </span>
              </div>
            ))}
          </div>
          {report?.recipients.length ? (
            <div className="space-y-2">
              <h3 className="font-bold text-slate-900">
                <LocalizedText value={"ui.customers"} />
              </h3>
              {report.recipients.map((recipient) => (
                <div
                  key={recipient.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <strong className="block truncate text-slate-900">{recipient.name}</strong>
                    <span className="text-slate-500">+{recipient.phone}</span>
                    {recipient.error && <p className="text-xs text-rose-600">{recipient.error}</p>}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${recipient.status === "failed" ? "bg-rose-50 text-rose-700" : recipient.status === "read" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {translateUi(labels[recipient.status] ?? recipient.status)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              <LocalizedText value={"ui.thereAreNoShipmentsYet"} />
            </p>
          )}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 p-4 sm:p-5">
          <button
            type="button"
            onClick={() => void refresh()}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
          >
            <LocalizedText value={"ui.refresh"} />
          </button>
          {canSend &&
            !campaign.runAt &&
            campaign.schedule !== "draft" &&
            campaign.channel === "whatsapp" &&
            campaign.status === "active" &&
            report?.total === 0 &&
            (confirming ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
                >
                  <LocalizedText value={"ui.cancel2"} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void send()}
                  className="rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50"
                >
                  {busy ? translateUi("ui.starting") : translateUi("ui.confirmThePost")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-bold text-slate-950"
              >
                <LocalizedText value={"ui.sendTheCampaign"} />
              </button>
            ))}
        </footer>
      </section>
    </div>
  );
}
