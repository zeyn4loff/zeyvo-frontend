import { useNavigate } from "react-router";
import { partnerPath } from "../partnerPath";
import { resolveActiveContext, selectActiveContext } from "../directory/activeContext";
import { useEffect, useState } from "react";
import { Bell, CalendarDays, Clock3, Star, Volume2, VolumeX, X } from "lucide-react";
import { showToast } from "@/components/common/toast";
import type { BusinessNotification } from "./businessNotifications";
import {
  answerIncomingStaffInvitation,
  fetchIncomingStaffInvitations,
  type ServerStaffInvitation,
} from "./staffInvitationApi";
import type { BusinessSession } from "../auth/businessSession";
import { fetchBookingNotifications, readBookingNotification } from "../calendar/bookingNotificationApi";
import { BOOKING_CHANGED_EVENT, subscribeToBookings } from "../calendar/bookingRealtime";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const notificationIcons = { booking: CalendarDays, review: Star, schedule: Clock3 };
let notificationAudio: AudioContext | null = null;

function formatNotificationDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return match ? `${match[3]}.${match[2]}.${match[1]} ${match[4]}:${match[5]}` : value;
}

function unlockNotificationSound(): void {
  try {
    notificationAudio ??= new AudioContext();
    if (notificationAudio.state === "suspended") void notificationAudio.resume();
  } catch {
    /* Audio is optional when the browser does not support it. */
  }
}

function playNotificationSound(): void {
  try {
    const audio = notificationAudio;
    if (!audio || audio.state !== "running") return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = "sine";
    tone.frequency.setValueAtTime(660, audio.currentTime);
    tone.frequency.setValueAtTime(880, audio.currentTime + 0.11);
    volume.gain.setValueAtTime(0.0001, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.3);
  } catch {
    /* Browser may block audio until the user interacts with the page. */
  }
}

export default function StaffInvitationInbox({
  session,
  businessId,
}: {
  email: string;
  session: BusinessSession;
  businessId?: string;
}) {
  const translateUi = useCustomerText();
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);
  const [retry, setRetry] = useState(0);
  const [invitationError, setInvitationError] = useState(false);
  const [notificationError, setNotificationError] = useState(false);
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("zeyvo-booking-sound") !== "off",
  );
  const [serverInvitations, setServerInvitations] = useState<ServerStaffInvitation[]>([]);
  const [notifications, setNotifications] = useState<BusinessNotification[]>([]);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (document.hidden) return;
      void fetchIncomingStaffInvitations()
        .then((items) => {
          if (active) {
            setServerInvitations(items);
            setInvitationError(false);
          }
        })
        .catch(() => {
          if (active) setInvitationError(true);
        });
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [session, retry]);
  useEffect(() => {
    if (!soundEnabled) return;
    const unlock = () => unlockNotificationSound();
    window.addEventListener("pointerup", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [soundEnabled]);
  useEffect(() => {
    if (!businessId) return;
    let active = true,
      connected = false,
      loading = false,
      queued = false;
    const announced = new Set<string>();
    let known: Set<string> | undefined;
    let unsubscribe: (() => void) | undefined;
    let timer: number;
    function announce() {
      if (soundEnabled) playNotificationSound();
      showToast(translateUi("ui.aNewOnlineBookingRequestArrived"));
    }
    async function refresh() {
      if (loading) {
        queued = true;
        return;
      }
      loading = true;
      try {
        const items = await fetchBookingNotifications(businessId!);
        if (!active) return;
        if (known && items.some((item) => !item.read && !known?.has(item.id) && !announced.has(item.id)))
          announce();
        known = new Set(items.map((item) => item.id));
        for (const id of known) announced.delete(id);
        setNotifications(items);
        setNotificationError(false);
      } catch {
        if (active) setNotificationError(true);
      } finally {
        loading = false;
        if (active && queued) {
          queued = false;
          void refresh();
        }
      }
    }
    function sync() {
      if (!active || document.hidden) return;
      void refresh();
      window.dispatchEvent(
        new CustomEvent(BOOKING_CHANGED_EVENT, { detail: { businessId, action: "sync" } }),
      );
    }
    function schedule() {
      window.clearInterval(timer);
      timer = window.setInterval(
        () => {
          if (!document.hidden) void sync();
        },
        connected ? 60000 : 15000,
      );
    }
    void refresh();
    schedule();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("online", sync);
    void subscribeToBookings(
      businessId,
      (ready) => {
        if (!active) return;
        connected = ready;
        schedule();
        if (ready) sync();
      },
      (event) => {
        if (!active || event.businessId !== businessId) return;
        window.dispatchEvent(new CustomEvent(BOOKING_CHANGED_EVENT, { detail: event }));
        if (event.notificationId) {
          if (!known?.has(event.notificationId) && !announced.has(event.notificationId)) {
            announce();
            announced.add(event.notificationId);
          }
          void refresh();
        }
      },
    )
      .then((stop) => {
        if (active) unsubscribe = stop;
        else stop();
      })
      .catch(() => {
        /* Periodic sync remains active. */
      });
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("online", sync);
      unsubscribe?.();
    };
  }, [businessId, soundEnabled, translateUi, retry]);
  const displayedInvitations = serverInvitations;
  const unreadCount =
    displayedInvitations.filter((item) => item.status === "pending").length +
    notifications.filter((item) => !item.read).length;
  async function answerServer(id: string, accept: boolean) {
    try {
      const result = await answerIncomingStaffInvitation(id, accept);
      setServerInvitations((items) => items.map((item) => (item.id === id ? result : item)));
      showToast(accept ? "Dəvət qəbul edildi." : "Dəvət rədd edildi.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Dəvəti yeniləmək mümkün olmadı.");
    }
  }
  async function openBooking(item: BusinessNotification) {
    if (opening || !businessId || !item.bookingId) return;
    const current = resolveActiveContext(session);
    if (current?.businessId !== businessId) return;
    setOpening(true);
    try {
      if (
        item.branchId &&
        current.type !== "individual" &&
        current.branchId !== item.branchId &&
        !(await selectActiveContext(session, businessId, item.branchId))
      ) {
        showToast(translateUi("ui.branchNotSelected"));
        return;
      }
      if (!item.read) void markRead(item.id);
      setOpen(false);
      navigate(partnerPath("/calendar"), { state: { bookingId: item.bookingId, businessId } });
    } finally {
      setOpening(false);
    }
  }
  async function markRead(id: string) {
    if (businessId) {
      try {
        await readBookingNotification(businessId, id);
        setNotifications((items) => items.map((item) => (item.id === id ? { ...item, read: true } : item)));
      } catch {
        showToast(translateUi("ui.couldNotUpdateTheNotification"));
      }
      return;
    }
  }
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          unlockNotificationSound();
          setOpen((value) => !value);
        }}
        aria-label={`${translateUi("ui.notifications")}${unreadCount ? `, ${unreadCount} ${translateUi("ui.new")}` : ""}`}
        aria-expanded={open}
        className="relative flex size-11 sm:size-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-brand-primary text-[10px] font-bold text-slate-900">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-0 z-[69]" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/20" />
        </div>
      )}
      {open && (
        <section
          aria-label={translateUi("ui.notifications")}
          className="fixed inset-x-2 bottom-2 top-2 z-[70] flex min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-11 sm:max-h-[min(75dvh,36rem)] sm:w-[min(25rem,calc(100vw-2rem))]"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-primary/30">
                <Bell size={17} />
              </span>
              <div>
                <strong className="block text-sm text-slate-900">
                  <LocalizedText value={"ui.notifications"} />
                </strong>
                <span className="text-[11px] text-slate-500">
                  {unreadCount ? `${translateUi("ui.unread")}: ${unreadCount}` : translateUi("ui.allRead")}
                </span>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label={
                  soundEnabled
                    ? translateUi("ui.turnOffTheNotificationSound")
                    : translateUi("ui.turnOnTheNotificationSound")
                }
                title={soundEnabled ? translateUi("ui.turnOffTheSound") : translateUi("ui.turnUpTheVolume")}
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  localStorage.setItem("zeyvo-booking-sound", next ? "on" : "off");
                  if (next) {
                    unlockNotificationSound();
                    playNotificationSound();
                  }
                }}
                className="flex size-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-600"
              >
                {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </button>
              <button
                type="button"
                aria-label={translateUi("ui.close")}
                onClick={() => setOpen(false)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3 sm:p-4">
            {(invitationError || notificationError) && (
              <button type="button" className="text-sm text-rose-700" onClick={() => setRetry((n) => n + 1)}>
                {translateUi("sync.failed")}
              </button>
            )}
            {displayedInvitations.length === 0 &&
            !invitationError &&
            !notificationError &&
            notifications.length === 0 ? (
              <p className="py-5 text-center text-sm text-slate-500">
                <LocalizedText value={"ui.thereAreNoNewNotifications"} />
              </p>
            ) : (
              <div className="space-y-2">
                {displayedInvitations.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-sm text-slate-900">{item.businessName}</strong>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${item.status === "pending" ? "bg-brand-primary/30 text-slate-900" : item.status === "accepted" ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
                      >
                        {item.status === "pending"
                          ? translateUi("ui.invitation")
                          : item.status === "accepted"
                            ? translateUi("ui.accepted2")
                            : translateUi("ui.rejected")}
                      </span>
                    </div>
                    <p className="mt-1 leading-5 text-slate-600">
                      {translateUi("ui.senderInvitesYouToJoinTheTeam")
                        .replace("{sender}", item.senderName)
                        .replace("{staff}", item.staffName)}
                    </p>
                    {item.status === "pending" && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void answerServer(item.id, true);
                          }}
                          className="min-h-10 flex-1 cursor-pointer rounded-xl bg-brand-primary px-2 font-bold text-slate-900"
                        >
                          <LocalizedText value={"ui.accept"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void answerServer(item.id, false);
                          }}
                          className="min-h-10 flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-2 font-semibold text-slate-700"
                        >
                          <LocalizedText value={"ui.reject"} />
                        </button>
                      </div>
                    )}
                  </article>
                ))}
                {notifications.map((item) => {
                  const Icon = notificationIcons[item.kind];
                  return (
                    <article
                      key={item.id}
                      className={`relative rounded-2xl border p-3.5 text-xs ${item.bookingId ? "hover:border-slate-400" : ""} ${item.read ? "border-slate-200 bg-white" : "border-brand-primary/60 bg-brand-primary/10"}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${item.read ? "bg-slate-100" : "bg-brand-primary/25"} text-slate-700`}
                        >
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <strong className="text-sm text-slate-900">
                              {item.bookingId ? (
                                <button
                                  type="button"
                                  disabled={opening}
                                  onClick={() => void openBooking(item)}
                                  className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2"
                                  aria-label={translateUi("ui.view") + " · " + item.message}
                                >
                                  {translateUi(item.title)} ↗
                                </button>
                              ) : (
                                <LocalizedText value={item.title} />
                              )}
                            </strong>
                            {!item.read && (
                              <span
                                className="mt-1 size-2 shrink-0 rounded-full bg-brand-primary"
                                aria-label={translateUi("ui.unread")}
                              />
                            )}
                          </div>
                          <p className="mt-1 leading-5 text-slate-600">{item.message}</p>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-slate-400">
                            <time dateTime={item.date}>{formatNotificationDate(item.date)}</time>
                            {!item.read && (
                              <button
                                type="button"
                                onClick={() => markRead(item.id)}
                                className="relative z-10 min-h-8 cursor-pointer rounded-lg px-2 font-semibold text-slate-700 hover:bg-white"
                              >
                                <LocalizedText value={"ui.read2"} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
