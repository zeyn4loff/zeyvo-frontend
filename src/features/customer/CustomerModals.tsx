import { lazy, Suspense } from "react";
import { useCustomer } from "./useCustomer";
const dialogs = {
  auth: lazy(() => import("./AuthModal")),
  profile: lazy(() => import("./ProfileModal")),
  favorites: lazy(() => import("./FavoritesModal")),
  bookings: lazy(() => import("./BookingsModal")),
  booking: lazy(() => import("./BookingModal")),
};
export default function CustomerModals() {
  const { modal } = useCustomer();
  if (!modal) return null;
  const Dialog = dialogs[modal];
  return (
    <Suspense
      fallback={
        <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-black/20">
          <span className="size-8 animate-spin rounded-full border-4 border-white border-t-transparent" />
        </div>
      }
    >
      <Dialog />
    </Suspense>
  );
}
