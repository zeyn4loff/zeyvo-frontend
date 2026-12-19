import { useBookingUpdates } from "../calendar/useBookingUpdates";
import { useCallback, useEffect, useState } from "react";
import type { BusinessSession } from "../auth/businessSession";
import { useActiveBusinessContext } from "../directory/activeContext";
import type { FinanceData } from "./finance";
import { fetchFinance } from "./financeApi";

export function useFinance(session: BusinessSession) {
  const businessId = useActiveBusinessContext(session)?.businessId;
  const [data, setData] = useState<FinanceData>({
    accounts: [],
    categories: [],
    transactions: [],
    payroll: [],
    shifts: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadedBusinessId, setLoadedBusinessId] = useState<string | undefined>();
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      setError("Əvvəlcə biznes seçin.");
      return;
    }
    try {
      setData(await fetchFinance(businessId));
      setLoadedBusinessId(businessId);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Maliyyə məlumatları yüklənmədi.");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useBookingUpdates(businessId, refresh, true);
  useEffect(() => {
    const task = window.setTimeout(() => {
      void refresh();
    }, 0);
    window.addEventListener("zeyvo-pos-sale", refresh);
    return () => {
      window.clearTimeout(task);
      window.removeEventListener("zeyvo-pos-sale", refresh);
    };
  }, [refresh]);

  async function update(operation: (businessId: string) => Promise<FinanceData>): Promise<string | null> {
    if (!businessId) return "Əvvəlcə biznes seçin.";
    try {
      setData(await operation(businessId));
      setError("");
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : "Dəyişiklik saxlanmadı.";
    }
  }

  return { data, update, loading: loading || (loadedBusinessId !== businessId && !error), error, refresh };
}
