import { phoneDigits, type Client, type ClientCategory, type ClientGender } from "./clients";
const headers = ["name", "phone", "email", "gender", "category", "birthDate", "discountPercent", "note"];
function cell(value: string) {
  const safe = /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
export function clientsToCsv(clients: Client[]) {
  return `\uFEFF${headers.map(cell).join(",")}\r\n${clients.map((item) => headers.map((key) => cell(String(item[key as keyof Client] ?? ""))).join(",")).join("\r\n")}`;
}
function parse(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quote = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quote && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quote = !quote;
    } else if (char === "," && !quote) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quote) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      if (row.some((part) => part.trim())) rows.push(row);
      row = [];
      value = "";
    } else value += char;
  }
  row.push(value);
  if (row.some((part) => part.trim())) rows.push(row);
  return rows;
}
export function parseClientsCsv(
  text: string,
  existing: Client[],
): { clients: Client[]; added: number; skipped: number } {
  const rows = parse(text.replace(/^\uFEFF/, ""));
  const columns = rows.shift()?.map((item) => item.trim()) ?? [];
  const nameIndex = columns.indexOf("name");
  const phoneIndex = columns.indexOf("phone");
  if (nameIndex < 0 || phoneIndex < 0) throw new Error("CSV-də name və phone sütunları olmalıdır.");
  const get = (row: string[], key: string) => {
    const index = columns.indexOf(key);
    const value = index < 0 ? "" : (row[index] ?? "").trim();
    return /^'[=+@\-\t\r]/.test(value) ? value.slice(1) : value;
  };
  const phones = new Set(existing.map((item) => phoneDigits(item.phone)));
  const next = [...existing];
  let added = 0;
  let skipped = 0;
  for (const row of rows) {
    const name = get(row, "name");
    const phone = get(row, "phone");
    const digits = phoneDigits(phone);
    if (!name || digits.length < 9 || phones.has(digits)) {
      skipped++;
      continue;
    }
    phones.add(digits);
    const gender = get(row, "gender");
    const category = get(row, "category");
    const discount = Number(get(row, "discountPercent"));
    next.push({
      id: crypto.randomUUID(),
      name,
      phone,
      email: get(row, "email"),
      gender: (["female", "male", "other"].includes(gender) ? gender : "other") as ClientGender,
      category: ({
        vip: "vip",
        daimi: "regular",
        regular: "regular",
        yeni: "new",
        new: "new",
        risk: "risk",
        "risk qrupu": "risk",
      }[category.toLowerCase()] ?? "new") as ClientCategory,
      birthDate: get(row, "birthDate"),
      preferredStaffId: "",
      discountPercent: Number.isFinite(discount) && discount >= 0 && discount <= 100 ? discount : 0,
      note: get(row, "note"),
      visits: [],
      ledger: [],
      notes: [],
      files: [],
      createdAt: new Date().toISOString(),
    });
    added++;
  }
  return { clients: next, added, skipped };
}

export function parseClientsPaste(text: string, existing: Client[]) {
  const rows = parse(text);
  const csv = [
    "name,phone,category,email,note",
    ...rows.map((row) =>
      [row[0] ?? "", row[1] ?? "", row[2] ?? "", row[3] ?? "", row.slice(4).join(",")].map(cell).join(","),
    ),
  ].join("\n");
  return parseClientsCsv(csv, existing);
}
