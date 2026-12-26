export type SplitFields = { cardAmount?: number; terminalId?: string; splitTotal?: number };
export function splitFields(amount: string, terminalId: string, total: number): SplitFields {
  return amount ? { cardAmount: Number(amount), terminalId, splitTotal: total } : {};
}
