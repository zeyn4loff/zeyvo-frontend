import TouchUpInfo from "./TouchUpInfo";
import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { groupServices, type Service } from "@/features/marketplace/data";
import { useCustomerText } from "@/features/locale/customerText";

interface Props {
  staffId?: string;
  services: Service[];
  onBook?: (service: Service) => void;
  title?: string;
}

export default function ServiceList({ staffId, services, onBook, title = "Xidmətlər və qiymətlər" }: Props) {
  const ct = useCustomerText();
  const [params] = useSearchParams();
  const selected = Number(params.get("service"));
  const opened = useRef<number | null>(null);
  useEffect(() => {
    const service = services.find((v) => v.id === selected);
    if (service && onBook && opened.current !== selected) {
      opened.current = selected;
      onBook(service);
    }
  }, [selected, services, onBook]);
  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-bold">{ct(title)}</h2>
      <div className="space-y-4">
        {groupServices(services).map((group) => (
          <div key={group.name || "all"}>
            {group.name && (
              <h3 className="mb-2 rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold">{group.name}</h3>
            )}
            <div className="divide-y divide-slate-100">
              {group.services.map((service) => (
                <div
                  key={service.id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1 basis-36">
                    <p className="text-sm font-semibold break-words">{service.name}</p>
                    <p className="text-xs text-slate-500">
                      {service.duration.replace(/dəq$/, ct("ui.min5"))}
                    </p>
                    <TouchUpInfo rules={service.corrections} staffId={staffId} />
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <span className="whitespace-nowrap font-semibold">{service.price} ₼</span>
                    {onBook && (
                      <button
                        type="button"
                        onClick={() => onBook(service)}
                        className="min-h-10 rounded-xl bg-brand-primary px-3 py-2 text-xs font-semibold"
                      >
                        {ct("ui.book3")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
