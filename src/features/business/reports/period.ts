export const presets = [
  "ui.today2",
  "ui.yesterday",
  "ui.last7Days",
  "ui.thisMonth2",
  "ui.customRange",
] as const;
export type Preset = (typeof presets)[number];
type Period = { from: string; to: string };
export const bakuDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Baku",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function presetDates(preset: Preset): Period {
  const today = bakuDate.format(new Date());
  const daysBack = preset === "ui.yesterday" ? 1 : preset === "ui.last7Days" ? 6 : 0;
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - daysBack);
  const from = preset === "ui.thisMonth2" ? `${today.slice(0, 7)}-01` : start.toISOString().slice(0, 10);
  return { from, to: preset === "ui.yesterday" ? from : today };
}
