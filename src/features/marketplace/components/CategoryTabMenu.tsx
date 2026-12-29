import { categories as allCategories } from "@/features/marketplace/data";
import { Grid3X3 } from "lucide-react";
import { useState } from "react";
import { categories as categoryIcons } from "@/consts";
import { categoryName, useTranslations } from "@/features/locale/language";

interface Props {
  categories?: typeof allCategories;
  activeId: string;
  onSelect: (id: string) => void;
}

export default function CategoryTabMenu({ activeId, onSelect, categories = allCategories }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { language, t } = useTranslations();

  const cardClass = (active: boolean) =>
    `flex min-h-24 sm:min-h-25 w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border p-2 text-center shadow-sm transition-[background-color,border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 disabled:cursor-default motion-reduce:transition-none ${active ? "border-brand-primary bg-brand-primary" : "border-slate-200 bg-white"}`;
  const categoryCard = (index: number) => {
    const category = categories[index];
    const Icon = categoryIcons[allCategories.indexOf(category)]?.icon;
    return (
      <button
        key={category.id}
        type="button"

        aria-pressed={activeId === category.id}
        onClick={() => onSelect(category.id)}
        className={cardClass(activeId === category.id)}
      >
        <span className="flex size-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-100">
          {Icon && <Icon size={22} strokeWidth={2} />}
        </span>
        <span className="max-w-full [overflow-wrap:anywhere] leading-tight text-xs font-bold">
          {categoryName(language, category.id, category.title)}
        </span>
      </button>
    );
  };

  function menu(limit: number, layout: string) {
    const more = categories.length > limit + 1;
    const selected = categories.slice(limit).find((item) => item.id === activeId);
    const label = expanded
      ? t("less")
      : selected
        ? categoryName(language, selected.id, selected.title)
        : t("more");
    return (
      <div className={layout}>
        {categories.slice(0, more && !expanded ? limit : categories.length).map((_, i) => categoryCard(i))}
        {more && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={selected && !expanded ? label + " · " + t("more") : label}
            onClick={() => setExpanded(!expanded)}
            className={cardClass(!!selected && !expanded)}
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-primary">
              <Grid3X3 size={22} />
            </span>
            <span className="text-xs font-bold leading-tight [overflow-wrap:anywhere]">{label}</span>
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="pb-2">
      {menu(5, "grid grid-cols-3 gap-2 md:hidden")}
      {menu(6, "hidden md:grid md:grid-cols-7 gap-3")}
    </div>
  );
}
