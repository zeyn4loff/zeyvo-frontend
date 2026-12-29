import { Outlet, useLocation, useNavigationType } from "react-router";
import BottomNavbar from "@/components/layout/BottomNavbar";
import Header from "./header";
import Footer from "./footer";
import { useCallback, useState, useLayoutEffect } from "react";
import CityDialog from "@/components/common/CityDialog";
import { CityPickerContext } from "@/features/location/city-picker-context";
import { useLocationCity } from "@/features/location/useLocationCity";

export default function MainLayout() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    if (navigation !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, navigation]);
  const [cityDialogOpen, setCityDialogOpen] = useState(false);
  const { city, setCity } = useLocationCity();
  const openCityPicker = useCallback(() => setCityDialogOpen(true), []);
  return (
    <CityPickerContext.Provider value={openCityPicker}>
      <div className="pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0 flex min-h-screen flex-col">
        <Header />

        <main className="flex-1 bg-second">
          <Outlet />
        </main>

        <Footer />

        <BottomNavbar />
        <CityDialog
          open={cityDialogOpen}
          onOpenChange={setCityDialogOpen}
          selectedCity={city}
          onSelectCity={setCity}
        />
      </div>
    </CityPickerContext.Provider>
  );
}
