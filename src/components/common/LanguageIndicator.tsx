import { useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { languageOptions, useLanguage } from "@/features/locale/language";

const flagClass = "h-3.5 w-5 shrink-0 object-contain";

export default function LanguageIndicator() {
  const { language, setLanguage } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const current = languageOptions.find((item) => item.code === language)!;
  return (
    <Select
      value={language}
      onValueChange={(value) => {
        if (value) setLanguage(value);
      }}
    >
      <SelectTrigger
        aria-label={`Dil / Язык / Language: ${current.label}`}
        className="h-9 shrink-0 cursor-pointer gap-1 rounded-xl border-0 px-1.5 text-xs font-semibold text-primary hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-black/30 data-[size=default]:h-9 sm:px-2.5"
      >
        <img src={current.flagUrl} alt="" className={flagClass} />
        <span className="max-[370px]:hidden">{language.toUpperCase()}</span>
      </SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false} className="min-w-40">
        {languageOptions.map(({ code, label, flagUrl }) => (
          <SelectItem key={code} value={code}>
            <img src={flagUrl} alt="" className={flagClass} />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
