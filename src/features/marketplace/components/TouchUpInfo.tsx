import type { Service } from "../data";
import { useCustomerText } from "../../locale/customerText";
export default function TouchUpInfo({ rules, staffId }: { rules: Service["corrections"]; staffId?: string }) {
  const t = useCustomerText();
  if (!rules?.some((x) => x.enabled)) return null;
  const variable = !staffId && rules.some((x) => x.staffId !== "all");
  const rule = rules.find((x) => x.staffId === staffId) ?? rules.find((x) => x.staffId === "all");
  if (!variable && !rule?.enabled) return null;
  return (
    <p className="mt-1 w-fit max-w-full rounded-xl bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-900 [overflow-wrap:anywhere]">
      {variable
        ? t("corr.varies")
        : rule && (
            <>
              {t("corr.title")} · {rule.start}–{rule.end} {t("corr.days")} · {rule.duration} {t("corr.min")} ·{" "}
              {Number(rule.price) ? rule.price + " ₼" : t("corr.free")}
            </>
          )}
    </p>
  );
}
