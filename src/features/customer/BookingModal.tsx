import TouchUpInfo from "../marketplace/components/TouchUpInfo";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getSpecialistsForSalon } from "@/features/marketplace/data";
import { bookingDates, offersService } from "./bookingOptions";
import { SlotUnavailable, fetchAvailableSlots, type AvailableSlot } from "./onlineBookingApi";
import { BookingContactStep, BookingMasterStep, BookingServiceStep, BookingTimeStep } from "./BookingSteps";
import { formatPhone } from "./formatPhone";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "@/features/locale/customerText";
import LocalizedText from "@/features/locale/LocalizedText";

import { useTranslations } from "@/features/locale/language";
import { showToast } from "@/components/common/toast";
import CodeInput from "@/components/common/CodeInput";
import LegalModal from "./LegalModal";
import {
  CustomerApiError,
  requestCustomerCode,
  verifyCustomerCode,
  type CodeDelivery,
} from "./customerAuthApi";

const bookingStepTitles = ["booking.service", "booking.staff", "booking.time", "booking.details"] as const;

export default function BookingModal() {
  const ct = useCustomerText();
  const {
    modal,
    closeModal,
    selectedSalon,
    selectedSpecialist,
    selectedService,
    selectedTime,
    selectedDate,
    selectedBranch,
    selectBookingSpecialist,
    user,
    addBooking,
    login,
  } = useCustomer();
  const { t } = useTranslations();
  const [terms, setTerms] = useState(false);
  const [legalTab, setLegalTab] = useState<"terms" | "privacy" | null>(null);
  const [pending, setPending] = useState<CodeDelivery | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);
  const [initialMaster] = useState(selectedSpecialist);
  const [step, setStep] = useState(() => {
    if (!selectedService || !selectedSalon) return 0;
    return !initialMaster &&
      getSpecialistsForSalon(selectedSalon).some(
        (item) =>
          (!item.partnerBranchId ||
            item.partnerBranchId === (selectedBranch ?? selectedSalon.branches?.[0])?.id) &&
          offersService(item, selectedService),
      )
      ? 1
      : 2;
  });
  const [revision, refreshSlots] = useState(0);
  const [service, setService] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [slotError, setSlotError] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const activeBranch = selectedBranch ?? selectedSalon?.branches?.[0];
  const chosenService = selectedSalon?.services.find((item) => item.id === (service ?? selectedService?.id));
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (modal !== "booking") return;
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    queueMicrotask(() => setNow(Date.now()));
    return () => window.clearInterval(timer);
  }, [modal]);
  const dates = useMemo(
    () => bookingDates(now, activeBranch?.timeZone, chosenService?.maxAdvanceDays),
    [now, activeBranch?.timeZone, chosenService?.maxAdvanceDays],
  );
  const staffId =
    selectedSpecialist &&
    (!selectedSpecialist.partnerBranchId || selectedSpecialist.partnerBranchId === activeBranch?.id) &&
    offersService(selectedSpecialist, chosenService)
      ? selectedSpecialist.partnerStaffId
      : undefined;
  const selectedDay = date ?? selectedDate ?? "";
  useEffect(() => {
    if (
      modal !== "booking" ||
      !selectedSalon?.partner?.businessId ||
      !activeBranch?.id ||
      !chosenService?.partnerServiceId ||
      !selectedDay
    ) {
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setLoadingSlots(true);
        setSlotError(false);
        setAvailableSlots([]);
      }
    });
    void fetchAvailableSlots(
      selectedSalon.partner.businessId,
      activeBranch.id,
      chosenService.partnerServiceId,
      selectedDay,
      staffId,
    )
      .then((slots) => {
        if (active) setAvailableSlots(slots);
      })
      .catch((reason) => {
        if (active) {
          setSlotError(true);
          setError(reason instanceof Error ? reason.message : ct("sync.failed"));
        }
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [
    modal,
    selectedSalon,
    activeBranch?.id,
    chosenService?.partnerServiceId,
    selectedDay,
    staffId,
    revision,
    ct,
  ]);

  if (!selectedSalon) return null;

  function resetContact() {
    setPending(null);
    setTerms(false);
    setCode("");
    setSeconds(0);
    setCustomerName("");
    setPhone("");
    setError("");
  }

  function close() {
    if (busy || legalTab) return;
    setStep(0);
    setService(null);
    setDate(null);
    setTime(null);
    setAvailableSlots([]);
    setSlotError(false);
    setLoadingSlots(false);
    resetContact();
    closeModal();
  }

  const services = initialMaster
    ? selectedSalon.services.filter((item) => offersService(initialMaster, item))
    : selectedSalon.services;
  const specialists = getSpecialistsForSalon(selectedSalon)
    .filter((item) => !item.partnerBranchId || !activeBranch || item.partnerBranchId === activeBranch.id)
    .filter((item) => offersService(item, chosenService));
  const visibleSteps = !initialMaster && specialists.length ? [0, 1, 2, 3] : [0, 2, 3];
  const progressIndex = visibleSteps.indexOf(step);
  const chosenSpecialist = specialists.find((item) => item.id === selectedSpecialist?.id) ?? null;
  const availableDates = dates;
  const bookableDates = chosenService ? availableDates : [];
  const chosenDate = bookableDates.some((day) => day.value === selectedDay) ? selectedDay : "";
  const slotOptions = availableSlots.map((slot) => slot.time);
  const selectedSlot = time ?? selectedTime ?? "";
  const chosenTime = slotOptions.includes(selectedSlot) ? selectedSlot : "";
  const name = customerName || user?.name || "";
  const phoneValue = phone || formatPhone(user?.phone || "");

  function chooseService(value: number) {
    if (value === chosenService?.id) return;
    setService(value);
    setDate("");
    setTime("");
    setError("");
    const nextService = services.find((item) => item.id === value);
    if (selectedSpecialist && !offersService(selectedSpecialist, nextService)) selectBookingSpecialist(null);
  }

  function chooseSpecialist(value: typeof chosenSpecialist) {
    if (value?.id === chosenSpecialist?.id) return;
    selectBookingSpecialist(value);
    setDate("");
    setTime("");
    setError("");
  }

  function next() {
    if (step === 0 && !chosenService) {
      setError(ct("booking.missingService"));
      return;
    }
    if (step === 2 && (!chosenDate || !chosenTime || loadingSlots)) {
      setError(ct("booking.missingTime"));
      return;
    }
    setError("");
    setStep(visibleSteps[Math.min(progressIndex + 1, visibleSteps.length - 1)]);
  }

  function back() {
    setError("");
    if (pending) {
      setPending(null);
      setCode("");
      setSeconds(0);
    } else if (step === 0) close();
    else setStep(visibleSteps[progressIndex - 1]);
  }

  async function submit(resend = false) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await sendRequest(resend);
    } catch (reason) {
      if (reason instanceof SlotUnavailable) {
        setTime("");
        setAvailableSlots([]);
        setStep(2);
        setLoadingSlots(true);
        refreshSlots((value) => value + 1);
        setError(ct("booking.unavailable"));
        return;
      }
      if (reason instanceof CustomerApiError && reason.retryAfter) setSeconds(reason.retryAfter);
      setError(reason instanceof Error ? reason.message : t("requestFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function sendRequest(resend: boolean) {
    const salon = selectedSalon;
    if (!salon || !chosenService) return;
    const availableSlot = availableSlots.find((slot) => slot.time === chosenTime);
    if (!availableSlot || !chosenDate) {
      setPending(null);
      setStep(2);
      setTime("");
      setError(ct("booking.unavailable"));
      return;
    }
    if (!user && (name.trim().length < 2 || phoneValue.replace(/\D/g, "").length !== 9)) {
      setError(ct("booking.invalidPhone"));
      return;
    }
    let bookingName = user?.name ?? name.trim();
    if (!user) {
      if (!terms) return;
      const fullPhone = "+994 " + phoneValue;
      if (!pending || resend) {
        if (seconds > 0) return;
        const delivery = await requestCustomerCode(fullPhone, "booking", bookingName);
        setPending(delivery);
        setSeconds(delivery.retry_after);
        setCode("");
        return;
      }
      if (code.length !== 6) return;
      const account = await verifyCustomerCode(fullPhone, "booking", code);
      bookingName = account.name;
      login({
        name: account.name,
        email: "",
        phone: "+" + account.phone,
        city: account.city || "Bakı",
        gender: account.gender,
        avatar: account.avatar || undefined,
      });
      resetContact();
    }
    const issue = await addBooking({
      salonId: salon.id,
      salonName: salon.name,
      branchName: activeBranch?.name ?? (salon.isIndividual ? salon.name : undefined),
      branchId: activeBranch?.id,
      masterName: availableSlot.masterName,
      staffId: availableSlot.staffId,
      service: chosenService.name,
      partnerServiceId: chosenService.partnerServiceId,
      date: chosenDate,
      time: chosenTime,
      customerName: bookingName,
      phone: `+994 ${phoneValue}`,
      status: "Gözlənilir",
      partnerOwnerId: salon.partner?.ownerId,
      businessId: salon.partner?.businessId,
    });
    if (issue) {
      setError(issue);
      return;
    }
    resetContact();
    setAvailableSlots([]);
    showToast(ct("booking.sent"));
    setStep(0);
    setService(null);
    setDate(null);
    setTime(null);
  }

  return (
    <>
      <Dialog
        open={modal === "booking"}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          className="customer-modal customer-sheet flex max-h-[92dvh] w-full min-w-0 max-w-none flex-col gap-0 overflow-hidden rounded-t-3xl p-0 sm:w-[calc(100vw-1rem)] sm:max-w-2xl sm:rounded-3xl"
          overlayClassName="customer-overlay"
        >
          <DialogHeader className="shrink-0 px-4 pb-4 pt-5 pr-14 sm:px-6 sm:pt-6">
            <DialogTitle className="break-words text-xl font-bold">{selectedSalon.name}</DialogTitle>
            <p className="text-xs text-slate-500">{activeBranch?.address || selectedSalon.location}</p>
          </DialogHeader>
          <div
            className="shrink-0 border-b border-slate-100 px-4 py-3 sm:px-6"
            aria-label={`${ct("clientNav.step")} ${progressIndex + 1} / ${visibleSteps.length}: ${ct(bookingStepTitles[step])}`}
          >
            <div className="mb-2 flex justify-between text-sm font-semibold">
              <span>{ct(bookingStepTitles[step])}</span>
              <span className="text-slate-500">
                {progressIndex + 1} / {visibleSteps.length}
              </span>
            </div>
            <ol className="flex gap-1.5">
              {visibleSteps.map((value, index) => (
                <li
                  className="min-w-0 flex-1"
                  key={value}
                  aria-current={index === progressIndex ? "step" : undefined}
                >
                  <div
                    className={
                      "h-1.5 rounded-full " + (index <= progressIndex ? "bg-brand-primary" : "bg-slate-100")
                    }
                  />
                  <span
                    className={
                      "mt-1 block text-center text-[10px] [overflow-wrap:anywhere] " +
                      (index === progressIndex ? "font-bold text-slate-900" : "text-slate-500")
                    }
                  >
                    {ct(bookingStepTitles[value])}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {step > 0 && (
            <div className="mx-3">
              <TouchUpInfo
                rules={chosenService?.corrections}
                staffId={
                  availableSlots.find((x) => x.time === chosenTime)?.staffId ??
                  chosenSpecialist?.partnerStaffId
                }
              />
            </div>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (step === 3) void submit();
              else next();
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6">
              {step === 0 && (
                <BookingServiceStep
                  services={services}
                  selected={chosenService?.id}
                  onSelect={chooseService}
                />
              )}
              {step === 1 && (
                <BookingMasterStep
                  specialists={specialists}
                  selected={chosenSpecialist}
                  onSelect={chooseSpecialist}
                />
              )}
              {step === 2 && (
                <>
                  {loadingSlots && (
                    <p role="status" className="mb-3 text-sm text-slate-500">
                      {ct("ui.loadingData")}
                    </p>
                  )}
                  <BookingTimeStep
                    dates={availableDates}
                    bookableDates={bookableDates}
                    slots={slotOptions}
                    availableSlots={slotOptions}
                    date={chosenDate}
                    time={chosenTime}
                    loading={loadingSlots || slotError}
                    onDate={(value) => {
                      setDate(value);
                      setTime("");
                      setAvailableSlots([]);
                      setLoadingSlots(true);
                      setError("");
                    }}
                    onTime={(value) => {
                      setTime(value);
                      setError("");
                    }}
                  />
                </>
              )}
              {step === 3 && !pending && (
                <fieldset disabled={busy} className="min-w-0">
                  {user && (
                    <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm">
                      <strong className="break-all">{user.name}</strong>
                      <span dir="ltr">••• ••• {user.phone?.slice(-4)}</span>
                    </div>
                  )}
                  <BookingContactStep
                    signedIn={!!user}
                    service={chosenService?.name || ""}
                    minutes={parseInt(chosenService?.duration ?? "", 10)}
                    price={chosenService?.price ?? 0}
                    specialist={chosenSpecialist?.name || ct("booking.any")}
                    date={chosenDate}
                    time={chosenTime}
                    name={name}
                    phone={phoneValue}
                    onName={setCustomerName}
                    onPhone={setPhone}
                  />
                  {!user && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs text-slate-600">{ct("booking.newAccount")}</p>
                      <div className="flex items-start gap-2 text-xs text-slate-600">
                        <input
                          id="booking-terms"
                          checked={terms}
                          onChange={(event) => setTerms(event.target.checked)}
                          type="checkbox"
                          className="mt-0.5 accent-brand-primary"
                        />
                        <span>
                          <label htmlFor="booking-terms">{t("termsIntro")} </label>
                          <button
                            type="button"
                            onClick={() => setLegalTab("terms")}
                            className="font-semibold text-primary underline"
                          >
                            {t("terms")}
                          </button>
                          <span> {t("and")} </span>
                          <button
                            type="button"
                            onClick={() => setLegalTab("privacy")}
                            className="font-semibold text-primary underline"
                          >
                            {t("privacy")}
                          </button>
                          <span> {t("termsOutro")}</span>
                        </span>
                      </div>
                    </div>
                  )}
                </fieldset>
              )}
              {step === 3 && pending && (
                <fieldset disabled={busy} className="space-y-3">
                  <legend className="mb-2 font-bold">{t("confirmPhone")}</legend>
                  <p className="text-sm">
                    {pending.channel === "sms" ? t("codeViaSms") : t("codeViaWhatsapp")}{" "}
                    <strong>+994 {phoneValue}</strong>
                  </p>
                  <CodeInput label={t("code")} value={code} onChange={setCode} autoFocus />
                  <button
                    type="button"
                    disabled={seconds > 0}
                    onClick={() => void submit(true)}
                    className="text-sm font-semibold disabled:opacity-50"
                  >
                    {seconds ? t("resendIn") + " " + seconds + " s" : t("resendCode")}
                  </button>
                </fieldset>
              )}
              {step === 2 && slotError && (
                <button
                  type="button"
                  className="text-sm font-bold underline"
                  onClick={() => {
                    setError("");
                    refreshSlots((v) => v + 1);
                  }}
                >
                  {ct("retry.action")}
                </button>
              )}
              {error && (
                <p role="alert" className="mt-4 text-xs font-semibold text-red-600">
                  <LocalizedText value={error} />
                </p>
              )}
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <button
                type="button"
                disabled={busy}
                onClick={back}
                className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-2 text-sm font-semibold"
              >
                {step === 0 ? ct("ui.cancel2") : ct("ui.back")}
              </button>
              <button
                type="submit"
                disabled={
                  busy ||
                  (step === 0 && !chosenService) ||
                  (step === 2 && (!chosenTime || loadingSlots)) ||
                  (step === 3 && !user && (pending ? code.length !== 6 : !terms || seconds > 0))
                }
                className="disabled:opacity-50 min-h-11 cursor-pointer rounded-xl bg-brand-primary px-2 text-sm font-bold"
              >
                {step < 3
                  ? ct("ui.continue")
                  : user || pending
                    ? ct("booking.send")
                    : seconds
                      ? t("resendIn") + " " + seconds + " s"
                      : t("getCode")}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <LegalModal tab={legalTab} onTabChange={setLegalTab} />
    </>
  );
}
