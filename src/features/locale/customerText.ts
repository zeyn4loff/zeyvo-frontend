import { useCallback } from "react";
import { useLanguage } from "./language";
import { message } from "./messages";

export function useCustomerText() {
  const { language } = useLanguage();
  return useCallback((key: string) => message(language, key), [language]);
}
