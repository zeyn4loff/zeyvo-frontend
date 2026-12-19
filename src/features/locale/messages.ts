import legacyLabels from "./legacyLabels.json";
import source from "./messages/az.json";
import type { Language } from "./language";

type Messages = Readonly<Record<string, string>>;
const az: Messages = source;
const translations: Partial<Record<Language, Messages>> = { az };
const loaders = {
  ru: () => import("./messages/ru.json"),
  tr: () => import("./messages/tr.json"),
  en: () => import("./messages/en.json"),
};
// API statuses, older records and runtime labels can still arrive as Azerbaijani text.
const labels = new Map([
  ...Object.entries(az).map(([id, text]) => [text, id] as const),
  ...Object.entries(legacyLabels),
]);
export async function loadMessages(language: Language) {
  if (language === "az" || translations[language]) return;
  translations[language] = (await loaders[language]()).default;
}

export function message(language: Language, value: string): string {
  const key = Object.hasOwn(az, value) ? value : labels.get(value);
  if (!key) return value;
  return (translations[language] ?? az)[key] ?? value;
}
