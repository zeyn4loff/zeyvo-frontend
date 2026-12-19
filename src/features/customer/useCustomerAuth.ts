import { useEffect, useState } from "react";
import type { Customer } from "./CustomerContext";
import { useCustomerText } from "@/features/locale/customerText";
import { showToast } from "@/components/common/toast";
import { changeCustomerAvatar, customerMe, logoutCustomer, saveCustomerProfile } from "./customerAuthApi";
export function useCustomerAuth() {
  const ct = useCustomerText();
  const [user, setUser] = useState<Customer | null>(null);

  useEffect(() => {
    let active = true;
    void customerMe()
      .then(({ account }) => {
        if (!active) return;
        if (!account) return;
        const next = {
          name: account.name,
          email: "",
          phone: `+${account.phone}`,
          city: account.city || "Bakı",
          gender: account.gender,
          avatar: account.avatar || undefined,
        };
        setUser(next);
      })
      .catch(() => {
        if (active) showToast(ct("sync.failed"));
      });
    return () => {
      active = false;
    };
  }, [ct]);
  async function updateProfile(next: Customer): Promise<string | null> {
    try {
      const saved = await saveCustomerProfile({ name: next.name, city: next.city, gender: next.gender });
      const merged = { ...next, name: saved.name, city: saved.city, gender: saved.gender };
      setUser(merged);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : ct("ui.couldNotUpdateTheProfile");
    }
  }
  async function updateAvatar(file?: File): Promise<string | null> {
    if (!user) return ct("ui.logInToContinue");
    try {
      const saved = await changeCustomerAvatar(file);
      setUser({ ...user, avatar: saved.avatar || undefined });
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : ct("ui.couldNotUpdateThePhoto");
    }
  }

  async function signOut() {
    try {
      await logoutCustomer();
      setUser(null);
      return true;
    } catch {
      showToast(ct("logout.failed"));
      return false;
    }
  }
  return { user, setUser, signOut, updateProfile, updateAvatar };
}
