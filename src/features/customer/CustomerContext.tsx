import { useState, type ReactNode } from "react";
import { CustomerContext } from "./customer-context";
import type { Salon, SalonBranch, Specialist, Service } from "@/features/marketplace/data";
import { setCustomerFavorite } from "./customerFavoritesApi";
import { useCustomerAuth } from "./useCustomerAuth";
import { useCustomerFavorites } from "./useCustomerFavorites";
import { useCustomerBookings } from "./useCustomerBookings";

type Modal = "auth" | "profile" | "favorites" | "bookings" | "booking" | null;
export interface Customer {
  name: string;
  email: string;
  phone: string;
  city: string;
  gender?: "female" | "male";
  avatar?: string;
}
export interface Booking {
  correction?: import("../CorrectionPicker").Terms | null;
  correctionOf?: string | null;
  startsAt?: string;
  updatedAt?: string;
  reviewed?: boolean;
  canChange?: boolean;
  id: string;
  salonId: number;
  salonName: string;
  branchName?: string;
  branchId?: string;
  staffId?: string;
  masterName?: string;
  service: string;
  partnerServiceId?: string;
  date: string;
  time: string;
  customerName?: string;
  phone?: string;
  status?: "Gözlənilir" | "Təsdiqləndi" | "Tamamlandı" | "Ləğv edildi";
  partnerOwnerId?: string;
  businessId?: string;
  cancelToken?: string;
  createdAt: string;
}
export interface CustomerContextValue {
  user: Customer | null;
  modal: Modal;
  selectedSalon: Salon | null;
  selectedSpecialist: Specialist | null;
  selectedService: Service | null;
  selectedTime: string | null;
  selectedDate: string | null;
  selectedBranch: SalonBranch | null;
  favoriteSalonIds: number[];
  favoriteMasterIds: number[];
  bookings: Booking[];
  refreshVisits: () => Promise<void>;
  openModal: (modal: Exclude<Modal, null>) => void;
  openReviewAuth: () => void;
  closeModal: () => void;
  openBooking: (
    salon: Salon,
    specialist?: Specialist,
    service?: Service,
    time?: string,
    branch?: SalonBranch,
    date?: string,
  ) => void;
  selectBookingSpecialist: (specialist: Specialist | null) => void;
  login: (user: Customer) => void;
  logout: () => void;
  updateProfile: (user: Customer) => Promise<string | null>;
  updateAvatar: (file?: File) => Promise<string | null>;
  toggleSalonFavorite: (id: number) => void;
  toggleMasterFavorite: (id: number) => void;
  addBooking: (booking: Omit<Booking, "id" | "createdAt">) => Promise<string | null>;
  rescheduleBooking: (id: string, date: string, time: string, original: string) => Promise<void>;
  cancelBooking: (id: string) => Promise<string | null>;
}

export function CustomerProvider({ children }: { children: ReactNode }) {
  const { user, setUser, signOut, updateProfile, updateAvatar } = useCustomerAuth();
  const [modal, setModal] = useState<Modal>(() =>
    new URLSearchParams(location.search).has("corrections") ? (user ? "bookings" : "auth") : null,
  );
  const [selectedSalon, setSelectedSalon] = useState<Salon | null>(null);
  const [selectedSpecialist, setSelectedSpecialist] = useState<Specialist | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<SalonBranch | null>(null);
  const [favoritesAfterLogin, setFavoritesAfterLogin] = useState(false);
  const [bookingsAfterLogin, setBookingsAfterLogin] = useState(() =>
    new URLSearchParams(location.search).has("corrections"),
  );
  const [reviewAfterLogin, setReviewAfterLogin] = useState(false);
  const {
    favoriteSalonIds,
    setFavoriteSalonIds,
    favoriteMasterIds,
    setFavoriteMasterIds,
    pendingFavorite,
    setPendingFavorite,
    favoriteTarget,
    toggleSalonFavorite,
    toggleMasterFavorite,
  } = useCustomerFavorites(user, () => setModal("auth"));
  const { bookings, setBookings, refreshVisits, addBooking, rescheduleBooking, cancelBooking } =
    useCustomerBookings(user, modal, () => {
      setSelectedSalon(null);
      setSelectedSpecialist(null);
      setSelectedService(null);
      setSelectedTime(null);
      setSelectedDate(null);
      setSelectedBranch(null);
      setModal("bookings");
    });
  function login(next: Customer) {
    setFavoriteSalonIds([]);
    setFavoriteMasterIds([]);
    setBookings([]);
    setUser(next);
    if (pendingFavorite) {
      const target = favoriteTarget(pendingFavorite.type, pendingFavorite.id);
      if (target) {
        const { type, id } = pendingFavorite;
        void setCustomerFavorite(target, true)
          .then(() => {
            if (type === "salons")
              setFavoriteSalonIds((current) => (current.includes(id) ? current : [...current, id]));
            else setFavoriteMasterIds((current) => (current.includes(id) ? current : [...current, id]));
          })
          .catch(() => {
            if (type === "salons") setFavoriteSalonIds((current) => current.filter((value) => value !== id));
            else setFavoriteMasterIds((current) => current.filter((value) => value !== id));
          });
      }
    }
    setModal(
      selectedSalon
        ? "booking"
        : pendingFavorite || favoritesAfterLogin
          ? "favorites"
          : bookingsAfterLogin
            ? "bookings"
            : reviewAfterLogin
              ? null
              : "profile",
    );
    setPendingFavorite(null);
    setFavoritesAfterLogin(false);
    setBookingsAfterLogin(false);
    setReviewAfterLogin(false);
  }
  async function logout() {
    if (!(await signOut())) return;
    setFavoriteSalonIds([]);
    setFavoriteMasterIds([]);
    setBookings([]);
    setModal(null);
  }
  return (
    <CustomerContext.Provider
      value={{
        user,
        modal,
        selectedSalon,
        selectedSpecialist,
        selectedService,
        selectedTime,
        selectedDate,
        selectedBranch,
        favoriteSalonIds,
        favoriteMasterIds,
        bookings,
        refreshVisits,
        openModal: (next) => {
          if (next === "favorites" && !user) {
            setFavoritesAfterLogin(true);
            setModal("auth");
            return;
          }
          if (next === "bookings" && !user) {
            setBookingsAfterLogin(true);
            setModal("auth");
            return;
          }
          if (next === "auth" && modal !== "booking") {
            setSelectedSalon(null);
            setSelectedSpecialist(null);
          }
          setModal(next);
        },
        openReviewAuth: () => {
          setReviewAfterLogin(true);
          setModal("auth");
        },
        closeModal: () => {
          setModal(null);
          setSelectedSalon(null);
          setSelectedSpecialist(null);
          setSelectedService(null);
          setSelectedTime(null);
          setSelectedDate(null);
          setSelectedBranch(null);
          setPendingFavorite(null);
          setFavoritesAfterLogin(false);
          setBookingsAfterLogin(false);
          setReviewAfterLogin(false);
        },
        openBooking: (salon, specialist, service, time, branch, date) => {
          if (
            salon.paused ||
            (
              branch ??
              salon.branches?.find((item) => item.id === specialist?.partnerBranchId) ??
              salon.branches?.[0]
            )?.paused
          )
            return;
          setSelectedSalon(salon);
          setSelectedSpecialist(specialist || null);
          setSelectedService(service || null);
          setSelectedTime(time || null);
          setSelectedDate(date || null);
          setSelectedBranch(
            branch ||
              salon.branches?.find((item) => item.id === specialist?.partnerBranchId) ||
              salon.branches?.[0] ||
              null,
          );
          setModal("booking");
        },
        selectBookingSpecialist: setSelectedSpecialist,
        login,
        logout,
        updateProfile,
        updateAvatar,
        toggleSalonFavorite,
        toggleMasterFavorite,
        addBooking,
        rescheduleBooking,
        cancelBooking,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}
