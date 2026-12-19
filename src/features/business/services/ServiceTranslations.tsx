import { Globe2 } from "lucide-react";
import type { ServiceTranslation } from "./services";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const languages = [
  {
    code: "az",
    name: "Azərbaycan (AZ)",
    title: "Azərbaycan dili (AZ)",
    short: "Azərbaycan",
    placeholder: "Məsələn: Qadın Saç Kəsimi & Stil",
  },
  {
    code: "ru",
    name: "Русский (RU)",
    title: "Rus dili (Русский)",
    short: "Русский",
    placeholder: "Например: Женская стрижка и укладка",
  },
  {
    code: "tr",
    name: "Türkçe (TR)",
    title: "Türk dili (Türkçe)",
    short: "Türkçe",
    placeholder: "Örnek: Kadın Saç Kesimi & Fön",
  },
  {
    code: "en",
    name: "English (EN)",
    title: "İngilis dili (English)",
    short: "English",
    placeholder: "E.g: Women's Haircut & Styling",
  },
];
export default function ServiceTranslations({
  value,
  onChange,
}: {
  value: Record<string, ServiceTranslation>;
  onChange: (next: Record<string, ServiceTranslation>) => void;
}) {
  const translateUi = useCustomerText();
  const active = languages.filter((language) => value[language.code]);
  function toggle(code: string) {
    const next = { ...value };
    if (next[code]) {
      if (
        (next[code].name.trim() || next[code].description.trim()) &&
        !window.confirm(translateUi("ui.deleteTheTranslationForThisLanguage"))
      )
        return;
      delete next[code];
    } else next[code] = { name: "", description: "" };
    onChange(next);
  }
  function copy(code: string) {
    const form = document.querySelector<HTMLFormElement>("form:has([name='name'][required])");
    const name = form?.querySelector<HTMLInputElement>("[name='name']")?.value ?? "";
    const description = form?.querySelector<HTMLTextAreaElement>("[name='description']")?.value ?? "";
    onChange({ ...value, [code]: { name, description } });
  }
  return (
    <div className="space-y-4 text-xs">
      <div>
        <h3 className="font-bold text-slate-900">
          <LocalizedText value={"ui.multilingualismAndLocalization"} />
        </h3>
        <p className="text-[11px] text-slate-400">
          <LocalizedText value={"ui.onlineBookingWidgetAndTranslationsIntoOther"} />
        </p>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-purple-200/70 bg-purple-50/60 p-3 text-[11px] text-purple-900">
        <span className="shrink-0 text-purple-600">ⓘ</span>
        <span>
          <LocalizedText value={"ui.ifNoSpecificTranslationIsSelectedFor"} />{" "}
          <strong>
            <LocalizedText value={"ui.keyInformation"} />
          </strong>{" "}
          <LocalizedText value={"ui.theNameAndDescriptionInTheSection"} />{" "}
          <strong>
            <LocalizedText value={"ui.azerbaijan"} />
          </strong>
          , <strong>Русский</strong>,{" "}
          <strong>
            <LocalizedText value={"ui.turkish"} />
          </strong>
          , <strong>English</strong>.
        </span>
      </div>
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-slate-800">
            <LocalizedText value={"ui.selectTheLanguageYouWantToAdd"} />
          </strong>
          <span className="text-[11px] font-medium text-slate-400">
            {active.length
              ? `${active.length} ${translateUi("ui.languagesSelected")}`
              : translateUi("ui.languageNotSelected")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              aria-pressed={!!value[language.code]}
              onClick={() => toggle(language.code)}
              className={`flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-xs ${value[language.code] ? "bg-slate-900 font-bold text-white" : "border border-slate-200 bg-white font-semibold text-slate-700"}`}
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${value[language.code] ? "bg-white/20" : "border border-slate-200 bg-slate-100 text-slate-600"}`}
              >
                {language.code.toUpperCase()}
              </span>
              {value[language.code] ? language.name : `+ ${language.name}`}
              {value[language.code] && <span className="text-brand-primary">✓</span>}
            </button>
          ))}
        </div>
      </div>
      {!active.length ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center">
          <span className="mx-auto mb-2.5 flex size-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-400 shadow-xs">
            <Globe2 size={24} />
          </span>
          <strong className="block text-slate-800">
            <LocalizedText value={"ui.noIndividualLanguageTranslationHasBeenSelected"} />
          </strong>
          <p className="mx-auto mt-1 max-w-sm text-[11px] text-slate-400">
            <LocalizedText value={"ui.theNameAndDescriptionEnteredInThe"} />
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {active.map((language) => (
            <section
              key={language.code}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">
                    {language.code.toUpperCase()}
                  </span>
                  <strong>
                    <LocalizedText value={language.title} />
                  </strong>
                  <span className="rounded-md border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    <LocalizedText value={"ui.activeTranslation"} />
                  </span>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => copy(language.code)}
                    className="text-[11px] font-semibold text-indigo-600"
                  >
                    <LocalizedText value={"ui.moveFromTheMainName"} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(language.code)}
                    className="text-[11px] font-semibold text-rose-500"
                  >
                    <LocalizedText value={"ui.removeLanguage"} />
                  </button>
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex flex-wrap justify-between gap-1">
                  <label
                    htmlFor={`service-lang-name-${language.code}`}
                    className="font-medium text-slate-700"
                  >
                    <LocalizedText value={"ui.serviceName"} />
                    {language.short})
                  </label>
                  <span className="text-[10px] text-slate-400">
                    <LocalizedText value={"ui.leaveBlankToUseTheMainName"} />
                  </span>
                </div>
                <input
                  id={`service-lang-name-${language.code}`}
                  value={value[language.code].name}
                  onChange={(event) =>
                    onChange({
                      ...value,
                      [language.code]: { ...value[language.code], name: event.target.value },
                    })
                  }
                  maxLength={120}
                  placeholder={language.placeholder}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>
              <div>
                <div className="mb-1.5 flex flex-wrap justify-between gap-1">
                  <label
                    htmlFor={`service-lang-desc-${language.code}`}
                    className="font-medium text-slate-700"
                  >
                    <LocalizedText value={"ui.description"} />
                    {language.short})
                  </label>
                  <span className="text-[10px] text-slate-400">
                    <LocalizedText value={"ui.leaveBlankToUseTheMainDescription"} />
                  </span>
                </div>
                <textarea
                  id={`service-lang-desc-${language.code}`}
                  value={value[language.code].description}
                  onChange={(event) =>
                    onChange({
                      ...value,
                      [language.code]: { ...value[language.code], description: event.target.value },
                    })
                  }
                  rows={3}
                  maxLength={500}
                  placeholder={`${language.short} ${translateUi("ui.serviceDescription")}`}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
