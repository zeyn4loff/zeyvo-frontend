import { useFormatMoney } from "./businessCurrency";
import { useState, type FormEvent } from "react";
import type { StaffMember } from "../staff/staff";
import { accountBalance, type FinanceData, type ShiftFormValues } from "./finance";
import { Buttons, Frame } from "./FinanceDialogUi";
import { businessControlClass, businessLabelClass } from "../components/BusinessField";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  mode: "open" | "close";
  accountId: string;
  data: FinanceData;
  staff: StaffMember[];
  onClose: () => void;
  onSave: (values: ShiftFormValues) => Promise<string | null>;
};

export function ShiftDialog({ mode, accountId, data, staff, onClose, onSave }: Props) {
  const translateUi = useCustomerText();
  const formatMoney = useFormatMoney();
  const shift = data.shifts.find((item) => !item.closedAt && item.accountId === accountId);
  const cashTurnover = shift?.cashTurnover ?? 0;
  const cardTurnover = shift?.cardTurnover ?? 0;
  const expectedCash = shift?.expectedCash ?? shift?.openingCash ?? 0;
  const [cashier, setCashier] = useState(shift?.cashier ?? staff[0]?.name ?? "Administrator");
  const [openingCash, setOpeningCash] = useState(accountBalance(data, accountId));
  const [actualCash, setActualCash] = useState(Math.max(0, expectedCash));
  const delta = Math.round(actualCash * 100) - Math.round(expectedCash * 100);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const cashierOptions = staff.some((member) => member.name === cashier)
    ? staff
    : [{ id: "cashier", name: cashier, specialization: "Administrator / Kassir" }, ...staff];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "close" && delta !== 0 && !note.trim()) return setError(translateUi("cashShift.reason"));
    const issue = await onSave({ cashier, openingCash, actualCash, note: note.trim() });
    if (issue) setError(issue);
    else onClose();
  }

  return (
    <Frame
      title={
        mode === "close"
          ? translateUi("ui.closeCashierQueueZReport")
          : translateUi("ui.openANewCheckoutQueue")
      }
      description={
        mode === "close"
          ? translateUi("ui.closingOfTheDayAndHandingOver")
          : translateUi("ui.queueForDailyServiceAndPaymentAcceptance")
      }
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {mode === "close" ? (
          <>
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-600">
                  <LocalizedText value={"ui.shiftNumber"} />
                </span>
                <strong>#{shift?.number ?? data.shifts.length + 103}</strong>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-600">
                  <LocalizedText value={"ui.openingTime"} />
                </span>
                <strong className="text-right font-medium">
                  {shift ? new Date(shift.openedAt).toLocaleString("az-AZ") : ""}
                </strong>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-600">
                  <LocalizedText value={"ui.initialCashBalance"} />
                </span>
                <strong className="font-mono">{formatMoney(shift?.openingCash ?? 0)}</strong>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-emerald-700">
                <span>
                  <LocalizedText value={"ui.cashFlow"} />
                </span>
                <strong className="font-mono">+ {formatMoney(cashTurnover)}</strong>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-indigo-700">
                <span>
                  <LocalizedText value={"ui.posTerminalTurnover"} />
                </span>
                <strong className="font-mono">+ {formatMoney(cardTurnover)}</strong>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 text-sm font-bold">
                <span>
                  <LocalizedText value={"ui.expectedCashAtTheCashRegister"} />
                </span>
                <strong className="font-mono text-emerald-600">{formatMoney(expectedCash)}</strong>
              </div>
            </div>
            <label className={businessLabelClass}>
              <LocalizedText value={"ui.actualCashCounted"} />
              <input
                required
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={actualCash}
                onChange={(event) => setActualCash(Number(event.target.value))}
                className={`${businessControlClass} font-mono text-sm font-bold`}
              />
            </label>
            <div
              aria-live="polite"
              className={
                delta
                  ? "flex flex-wrap justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900"
                  : "flex flex-wrap justify-between gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800"
              }
            >
              <span>
                {translateUi(
                  delta < 0 ? "cashShift.short" : delta > 0 ? "cashShift.over" : "cashShift.balanced",
                )}
              </span>
              <span>{formatMoney(Math.abs(delta) / 100)}</span>
            </div>
            <label className={businessLabelClass}>
              <LocalizedText value={delta ? "cashShift.reason" : "ui.finalNoteOfTheShift"} />
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={200}
                placeholder={translateUi("ui.eGTheShiftWasClosedWithout")}
                className={businessControlClass}
              />
            </label>
          </>
        ) : (
          <>
            <label className={businessLabelClass}>
              <LocalizedText value={"ui.cashierAdministrator"} />
              <select
                required
                value={cashier}
                onChange={(event) => setCashier(event.target.value)}
                className={businessControlClass}
              >
                {cashierOptions.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name} ({member.specialization || translateUi("ui.collaborator")})
                  </option>
                ))}
              </select>
            </label>
            <label className={businessLabelClass}>
              <LocalizedText value={"ui.openingCashInDrawer"} />
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={openingCash}
                onChange={(event) => setOpeningCash(Number(event.target.value))}
                className={`${businessControlClass} font-mono text-sm font-bold`}
              />
            </label>
            <label className={businessLabelClass}>
              <LocalizedText value={"ui.note2"} />
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={200}
                placeholder={translateUi("ui.eGMorningShift")}
                className={businessControlClass}
              />
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
            <LocalizedText value={error} />
          </p>
        )}
        <Buttons
          onClose={onClose}
          submitLabel={
            mode === "close" ? translateUi("ui.closeTheQueueAndApproveTheZ") : translateUi("ui.openShift")
          }
        />
      </form>
    </Frame>
  );
}
