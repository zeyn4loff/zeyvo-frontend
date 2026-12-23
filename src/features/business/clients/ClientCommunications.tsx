import { Consent } from "../Automation";
import { useRef, useState } from "react";
import { showToast } from "@/components/common/toast";
import { MessageSquare, Send } from "lucide-react";
import { balance, phoneDigits, type Client, type ClientMessage, type ClientMessageTemplate } from "./clients";
import { clientBox, clientField } from "./clientProfileStyles";
import { sendClientMessage } from "./clientsApi";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";
import { useLanguage } from "@/features/locale/language";

const builtIns: ClientMessageTemplate[] = [
  {
    id: "welcome",
    name: "Salamlama",
    text: "Salam, {ad}! {biznes} komandası sizi salamlayır. Sizə necə kömək edə bilərik?",
  },
  {
    id: "reminder",
    name: "Vizit xatırlatması",
    text: "Salam, {ad}! Sizə xatırladırıq ki, {biznes}-də qeydiyyatınız var. Gəlişinizi təsdiq edə bilərsinizmi? Sizi gözləyirik!",
  },
  {
    id: "thanks",
    name: "Təşəkkür",
    text: "Salam, {ad}! Bizi seçdiyiniz üçün təşəkkür edirik. Xidmətimizdən razı qaldınızmı? Rəyiniz bizim üçün çox önəmlidir.",
  },
  {
    id: "birthday",
    name: "Ad günü təbriki",
    text: "Hörmətli {ad}, ad gününüz mübarək! {biznes} komandası sizə xoşbəxtlik arzulayır. Bu həftə ərzində sizi xüsusi endirim gözləyir.",
  },
  {
    id: "comeback",
    name: "Geri dönüş",
    text: "Salam, {ad}! Sizi çoxdandır görmürük. {mutexessis} sizi gözləyir, növbəti vizit üçün rahat vaxt seçin.",
  },
  {
    id: "deposit",
    name: "Depozit balansı",
    text: "Salam, {ad}! {biznes}-də depozit balansınız: {depozit}. Növbəti vizitdə istifadə edə bilərsiniz.",
  },
];

const variables = [
  { key: "ad", label: "Ad" },
  { key: "biznes", label: "Biznes adı" },
  { key: "mutexessis", label: "Mütəxəssis" },
  { key: "depozit", label: "Depozit" },
  { key: "endirim", label: "Endirim" },
];

function renderMessage(
  text: string,
  client: Client,
  businessName: string,
  staffName: string,
  fallback: string,
) {
  const values: Record<string, string> = {
    ad: client.name.trim().split(/\s+/)[0] || client.name,
    biznes: businessName,
    mutexessis: staffName || fallback,
    depozit: `${balance(client, "deposit").toFixed(2)} ₼`,
    endirim: `${client.discountPercent}%`,
  };
  return text.replace(/\{(ad|biznes|mutexessis|depozit|endirim)\}/g, (_, key: string) => values[key]);
}

export function ClientCommunications({
  client,
  businessName,
  staffName,
  persist,
  onEditInfo,
  onRefresh,
  serverBusinessId,
}: {
  client: Client;
  businessName: string;
  staffName: string;
  persist: (next: Client) => Promise<boolean>;
  onEditInfo: () => void;
  onRefresh: () => Promise<void>;
  serverBusinessId?: string;
}) {
  const translateUi = useCustomerText();
  const { language } = useLanguage();
  const dateLocale = { az: "az-AZ", ru: "ru-RU", tr: "tr-TR", en: "en-GB" }[language];
  const [channel, setChannel] = useState<ClientMessage["channel"]>("whatsapp");
  const [draft, setDraft] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [error, setError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const phone = phoneDigits(client.phone);
  const validPhone = /^\d{9}$/.test(phone);
  const custom = client.messageTemplates ?? [];
  const messages = client.messages ?? [];
  const rendered = renderMessage(draft, client, businessName, staffName, translateUi("ui.ourSpecialist"));
  const activeCustom = custom.find((item) => item.id === selectedTemplate);

  function insertVariable(key: string) {
    const element = textarea.current;
    const start = element?.selectionStart ?? draft.length;
    const end = element?.selectionEnd ?? draft.length;
    const token = `{${key}}`;
    setDraft(`${draft.slice(0, start)}${token}${draft.slice(end)}`);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  }
  async function saveTemplate() {
    const name = templateName.trim();
    if (!name || !draft.trim()) {
      setError("Şablon adı və mesaj mətni tələb olunur.");
      return;
    }
    if (custom.some((item) => item.name.toLocaleLowerCase("az-AZ") === name.toLocaleLowerCase("az-AZ"))) {
      setError("Bu adda şablon artıq var.");
      return;
    }
    const next = { id: crypto.randomUUID(), name, text: draft.trim() };
    if (await persist({ ...client, messageTemplates: [...custom, next] })) {
      setSelectedTemplate(next.id);
      setNaming(false);
      setTemplateName("");
      setError("");
      showToast(translateUi("ui.templateSaved"));
    }
  }
  async function sendMessage() {
    const text = rendered.trim();
    if (!validPhone || !text) {
      setError("Düzgün telefon nömrəsi və mesaj mətni daxil edin.");
      return;
    }
    if (serverBusinessId) {
      try {
        await sendClientMessage(serverBusinessId, client.id, text);
        await onRefresh();
        setDraft("");
        setSelectedTemplate(null);
        setError("");
        showToast(translateUi("ui.messageSentViaWhatsapp"));
        return;
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Mesaj göndərilmədi. WhatsApp bağlantısını yoxlayın.",
        );
        return;
      }
    }
    const address =
      channel === "whatsapp"
        ? `https://wa.me/994${phone}?text=${encodeURIComponent(text)}`
        : `sms:+994${phone}?body=${encodeURIComponent(text)}`;
    const opened = window.open(address, "_blank", "noopener,noreferrer");
    if (!opened && channel === "whatsapp") {
      setError("Mesaj tətbiqi açılmadı. Brauzerdə yeni pəncərələrə icazə verin.");
      return;
    }
    if (
      await persist({
        ...client,
        messages: [
          { id: crypto.randomUUID(), date: new Date().toISOString(), channel, text, status: "opened" },
          ...messages,
        ],
      })
    ) {
      setDraft("");
      setSelectedTemplate(null);
      setError("");
      showToast(translateUi("ui.messagingAppOpenedConfirmSendingThere"));
    }
  }

  return (
    <div className="mt-4 space-y-4 text-xs">
      {serverBusinessId && (
        <Consent key={serverBusinessId + client.id} id={serverBusinessId} client={client.id} />
      )}
      {serverBusinessId && (
        <div
          className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600"
          role="status"
        >
          <LocalizedText value={"ui.theMessageIsSentFromTheWhatsapp"} />
        </div>
      )}
      <section className={`${clientBox} flex flex-wrap items-center justify-between gap-3`}>
        <div className="min-w-0">
          <strong className="block truncate text-sm">{client.name}</strong>
          <p className={`mt-1 font-medium ${validPhone ? "text-slate-500" : "text-rose-600"}`}>
            {validPhone ? client.phone : translateUi("ui.thePhoneNumberIsIncorrectOrNot")}
          </p>
        </div>
        {validPhone ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400">
              <LocalizedText value={"ui.sendingChannel"} />
            </span>
            <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
              {(serverBusinessId ? (["whatsapp"] as const) : (["sms", "whatsapp"] as const)).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setChannel(item)}
                  aria-pressed={channel === item}
                  className={`h-8 rounded-lg px-4 ${channel === item ? "bg-white font-bold text-slate-900 shadow-sm" : "font-semibold text-slate-500"}`}
                >
                  {item === "sms" ? "SMS" : "WhatsApp"}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onEditInfo}
            className="min-h-9 rounded-xl bg-slate-100 px-3.5 font-bold"
          >
            <LocalizedText value={"ui.editNumber"} />
          </button>
        )}
      </section>
      <section className="space-y-2">
        <h3 className="font-bold text-slate-700">
          <LocalizedText value={"ui.readyMadeTemplates"} />
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[...builtIns, ...custom].map((item) => (
            <div
              key={item.id}
              className={`inline-flex items-center rounded-full border ${selectedTemplate === item.id ? "border-brand-primary bg-brand-primary text-slate-900" : "border-slate-200 bg-white text-slate-700"}`}
            >
              <button
                type="button"
                onClick={() => {
                  setDraft(custom.some((entry) => entry.id === item.id) ? item.text : translateUi(item.text));
                  setSelectedTemplate(item.id);
                  textarea.current?.focus();
                }}
                className="h-8 whitespace-nowrap px-3 font-semibold"
              >
                {custom.some((entry) => entry.id === item.id) ? item.name : translateUi(item.name)}
              </button>
              {custom.some((entry) => entry.id === item.id) && (
                <button
                  type="button"
                  aria-label={`${item.name} ${translateUi("ui.deleteTemplate")}`}
                  onClick={async () => {
                    if (
                      (await persist({
                        ...client,
                        messageTemplates: custom.filter((entry) => entry.id !== item.id),
                      })) &&
                      selectedTemplate === item.id
                    )
                      setSelectedTemplate(null);
                  }}
                  className="mr-1 flex size-6 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      <section className={`${clientBox} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="client-message-text" className="font-bold text-slate-700">
            <LocalizedText value={"ui.messageText"} />
          </label>
          <span className="text-[11px] font-medium text-slate-400">
            {rendered.length} <LocalizedText value={"ui.characters"} />
          </span>
        </div>
        <textarea
          id="client-message-text"
          ref={textarea}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={1000}
          rows={5}
          className={`${clientField} resize-none py-3 text-sm`}
          placeholder={translateUi("ui.writeYourMessageOrSelectATemplate")}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-slate-400">
            <LocalizedText value={"ui.variables"} />
          </span>
          {variables.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => insertVariable(item.key)}
              className="h-7 rounded-lg bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-600"
            >
              <LocalizedText value={item.label} />
            </button>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <strong className="text-[11px] font-semibold text-slate-500">
            <LocalizedText value={"ui.preview"} />
          </strong>
          <p
            className={`mt-2 whitespace-pre-wrap break-words leading-relaxed ${rendered.trim() ? "text-slate-800" : "text-slate-400"}`}
          >
            {rendered.trim() || translateUi("ui.theMessageWillAppearHere")}
          </p>
        </div>
        {naming && (
          <div className="flex flex-wrap gap-2">
            <input
              aria-label={translateUi("ui.theNameOfTheTemplate")}
              autoFocus
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              maxLength={60}
              placeholder={translateUi("ui.eGBirthdayWishes")}
              className={`${clientField} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={saveTemplate}
              className="min-h-10 rounded-xl bg-brand-primary px-3.5 font-bold"
            >
              <LocalizedText value={"ui.save"} />
            </button>
            <button
              type="button"
              onClick={() => setNaming(false)}
              className="min-h-10 rounded-xl bg-slate-100 px-3.5 font-bold"
            >
              <LocalizedText value={"ui.cancel2"} />
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-rose-700">
            <LocalizedText value={error} />
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            {activeCustom && (
              <button
                type="button"
                onClick={async () => {
                  if (
                    await persist({
                      ...client,
                      messageTemplates: custom.map((item) =>
                        item.id === activeCustom.id ? { ...item, text: draft.trim() } : item,
                      ),
                    })
                  ) {
                    setError("");
                    showToast(translateUi("ui.templateUpdated"));
                  }
                }}
                disabled={!draft.trim()}
                className="min-h-10 rounded-xl bg-slate-100 px-3.5 font-bold disabled:opacity-40"
              >
                <LocalizedText value={"ui.updateTheTemplate"} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setNaming(true)}
              disabled={!draft.trim()}
              className="min-h-10 rounded-xl bg-slate-100 px-3.5 font-bold disabled:opacity-40"
            >
              {activeCustom ? translateUi("ui.saveAsNewTemplate") : translateUi("ui.saveAsTemplate")}
            </button>
          </div>
          <button
            type="button"
            onClick={sendMessage}
            disabled={!validPhone || !rendered.trim()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-primary px-4 font-bold disabled:opacity-40"
          >
            <Send size={16} />
            {serverBusinessId
              ? translateUi("ui.sendViaWhatsapp")
              : channel === "whatsapp"
                ? translateUi("ui.openOnWhatsapp")
                : translateUi("ui.openInSms")}
          </button>
        </div>
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-bold">
          <LocalizedText value={"ui.messageHistory"} />{" "}
          <span className="font-semibold text-slate-400">({messages.length})</span>
        </h3>
        {messages.length ? (
          <div className="max-h-[360px] space-y-2 overflow-y-auto">
            {[...messages]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {item.channel === "sms" ? "SMS" : "WhatsApp"}
                    </span>
                    <time className="text-[11px] text-slate-400">
                      {new Date(item.date).toLocaleString(dateLocale)}
                    </time>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-slate-800">{item.text}</p>
                  <span className="mt-1.5 block text-[11px] font-medium text-slate-500">
                    {item.status === "opened"
                      ? translateUi("ui.openedInTheApp")
                      : item.status === "read"
                        ? translateUi("ui.read")
                        : item.status === "delivered"
                          ? translateUi("ui.delivered")
                          : item.status === "failed"
                            ? translateUi("ui.notSent")
                            : translateUi("ui.sent")}
                  </span>
                  <div className="mt-2 flex justify-end gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setChannel(item.channel);
                        setDraft(item.text);
                      }}
                      className="text-slate-500"
                    >
                      <LocalizedText value={"ui.sendAgain"} />
                    </button>
                    {item.status === "opened" && (
                      <button
                        type="button"
                        onClick={() =>
                          persist({ ...client, messages: messages.filter((entry) => entry.id !== item.id) })
                        }
                        className="text-rose-600"
                      >
                        <LocalizedText value={"ui.delete2"} />
                      </button>
                    )}
                  </div>
                </article>
              ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white py-8 text-center">
            <span className="mx-auto mb-2 flex size-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400">
              <MessageSquare size={20} />
            </span>
            <strong className="block text-slate-700">
              <LocalizedText value={"ui.noMessageHasBeenSentYet"} />
            </strong>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              <LocalizedText value={"ui.openedAndSentMessagesWillAppearHere"} />
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
