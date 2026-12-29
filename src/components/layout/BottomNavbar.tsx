import { House, Search, Heart, CalendarDays, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useCustomer } from "@/features/customer/useCustomer";
import { useCustomerText } from "@/features/locale/customerText";
const pages = [
  ["/", House, "home"],
  ["/catalog", Search, "search"],
  ["favorites", Heart, "saved"],
  ["bookings", CalendarDays, "visits"],
  ["profile", UserRound, "profile"],
] as const;
export default function BottomNavbar() {
  const { pathname } = useLocation(),
    { openModal, modal, user } = useCustomer(),
    ct = useCustomerText();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="grid h-14 grid-cols-5">
        {pages.map(([path, Icon, key]) => {
          const link = path === "/" || path === "/catalog";
          const active = modal
            ? modal === path
            : pathname === path || (path === "/catalog" && pathname.startsWith("/catalog/"));
          const cls =
            "flex min-w-0 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold " +
            (active ? "text-slate-950" : "text-slate-600");
          const content = (
            <>
              <span
                className={
                  "grid h-7 w-11 place-items-center rounded-xl " + (active ? "bg-brand-primary" : "")
                }
              >
                <Icon size={18} />
              </span>
              {ct("clientNav." + key)}
            </>
          );
          return link ? (
            <Link key={key} to={path} aria-current={active ? "page" : undefined} className={cls}>
              {content}
            </Link>
          ) : (
            <button
              type="button"
              key={key}
              className={cls}
              onClick={() => openModal(path === "profile" && !user ? "auth" : path)}
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
