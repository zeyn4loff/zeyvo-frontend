import { Link } from "react-router";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

interface Crumb {
  label: string;
  to?: string;
}
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  const ct = useCustomerText();
  return (
    <nav
      aria-label={ct("ui.breadcrumbNavigation")}
      className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
    >
      <Link to="/" className="hover:underline">
        <LocalizedText value={"ui.homePage"} />
      </Link>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
          <span aria-hidden="true">›</span>
          {item.to ? (
            <Link to={item.to} className="hover:underline">
              <LocalizedText value={item.label} />
            </Link>
          ) : (
            <span aria-current="page" className="font-semibold text-primary">
              <LocalizedText value={item.label} />
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
