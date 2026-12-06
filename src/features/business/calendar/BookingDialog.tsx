import { businessLabelClass } from "../components/BusinessField";
import { useState, type FormEvent } from "react";
import { CalendarDays, Check, ChevronDown, Scissors, Search, UserRound, Wallet } from "lucide-react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import { type Booking, type BookingStatus } from "./bookings";
import type { Client } from "../clients/clients";
import type { Service, ServiceCategory } from "../services/services";
import type { StaffMember } from "../staff/staff";
import AzPhoneInput from "../components/AzPhoneInput";
import BusinessDatePicker from "../components/BusinessDatePicker";
import { paymentLabels, type PaymentMethod } from "../pos/pos";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const inputClass = "mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-brand-primary/30";
const textareaClass = `${inputClass} h-auto resize-none py-3 font-normal leading-relaxed`;

export default function BookingDialog({ initial, businessId, branchId, date, time, masterName, staff, clients, services, categories, bookings, onClose, onSave, onDelete }: { initial?: Booking; businessId?: string; branchId?: string; date: string; time: string; masterName?: string; staff: StaffMember[]; clients: Client[]; services: Service[]; categories: ServiceCategory[]; bookings: Booking[]; onClose: () => void; onSave: (booking: Booking, method?: PaymentMethod) => Promise<string | null> | string | null; onDelete: (id: string) => Promise<string | null> | string | null }) {
  const translateUi = useCustomerText();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const matchedClient = clients.find((client) => client.id === initial?.clientId || (initial?.phone && client.phone.replace(/\D/g, "") === initial.phone.replace(/\D/g, "")) || (initial?.clientName && client.name.toLocaleLowerCase("az-AZ") === initial.clientName.toLocaleLowerCase("az-AZ")));
  const [clientId, setClientId] = useState(matchedClient?.id ?? "");
  const [clientMode, setClientMode] = useState<"existing" | "new">(initial && !matchedClient ? "new" : clients.length ? "existing" : "new");
  const [clientName, setClientName] = useState(initial?.clientName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientQuery, setClientQuery] = useState("");
  const matchingClients = clients.filter((client) => {
    const query = clientQuery.trim().toLocaleLowerCase("az-AZ");
    const digits = query.replace(/\D/g, "");
    return !query || `${client.name} ${client.phone} ${client.email}`.toLocaleLowerCase("az-AZ").includes(query) || (digits.length > 2 && client.phone.replace(/\D/g, "").includes(digits));
  });
  const [serviceId, setServiceId] = useState(initial?.serviceId ?? services.find((service) => service.name === initial?.service)?.id ?? "");
  const [serviceName, setServiceName] = useState(initial?.service ?? "");
  const [duration, setDuration] = useState(initial?.durationMinutes ?? 0);
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [bookingDate, setBookingDate] = useState(initial?.date ?? date);
  const [bookingTime, setBookingTime] = useState(initial?.time ?? time);
  const selectedMaster = initial?.masterName ?? masterName ?? staff[0]?.name ?? "";
  const selectedStaff = staff.find((member) => member.name === selectedMaster);
  const availableServices = selectedStaff ? services.filter((service) => service.staffIds.includes(selectedStaff.id)) : [];
  const [servicePickerOpen, setServicePickerOpen] = useState(false);
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceCategory, setServiceCategory] = useState("all");
  const matchingServices = availableServices.filter((service) => (serviceCategory === "all" || service.categoryId === serviceCategory) && service.name.toLocaleLowerCase("az-AZ").includes(serviceQuery.trim().toLocaleLowerCase("az-AZ")));
  const [status, setStatus] = useState<BookingStatus>(initial?.status ?? "Təsdiqləndi");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? "cash");
  const showPayment = status === "Tamamlandı";
  const startMinutes = (value: string) => { const [hours, minutes] = value.split(":").map(Number); return hours * 60 + minutes; };
  const selectedService = services.find((service) => service.id === serviceId);
  const serviceDuration = (service: Service) => selectedStaff ? service.staffOverrides?.[selectedStaff.id]?.duration ?? service.duration : service.duration;
  const servicePrice = (service: Service) => selectedStaff ? service.staffOverrides?.[selectedStaff.id]?.price ?? service.price : service.price;
  const conflict = selectedMaster && bookingDate && bookingTime && status !== "Ləğv edildi" ? bookings.find((booking) => {
    if (booking.id === initial?.id || booking.date !== bookingDate || booking.status === "Ləğv edildi" || booking.masterName !== selectedMaster) return false;
    if (selectedService?.format === "group" && booking.serviceId === serviceId && booking.time === bookingTime) return false;
    const requestedStart = startMinutes(bookingTime);
    const occupiedStart = startMinutes(booking.time);
    return requestedStart < occupiedStart + booking.durationMinutes && occupiedStart < requestedStart + duration;
  }) : undefined;
  function chooseNewClient() { setClientMode("new"); setClientId(""); setClientName(""); setPhone(""); }
  function chooseClient(id: string) { const client = clients.find((item) => item.id === id); setClientId(id); if (client) { setClientName(client.name); setPhone(client.phone); } }
  function chooseService(id: string) { const service = availableServices.find((item) => item.id === id); if (!service) return; setServiceId(id); setServiceName(service.name); setDuration(serviceDuration(service)); setPrice(servicePrice(service)); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmDelete || busy) return;
    const data = new FormData(event.currentTarget);
    if (initial?.paymentMethod) {
      setBusy(true);
      try {
        const issue = await onSave({ ...initial, note: String(data.get("note") ?? "").trim() });
        if (issue) setError(issue);
      } finally { setBusy(false); }
      return;
    }
    if (!serviceId || (!initial && !availableServices.some((service) => service.id === serviceId))) { setError(translateUi("Bu ustanın xidmətini seçin.")); return; }
    const booking: Booking = {
      businessId: initial?.businessId ?? businessId,
      branchId: initial?.branchId ?? branchId,
      customerEmail: initial?.customerEmail,
      paymentMethod: initial?.paymentMethod,
      paymentAccountId: initial?.paymentAccountId,
      id: initial?.id ?? crypto.randomUUID(),
      clientId: clientId || undefined,
      serviceId: serviceId || undefined,
      clientName: String(data.get("clientName") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      service: String(data.get("service") || "").trim(),
      masterName: String(data.get("masterName") || "").trim(),
      date: String(data.get("date") || ""),
      time: String(data.get("time") || ""),
      durationMinutes: Number(data.get("durationMinutes")),
      price: Number(data.get("price")),
      status: String(data.get("status")) as BookingStatus,
      source: initial?.source ?? "manual",
      note: String(data.get("note") || "").trim(),
    };
    setBusy(true);
    try {
      const validationError = await onSave(booking, paymentMethod);
      if (validationError) setError(validationError);
    } finally { setBusy(false); }
  }

  if (initial?.paymentMethod) return <BusinessFormDialog title={translateUi("Qəbul məlumatları və idarəetmə")} description={`${initial.clientName} • ${initial.date} ${initial.time}`} onClose={onClose} size="large">
    <form onSubmit={submit} className="space-y-4 text-sm">
      <p>{initial.service} · {initial.masterName} · {initial.price.toFixed(2)} ₼</p>
      <label className={businessLabelClass}>
        <LocalizedText value="Qeyd" />
        <textarea name="note" className={textareaClass} defaultValue={initial.note} maxLength={2000} rows={3} />
      </label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-brand-primary px-4 font-bold disabled:opacity-50">
        <LocalizedText value={busy ? "Saxlanır…" : "Yadda saxla"} />
      </button>
    </form>
  </BusinessFormDialog>;

  return <BusinessFormDialog title={initial ? translateUi("Qəbul məlumatları və idarəetmə") : translateUi("Yeni qəbul əlavə et")} description={initial ? `${initial.clientName} • ${initial.date}` : translateUi("Müştəri, xidmət və vaxt detallarını daxil edin")} onClose={onClose} size="large">
    <form onSubmit={submit} className="space-y-4 text-sm">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10"><UserRound size={20} /></span>
        <span className="min-w-0 flex-1"><span className="block text-xs text-slate-300">{translateUi("Seçilmiş usta")}</span><strong className="block truncate font-semibold">{selectedMaster || translateUi("Usta seçilməyib")}</strong></span>
        <span className="hidden rounded-full bg-brand-primary px-2.5 py-1 text-xs font-semibold text-slate-900 sm:inline-flex">{availableServices.length} {translateUi("xidmət")}</span>
      </div>
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-2 font-bold text-slate-900"><span className="flex size-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm"><UserRound size={17} /></span><LocalizedText value={"Müştəri *"} /></span><div className="inline-flex max-w-full rounded-xl bg-slate-200 p-1 text-xs font-semibold"><button type="button" onClick={() => setClientMode("existing")} className={`min-h-9 rounded-lg px-2.5 sm:px-3 ${clientMode === "existing" ? "bg-white shadow-sm" : "text-slate-600"}`}><LocalizedText value={"Mövcud müştəri"} /></button><button type="button" onClick={chooseNewClient} className={`min-h-9 rounded-lg px-2.5 sm:px-3 ${clientMode === "new" ? "bg-white shadow-sm" : "text-slate-600"}`}><LocalizedText value={"+ Yeni müştəri"} /></button></div></div>
        {clientMode === "existing" ? <><button type="button" onClick={() => { setClientQuery(""); setClientPickerOpen(true); }} className={`${inputClass} flex items-center justify-between gap-3 text-left hover:border-slate-400`}><span className="min-w-0 flex-1 truncate">{clientId ? clientName : `${translateUi("Siyahıdan müştəri seçin")} (${clients.length})`}</span><ChevronDown size={18} className="shrink-0 text-slate-500" /></button>{clientId && <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"><span className="rounded-md bg-slate-100 px-2 py-1 font-semibold">{phone || translateUi("Nömrəsiz")}</span><span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">{translateUi("Depozit:")} {Math.max(0, clients.find((item) => item.id === clientId)?.ledger.filter((item) => item.account === "deposit").reduce((sum, item) => sum + item.amount, 0) ?? 0).toFixed(2)} ₼</span><span className="rounded-md bg-amber-50 px-2 py-1 font-semibold text-amber-700"><LocalizedText value={"Keşbek:"} /> {Math.max(0, clients.find((item) => item.id === clientId)?.ledger.filter((item) => item.account === "cashback").reduce((sum, item) => sum + item.amount, 0) ?? 0).toFixed(2)} ₼</span></div>}</> : <div className="grid gap-3 sm:grid-cols-2"><label className={businessLabelClass}><LocalizedText value={"Müştərinin adı və soyadı *"} /><input required maxLength={100} autoFocus value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder={translateUi("Məs: Aysel Məmmədova")} className={inputClass} /></label><label className={businessLabelClass}><LocalizedText value={"Əlaqə nömrəsi"} /><AzPhoneInput value={phone} onValueChange={setPhone} /></label></div>}
        <input type="hidden" name="clientName" value={clientName} /><input type="hidden" name="phone" value={phone} />
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-200 p-3.5 sm:p-4">
        <h3 className="flex items-center gap-2 font-bold text-slate-900"><span className="flex size-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Scissors size={17} /></span>{translateUi("Xidmət")}</h3>
        <div className={businessLabelClass}><LocalizedText value={"Xidmət *"} /><button type="button" onClick={() => { setServiceQuery(""); setServiceCategory("all"); setServicePickerOpen(true); }} className={`${inputClass} flex items-center justify-between gap-3 text-left hover:border-slate-400`}><span className="min-w-0 flex-1 truncate">{serviceName || translateUi("Xidmət seçin")}</span><ChevronDown size={18} className="shrink-0 text-slate-500" /></button><input type="hidden" name="service" value={serviceName} /><input type="hidden" name="masterName" value={selectedMaster} /></div>
        {selectedService && <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-600"><span className="rounded-lg bg-slate-100 px-2.5 py-1.5">{serviceDuration(selectedService)} {translateUi("dəq")}</span><span className="rounded-lg bg-slate-100 px-2.5 py-1.5">{servicePrice(selectedService)} ₼</span></div>}
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-200 p-3.5 sm:p-4"><h3 className="flex items-center gap-2 font-bold text-slate-900"><span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><CalendarDays size={17} /></span>{translateUi("Tarix və vaxt")}</h3><div className="grid gap-3 sm:grid-cols-3"><div className="block min-w-0 font-semibold"><LocalizedText value={"Tarix *"} /><BusinessDatePicker name="date" label={translateUi("Qəbul tarixi")} value={bookingDate} onChange={setBookingDate} /></div><label className="block min-w-0 font-semibold"><LocalizedText value={"Başlama vaxtı *"} /><select name="time" required value={bookingTime} onChange={(event) => setBookingTime(event.target.value)} className={inputClass}>{bookingTime && !Array.from({ length: 56 }, (_, index) => { const minutes = 8 * 60 + index * 15; return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; }).includes(bookingTime) && <option value={bookingTime}>{bookingTime}</option>}{Array.from({ length: 56 }, (_, index) => { const minutes = 8 * 60 + index * 15; const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; return <option key={value} value={value}>{value}</option>; })}</select></label><label className="block min-w-0 font-semibold"><LocalizedText value={"Müddət (dəq)"} /><select name="durationMinutes" required value={duration || ""} onChange={(event) => setDuration(Number(event.target.value))} className={inputClass}><option value="" disabled>{translateUi("Əvvəlcə xidmət seçin")}</option>{![15, 30, 45, 60, 90, 120, 180].includes(duration) && <option value={duration}>{duration} {translateUi("dəq")}</option>}{[15, 30, 45, 60, 90, 120, 180].map((minutes) => <option key={minutes} value={minutes}>{minutes} {translateUi("dəq")}</option>)}</select></label></div><p className="text-xs text-slate-500">{translateUi("Müddət xidmətə görə avtomatik doldurulur; lazım olsa dəyişə bilərsiniz.")}</p></section>
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4"><h3 className="flex items-center gap-2 font-bold text-slate-900"><span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wallet size={17} /></span>{translateUi("Xidmətin qiyməti və statusu")}</h3><div className="grid gap-3 sm:grid-cols-2"><label className={businessLabelClass}><LocalizedText value={"Xidmətin qiyməti (₼) *"} /><input name="price" required type="number" min="0" max="100000" step="0.5" value={price} onChange={(event) => setPrice(Number(event.target.value))} className={inputClass} /></label><label className={businessLabelClass}><LocalizedText value={"Qəbulun statusu"} /><select name="status" value={status} onChange={(event) => { const next = event.target.value as BookingStatus; setStatus(next); }} className={inputClass}>{(["Təsdiqləndi", "Gözlənilir", "Gəldi", "Xidmət göstərilir", "Tamamlandı", "Gəlmədi", "Ləğv edildi"] as BookingStatus[]).map((item) => <option key={item} value={item}>{item === "Gəldi" ? translateUi("Gəldi (Salondadır)") : translateUi(item)}</option>)}</select></label></div>
      {conflict && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"><strong className="block text-sm text-rose-900"><LocalizedText value={"Bu vaxt aralığında ustanın artıq qəbulu var!"} /></strong><span className="mt-1 block">{conflict.time} — {conflict.clientName} ({conflict.service})</span><span className="mt-1 block"><LocalizedText value={"Başqa saat və ya başqa usta seçin."} /></span></div>}
      {!showPayment && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600"><span><LocalizedText value={"Bu ön ödəniş deyil. Ödəniş xidmət tamamlandıqdan sonra qeyd olunur."} /></span><button type="button" onClick={() => { setStatus("Tamamlandı"); }} className="cursor-pointer font-semibold text-amber-700 underline"><LocalizedText value={"Xidməti bitir və ödənişi qəbul et"} /></button></div>}
      {showPayment && <fieldset className="rounded-2xl border border-slate-200 bg-white p-3.5"><div className="mb-2 flex items-center justify-between gap-2"><legend className="font-bold"><LocalizedText value={"Ödəniş üsulu"} /></legend><span className="text-xs text-slate-500"><LocalizedText value={"Hesablaşma kanalı"} /></span></div><p className="mb-3 text-xs text-slate-500">{translateUi("Xidmət tamamlandıqda ödəniş üsulunu seçin.")}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(Object.keys(paymentLabels) as PaymentMethod[]).map((method) => <button key={method} type="button" aria-pressed={paymentMethod === method} onClick={() => setPaymentMethod(method)} className={`min-h-10 cursor-pointer rounded-xl border p-2 text-xs font-semibold ${paymentMethod === method ? "border-amber-400 bg-amber-50" : "border-slate-200 bg-white"}`}>{method === "terminal" ? "POS-Terminal" : method === "bonus" ? translateUi("Keşbek / Bonus") : translateUi(paymentLabels[method])}</button>)}</div>{initial?.paymentMethod && <p className="mt-2 text-xs text-slate-500"><LocalizedText value={"Bu qəbulun ödənişi qeydə alınıb."} /></p>}</fieldset>}
      </section>
      <label className={businessLabelClass}><LocalizedText value={"Qeyd və şərhlər"} /><textarea name="note" defaultValue={initial?.note} rows={2} maxLength={500} className={textareaClass} placeholder={translateUi("Xüsusi istəklər, allergiyalar və ya qeydlər...")} /></label>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"><LocalizedText value={error} /></p>}
      {confirmDelete && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"><LocalizedText value={"Bu qəbulu silmək istəyirsiniz?"} /></p>}
      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.04)] sm:-mx-7 sm:flex-row sm:flex-wrap sm:justify-end sm:px-7">{initial && (confirmDelete ? <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const issue = await onDelete(initial.id); if (issue) setError(issue); } finally { setBusy(false); } }} className="min-h-10 cursor-pointer rounded-xl bg-red-600 px-4 font-bold text-white disabled:opacity-50"><LocalizedText value={"Silməyi təsdiqlə"} /></button> : <button type="button" disabled={busy} onClick={() => setConfirmDelete(true)} className="min-h-10 cursor-pointer rounded-xl bg-red-50 px-4 font-semibold text-red-700 sm:mr-auto"><LocalizedText value={"Sil"} /></button>)}{(!initial || confirmDelete) && <button type="button" disabled={busy} onClick={confirmDelete ? () => setConfirmDelete(false) : onClose} className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-4 font-semibold">{confirmDelete ? translateUi("İmtina") : translateUi("Ləğv et")}</button>}{!confirmDelete && initial && status !== "Tamamlandı" && <button type="button" disabled={busy} onClick={() => { setStatus("Tamamlandı"); }} className="min-h-10 cursor-pointer rounded-xl bg-emerald-600 px-4 font-bold text-white"><LocalizedText value={"Tamamla"} /></button>}{!confirmDelete && <button type="submit" disabled={busy || Boolean(conflict)} className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 font-bold disabled:cursor-not-allowed disabled:opacity-50">{busy ? translateUi("Saxlanır…") : initial ? translateUi("Yadda saxla") : translateUi("Qəbula əlavə et")}</button>}</div>
    </form>
    {clientPickerOpen && <BusinessFormDialog title={translateUi("Müştəri seçin")} description={translateUi("Ad və ya telefon nömrəsi ilə axtarın")} onClose={() => setClientPickerOpen(false)} size="medium" scrollContent>
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-1 text-xs">
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-brand-primary/30"><Search size={17} className="shrink-0 text-slate-400" /><input autoFocus value={clientQuery} onChange={(event) => setClientQuery(event.target.value)} placeholder={translateUi("Ad və ya telefonla axtarış...")} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <span className="text-slate-500">{matchingClients.length} {translateUi("müştəri")}</span>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">{matchingClients.map((client) => <button key={client.id} type="button" onClick={() => { chooseClient(client.id); setError(""); setClientPickerOpen(false); }} className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${clientId === client.id ? "border-brand-primary bg-brand-primary/10" : "border-slate-200 hover:bg-slate-50"}`}><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">{client.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("az-AZ")}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-slate-900">{client.name}</strong><small className="block truncate text-slate-500">{client.phone || client.email || translateUi("Nömrəsiz")}</small></span>{clientId === client.id && <Check size={18} className="shrink-0 text-emerald-600" />}</button>)}{!matchingClients.length && <p className="py-8 text-center text-slate-500">{translateUi("Müştəri tapılmadı")}</p>}</div>
        <div className="flex justify-between gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={() => { chooseNewClient(); setClientPickerOpen(false); }} className="min-h-10 rounded-xl bg-brand-primary px-3 font-semibold">{translateUi("+ Yeni müştəri")}</button><button type="button" onClick={() => setClientPickerOpen(false)} className="min-h-10 rounded-xl bg-slate-100 px-4 font-semibold">{translateUi("Bağla")}</button></div>
      </div>
    </BusinessFormDialog>}
    {servicePickerOpen && <BusinessFormDialog title={translateUi("Xidmət seçin")} description={selectedMaster} onClose={() => setServicePickerOpen(false)} size="medium" scrollContent>
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-1 text-xs"><label className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3"><Search size={16} className="text-slate-400" /><input autoFocus value={serviceQuery} onChange={(event) => setServiceQuery(event.target.value)} placeholder={translateUi("Xidmət adına görə axtarış...")} className="min-w-0 flex-1 outline-none" /></label>
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1"><button type="button" onClick={() => setServiceCategory("all")} className={`shrink-0 rounded-xl px-3 py-2 font-semibold ${serviceCategory === "all" ? "bg-slate-900 text-white" : "bg-slate-100"}`}>{translateUi("Bütün xidmətlər")}</button>{[...new Set(availableServices.map((service) => service.categoryId))].map((categoryId) => <button key={categoryId} type="button" onClick={() => setServiceCategory(categoryId)} className={`shrink-0 rounded-xl px-3 py-2 font-semibold ${serviceCategory === categoryId ? "bg-slate-900 text-white" : "bg-slate-100"}`}>{categories.find((category) => category.id === categoryId)?.name ?? translateUi("Xidmətlər")}</button>)}</div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">{matchingServices.map((service) => <button key={service.id} type="button" onClick={() => { chooseService(service.id); setError(""); setServicePickerOpen(false); }} className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border p-3 text-left ${serviceId === service.id ? "border-amber-400 bg-amber-50" : "border-slate-200 hover:bg-slate-50"}`}><span className="min-w-0"><strong className="block truncate">{service.name}</strong><small className="text-slate-500">{categories.find((category) => category.id === service.categoryId)?.name} · {serviceDuration(service)} {translateUi("dəq")}</small></span><span className="flex shrink-0 items-center gap-2"><strong>{servicePrice(service)} ₼</strong>{serviceId === service.id && <Check size={17} className="text-emerald-600" />}</span></button>)}{!matchingServices.length && <p className="py-8 text-center text-slate-500">{availableServices.length ? translateUi("Uyğun xidmət tapılmadı") : translateUi("Bu ustaya xidmət təyin edilməyib")}</p>}</div>
        <div className="flex justify-end border-t border-slate-100 pt-3"><button type="button" onClick={() => setServicePickerOpen(false)} className="min-h-10 rounded-xl bg-slate-100 px-4 font-semibold">{translateUi("Bağla")}</button></div></div>
    </BusinessFormDialog>}
  </BusinessFormDialog>;
}
