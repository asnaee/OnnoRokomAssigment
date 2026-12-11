// সব সময় বাংলাদেশ সময় (Asia/Dhaka), cashier-এর computer যে timezone-এই থাকুক।
const TZ = "Asia/Dhaka";

const nf = new Intl.NumberFormat("en-IN");
export const money = (n) => "৳ " + nf.format(Number(n ?? 0));
export const num = (n) => nf.format(Number(n ?? 0));

const dtf = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

export function dhakaDateTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return dtf.format(d);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function dhakaDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return dateFmt.format(d);
}

// Dhaka-র আজকের তারিখ, YYYY-MM-DD
export function dhakaToday() {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

// datetime-local ইনপুটের max-এর জন্য: Dhaka-র এখনকার সময়, YYYY-MM-DDTHH:mm
export function dhakaNowLocalInput() {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 16);
}
