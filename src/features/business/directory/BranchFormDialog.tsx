import EmptyState from "../../../components/common/EmptyState";
import { businessLabelClass } from "../components/BusinessField";
import { businessControlClass } from "../components/BusinessField";
import AzPhoneInput from "../components/AzPhoneInput";
import { useState, type FormEvent, type ReactNode } from "react";
import { Building2, Camera, ImagePlus, Plus, Trash2, UserRound, X } from "lucide-react";
import BusinessEntryDialog from "../components/BusinessEntryDialog";
import type { Branch } from "./businesses";
import BranchAmenitiesField from "./BranchAmenitiesField";
import BranchCategories from "./BranchCategories";
import BranchSchedulePane from "./BranchSchedulePane";
import { branchWeekdays, type BranchDay } from "./branchSchedule";
import { BusinessTabButton, BusinessTabRail } from "../components/BusinessTabs";
import { useProfileLocations, type ProfileCountry } from "../profile/useProfileLocations";
import GoogleLocationPicker from "./GoogleLocationPicker";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";
import { countryFlagUrl } from "@/features/locale/language";

type Tab = "main" | "address" | "interior" | "schedule" | "messengers" | "socials";
type Draft = Omit<Branch, "id"> & {
  phones: string[];
  categories: string[];
  photos: string[];
  scheduleDays: Record<string, BranchDay>;
  amenities: string[];
};

const tabs: { id: Tab; label: string }[] = [
  { id: "main", label: "Əsas" },
  { id: "address", label: "Ünvan" },
  { id: "interior", label: "İnteryer" },
  { id: "schedule", label: "İş qrafiki" },
  { id: "messengers", label: "Mesencerlər" },
  { id: "socials", label: "Sosial şəbəkələr" },
];
const fieldClass = businessControlClass;
const labelClass = businessLabelClass;
const normalizePhone = (value: string) => value.trim().replace(/^\+?994\s*/, "");
const fullPhone = (value: string) => (value.trim() ? `+994 ${normalizePhone(value)}` : "");

function initialDraft(initial?: Branch, individual = false): Draft {
  const range = initial?.hours?.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
  const open = range?.[1] ?? (individual ? "10:00" : "09:00");
  const close = range?.[2] ?? (individual ? "20:00" : "21:00");
  return {
    name: initial?.name ?? "",
    city: initial?.city ?? "Bakı",
    cityId: initial?.cityId ?? null,
    countryCode: initial?.countryCode ?? "AZ",
    address: initial?.address ?? "",
    phone: initial?.phone ?? "",
    hours: initial?.hours ?? "",
    amenities: initial?.amenities ?? [],
    logo: initial?.logo ?? "",
    category: initial?.category ?? (individual ? "beauty/hair" : ""),
    categories:
      initial?.categories ?? (initial?.category ? [initial.category] : individual ? ["beauty/hair"] : []),
    phones: (initial?.phones?.length ? initial.phones : [initial?.phone ?? ""]).map(normalizePhone),
    description: initial?.description ?? "",
    mapUrl: initial?.mapUrl ?? "",
    latitude: initial?.latitude ?? null,
    longitude: initial?.longitude ?? null,
    photos: initial?.photos ?? [],
    scheduleDays: Object.fromEntries(
      branchWeekdays.map(([key]) => [
        key,
        initial?.scheduleDays?.[key] ?? { isOff: individual && key === "sun", open, close },
      ]),
    ),
    whatsapp: normalizePhone(initial?.whatsapp ?? ""),
    telegram: initial?.telegram ?? "",
    instagram: initial?.instagram ?? "",
    facebook: initial?.facebook ?? "",
    tiktok: initial?.tiktok ?? "",
    linkedin: initial?.linkedin ?? "",
  };
}

async function imageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Yalnız şəkil faylları seçin.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.76);
}

function PhoneInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <AzPhoneInput value={value} onValueChange={(next) => onChange(normalizePhone(next))} />;
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  prefix,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  prefix?: string;
}) {
  return (
    <label className={labelClass}>
      <LocalizedText value={label} />
      {required && " *"}
      {prefix ? (
        <div className="mt-1.5 flex h-10 min-w-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-slate-900 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-primary/40">
          <span className="shrink-0 select-none text-xs font-bold text-slate-400">{prefix}</span>
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            maxLength={160}
            className="h-full min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-900 outline-none placeholder:text-slate-400"
          />
        </div>
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={160}
          className={fieldClass}
        />
      )}
    </label>
  );
}

function MainPane({
  draft,
  patch,
  upload,
  error,
  individual,
  server,
}: {
  draft: Draft;
  patch: (value: Partial<Draft>) => void;
  upload: (files: FileList | null, kind: "logo" | "photos") => void;
  error: string;
  individual: boolean;
  server: boolean;
}) {
  const translateUi = useCustomerText();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <label className="relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white text-slate-400">
          {draft.logo ? (
            <img
              src={draft.logo}
              alt={individual ? translateUi("ui.masterSPhoto") : translateUi("ui.branchLogo")}
              className="size-full object-cover"
            />
          ) : individual ? (
            <UserRound size={24} />
          ) : (
            <Building2 size={24} />
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(event) => {
              upload(event.target.files, "logo");
              event.target.value = "";
            }}
          />
          <span className="absolute right-0 bottom-0 rounded-full bg-brand-primary p-1 text-slate-900">
            <Camera size={12} />
          </span>
        </label>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">
            {individual ? translateUi("ui.masterSPhotoLogo") : translateUi("ui.branchLogo")}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {individual ? translateUi("ui.profilePhotoOrLogo") : translateUi("ui.logoOrPhoto")} (PNG, JPG,
            WebP)
          </p>
        </div>
        {draft.logo && (
          <button
            type="button"
            onClick={() => patch({ logo: "" })}
            aria-label={translateUi("ui.removeTheLogo")}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-rose-600"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
      <TextField
        label={individual ? translateUi("ui.masterSNameAndSurname") : translateUi("ui.branchName")}
        required
        value={draft.name}
        onChange={(name) => patch({ name })}
        placeholder={individual ? translateUi("ui.eGSamirAliyevBarber") : translateUi("ui.egNizamiBranch")}
      />
      {error === "name" && (
        <p role="alert" className="text-xs text-red-600">
          {individual ? translateUi("ui.enterTheMasterSName") : translateUi("ui.enterTheBranchName")}
        </p>
      )}
      <BranchCategories
        selected={draft.categories}
        onChange={(value) => patch({ categories: value, category: value[0] ?? "" })}
        individual={individual}
        server={server}
      />
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>
            <LocalizedText value={"ui.contactNumbers"} />
          </span>
          <button
            type="button"
            onClick={() => patch({ phones: [...draft.phones, ""] })}
            className="flex min-h-8 cursor-pointer items-center gap-1 text-xs font-semibold"
          >
            <Plus size={14} />
            <LocalizedText value={"ui.addNumber"} />
          </button>
        </div>
        <div className="space-y-2">
          {draft.phones.map((phone, index) => (
            <div key={index} className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <PhoneInput
                  value={phone}
                  onChange={(value) =>
                    patch({ phones: draft.phones.map((item, current) => (current === index ? value : item)) })
                  }
                />
              </div>
              {draft.phones.length > 1 && (
                <button
                  type="button"
                  onClick={() => patch({ phones: draft.phones.filter((_, current) => current !== index) })}
                  aria-label={translateUi("ui.deleteNumber")}
                  className="mt-1.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <label className={labelClass}>
        {individual
          ? translateUi("ui.briefInformationAboutTheMaster")
          : translateUi("ui.briefInformationAboutTheBranch")}
        <textarea
          value={draft.description}
          onChange={(event) => patch({ description: event.target.value })}
          maxLength={500}
          rows={3}
          placeholder={
            individual
              ? translateUi("ui.experienceServiceApproachOrNotes")
              : translateUi("ui.aBriefDescriptionOrNotesAboutThe")
          }
          className={`${fieldClass} h-auto resize-y py-3`}
        />
      </label>
      {!individual && (
        <BranchAmenitiesField
          selected={draft.amenities}
          onChange={(amenities) => patch({ amenities })}
          server={server}
        />
      )}
    </div>
  );
}

function AddressPane({
  draft,
  patch,
  error,
  individual,
  countries,
  status,
}: {
  draft: Draft;
  patch: (value: Partial<Draft>) => void;
  error: string;
  individual: boolean;
  countries: ProfileCountry[];
  status: "loading" | "ready" | "error";
}) {
  const translateUi = useCustomerText();
  const country = countries.find((item) => item.code === draft.countryCode);
  const flagUrl = country && countryFlagUrl(country.code);
  const cities = country?.cities ?? [];
  const selectedCityId = draft.cityId ?? cities.find((item) => item.canonicalName === draft.city)?.id ?? "";
  const selectedCity = cities.find((item) => item.id === Number(selectedCityId));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 min-[430px]:grid-cols-2">
        <label className={labelClass}>
          <LocalizedText value={"ui.country"} />
          <span className="relative block">
            {flagUrl && (
              <img
                src={flagUrl}
                alt=""
                className="pointer-events-none absolute top-[calc(50%+3px)] left-3.5 h-3.5 w-5 -translate-y-1/2 object-contain"
              />
            )}
            <select
              value={draft.countryCode ?? ""}
              onChange={(event) =>
                patch({
                  countryCode: event.target.value,
                  cityId: null,
                  city: "",
                  latitude: null,
                  longitude: null,
                })
              }
              className={flagUrl ? `${fieldClass} pl-10!` : fieldClass}
              disabled={status !== "ready"}
            >
              {!country && (
                <option value={draft.countryCode ?? ""}>
                  {status === "loading"
                    ? translateUi("ui.loading")
                    : draft.countryCode || translateUi("ui.selectACountry")}
                </option>
              )}
              {countries.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </span>
        </label>
        <label className={labelClass}>
          <LocalizedText value={"ui.city"} />
          <select
            value={selectedCityId}
            onChange={(event) => {
              const city = cities.find((item) => item.id === Number(event.target.value));
              patch({
                cityId: city?.id ?? null,
                city: city?.canonicalName ?? "",
                latitude: null,
                longitude: null,
              });
            }}
            className={fieldClass}
            disabled={status !== "ready" || !country}
          >
            <option value="">{translateUi("ui.chooseACity")}</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {status === "error" && (
        <p role="alert" className="text-xs text-red-600">
          <LocalizedText value={"ui.failedToLoadCountriesAndCities"} />
        </p>
      )}
      {error === "city" && (
        <p role="alert" className="text-xs text-red-600">
          <LocalizedText value={"ui.selectACity"} />
        </p>
      )}
      {selectedCity && (
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <LocalizedText value={"ui.businessCurrency"} /> {country?.currencyCode}
          {country?.currencySymbol ? ` (${country.currencySymbol})` : ""}{" "}
          <LocalizedText value={"ui.branchTimeZone"} /> {selectedCity.timeZone ?? country?.timeZone}
        </p>
      )}
      <TextField
        label={translateUi("ui.exactAddressStreetBuilding")}
        required
        value={draft.address}
        onChange={(address) => patch({ address, latitude: null, longitude: null })}
        placeholder={translateUi("ui.eG45NizamiStreet")}
      />
      {error === "address" && (
        <p role="alert" className="text-xs text-red-600">
          {individual
            ? translateUi("ui.enterTheMasterSWorkAddress")
            : translateUi("ui.enterTheExactAddressOfTheBranch")}
        </p>
      )}
      <GoogleLocationPicker
        address={draft.address}
        city={draft.city}
        country={country?.name ?? ""}
        latitude={draft.latitude}
        longitude={draft.longitude}
        onSelect={({ lat, lng, address }) =>
          patch({ latitude: lat, longitude: lng, ...(address ? { address } : {}) })
        }
      />
    </div>
  );
}

function InteriorPane({
  photos,
  upload,
  remove,
}: {
  photos: string[];
  upload: (files: FileList | null, kind: "logo" | "photos") => void;
  remove: (index: number) => void;
}) {
  const translateUi = useCustomerText();
  const photoType = "İnteryer";
  return (
    <div className="space-y-4">
      <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 p-4 text-center hover:border-amber-400 hover:bg-amber-50/20">
        <ImagePlus className="mb-2 text-amber-600" size={25} />
        <strong className="text-xs">
          {translateUi(photoType)} <LocalizedText value={"ui.clickToDownloadImages"} />
        </strong>
        <span className="mt-1 text-[11px] text-slate-400">
          <LocalizedText value={"ui.pngJpgWebpYouCanSelectMultiple"} />
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          className="sr-only"
          onChange={(event) => {
            upload(event.target.files, "photos");
            event.target.value = "";
          }}
        />
      </label>
      <p className="text-xs font-semibold">
        {translateUi(photoType)} <LocalizedText value={"ui.pictures"} />{" "}
        <span className="rounded-full bg-slate-100 px-2 py-0.5">{photos.length}</span>
      </p>
      {photos.length ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <div
              key={`${photo.slice(0, 30)}-${index}`}
              className="relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200"
            >
              <img src={photo} alt={`${photoType} ${index + 1}`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`${index + 1} ${translateUi("ui.deleteThePicture")}`}
                className="absolute top-1.5 right-1.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-rose-600 shadow"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={translateUi("ui.noPhotosAddedYet")} compact />
      )}
    </div>
  );
}

function SocialPane({ children }: { children: ReactNode }) {
  return <div className="space-y-4">{children}</div>;
}

export default function BranchFormDialog({
  open,
  initial,
  individual = false,
  creating = !initial,
  server = false,
  saveError,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Branch;
  individual?: boolean;
  creating?: boolean;
  server?: boolean;
  saveError?: string;
  onClose: () => void;
  onSave: (value: Branch) => void;
}) {
  const translateUi = useCustomerText();
  const { countries, status } = useProfileLocations();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(initial, individual));
  const [tab, setTab] = useState<Tab>("main");
  const [error, setError] = useState("");
  const [mediaError, setMediaError] = useState("");
  function patch(value: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...value }));
    setError("");
  }
  async function upload(files: FileList | null, kind: "logo" | "photos") {
    if (!files?.length) return;
    setMediaError("");
    try {
      const selected = Array.from(files);
      if (kind === "photos" && draft.photos.length + selected.length > 8)
        throw new Error("Ən çox 8 şəkil əlavə edə bilərsiniz.");
      const images = await Promise.all(selected.map(imageToDataUrl));
      if (images.some((image) => image.length > 550_000))
        throw new Error("Şəkil çox böyükdür. Daha kiçik şəkil seçin.");
      patch(kind === "logo" ? { logo: images[0] } : { photos: [...draft.photos, ...images] });
    } catch (issue) {
      setMediaError(issue instanceof Error ? issue.message : "Şəkil yüklənmədi.");
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setTab("main");
      setError("name");
      return;
    }
    const country = countries.find((item) => item.code === draft.countryCode);
    const city = country?.cities.find(
      (item) => item.id === draft.cityId || item.canonicalName === draft.city,
    );
    if (!city) {
      setTab("address");
      setError("city");
      return;
    }
    if (!draft.address.trim()) {
      setTab("address");
      setError("address");
      return;
    }
    const invalidDay = branchWeekdays.find(
      ([key]) =>
        !draft.scheduleDays[key].isOff && draft.scheduleDays[key].open >= draft.scheduleDays[key].close,
    );
    if (invalidDay) {
      setTab("schedule");
      setError("schedule");
      return;
    }
    const firstWorking = branchWeekdays.map(([key]) => draft.scheduleDays[key]).find((day) => !day.isOff);
    const phones = draft.phones.map(fullPhone).filter(Boolean);
    const { ...values } = draft;
    onSave({
      ...values,
      id: initial?.id ?? crypto.randomUUID(),
      name: draft.name.trim(),
      address: draft.address.trim(),
      city: city.canonicalName,
      cityId: city.id,
      countryCode: country?.code,
      phone: phones[0] ?? "",
      phones,
      hours: firstWorking ? `${firstWorking.open} – ${firstWorking.close}` : "İstirahət",
      whatsapp: fullPhone(draft.whatsapp ?? ""),
      mapUrl:
        draft.latitude != null && draft.longitude != null
          ? `https://www.google.com/maps/search/?api=1&query=${draft.latitude},${draft.longitude}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([draft.address, city.name, country?.name].filter(Boolean).join(", "))}`,
    });
  }
  return (
    <BusinessEntryDialog
      open={open}
      title={
        individual
          ? creating
            ? translateUi("ui.addANewCustomMaster")
            : translateUi("ui.editIndependentSpecialistProfile")
          : creating
            ? translateUi("ui.addNewBranch")
            : translateUi("ui.editBranch")
      }
      description={
        individual
          ? translateUi("ui.customCraftsmanProfileServicesAddressInteriorPhotos")
          : translateUi("ui.includeBranchInformationInteriorPhotosAndBusiness")
      }
      onClose={onClose}
      width="large"
      scrollContent
      bodyPadding={false}
    >
      <nav
        aria-label={
          individual ? translateUi("ui.personalMasterInformation") : translateUi("ui.branchInformation")
        }
        className="min-w-0 shrink-0 overflow-x-auto px-5 pb-2 sm:px-7"
      >
        <BusinessTabRail centered>
          {tabs.map((item) => (
            <BusinessTabButton
              key={item.id}
              guide={item.id === "schedule" ? "branch.schedule" : undefined}
              active={tab === item.id}
              onClick={() => setTab(item.id)}
              count={item.id === "interior" ? draft.photos.length : undefined}
            >
              {translateUi(item.label)}
            </BusinessTabButton>
          ))}
        </BusinessTabRail>
      </nav>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 sm:px-7">
          {tab === "main" && (
            <MainPane
              draft={draft}
              patch={patch}
              upload={upload}
              error={error}
              individual={individual}
              server={server}
            />
          )}
          {tab === "address" && (
            <AddressPane
              draft={draft}
              patch={patch}
              error={error}
              individual={individual}
              countries={countries}
              status={status}
            />
          )}
          {tab === "interior" && (
            <InteriorPane
              photos={draft.photos}
              upload={upload}
              remove={(index) => patch({ photos: draft.photos.filter((_, current) => current !== index) })}
            />
          )}
          {tab === "schedule" && (
            <>
              <BranchSchedulePane
                days={draft.scheduleDays}
                onChange={(scheduleDays) => patch({ scheduleDays })}
              />
              {error === "schedule" && (
                <p role="alert" className="mt-2 text-xs text-red-600">
                  <LocalizedText value={"ui.closingTimeMustBeAfterOpeningTime"} />
                </p>
              )}
            </>
          )}
          {tab === "messengers" && (
            <SocialPane>
              <label className={labelClass}>
                <LocalizedText value={"ui.whatsappNumber"} />
                <PhoneInput value={draft.whatsapp ?? ""} onChange={(whatsapp) => patch({ whatsapp })} />
                <span className="mt-1 block text-[11px] font-normal text-slate-400">
                  <LocalizedText value={"ui.customers"} />{" "}
                  {individual ? translateUi("ui.ofTheMaster") : translateUi("ui.ofTheBranch")}{" "}
                  <LocalizedText value={"ui.heCanWriteToTheWhatsappNumber"} />
                </span>
              </label>
              <TextField
                label={translateUi("ui.telegramUsername")}
                value={draft.telegram ?? ""}
                onChange={(telegram) => patch({ telegram })}
                prefix="t.me/"
                placeholder={individual ? "usta_adi" : "filial_adi"}
              />
            </SocialPane>
          )}
          {tab === "socials" && (
            <SocialPane>
              <TextField
                label={translateUi("ui.instagramPage")}
                value={draft.instagram ?? ""}
                onChange={(instagram) => patch({ instagram })}
                prefix="instagram.com/"
                placeholder={translateUi("ui.username")}
              />
              <TextField
                label={translateUi("ui.facebookPage")}
                value={draft.facebook ?? ""}
                onChange={(facebook) => patch({ facebook })}
                prefix="facebook.com/"
                placeholder={translateUi("ui.pageName")}
              />
              <TextField
                label={translateUi("ui.tiktokAccount")}
                value={draft.tiktok ?? ""}
                onChange={(tiktok) => patch({ tiktok })}
                prefix="tiktok.com/@"
                placeholder={translateUi("ui.username")}
              />
              <TextField
                label={translateUi("ui.linkedinPage")}
                value={draft.linkedin ?? ""}
                onChange={(linkedin) => patch({ linkedin })}
                prefix="linkedin.com/"
                placeholder={translateUi("ui.pageName")}
              />
            </SocialPane>
          )}
          {(mediaError || saveError) && (
            <p role="alert" className="mt-3 text-xs text-red-600">
              {translateUi(mediaError || saveError || "")}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-3 min-[430px]:flex-row min-[430px]:justify-end sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-5 text-sm font-semibold"
          >
            <LocalizedText value={"ui.cancel"} />
          </button>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 text-sm font-bold"
          >
            {creating
              ? individual
                ? translateUi("ui.createIndependentSpecialistProfile")
                : translateUi("ui.addBranch")
              : translateUi("ui.save")}
          </button>
        </div>
      </form>
    </BusinessEntryDialog>
  );
}
