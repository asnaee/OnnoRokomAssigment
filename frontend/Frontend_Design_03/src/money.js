// ভর্তির ফর্মে শুধু আনুমানিক হিসাব দেখানোর জন্য। চূড়ান্ত হিসাব সবসময় সার্ভারের।
// সার্ভারের মতোই integer হিসাব: ঠিক .৫ হলে উপরে, আর course-wise ভাগে largest remainder।

export function parsePercent(text) {
  const t = String(text ?? "").trim();
  if (t === "") return { ok: true, bp: 0, value: 0 };
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return { ok: false };
  const value = Number(t);
  if (value > 100) return { ok: false };
  return { ok: true, bp: Math.round(value * 100), value };
}

export function previewDiscount(courses, bp) {
  const sorted = [...courses].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const totalFee = sorted.reduce((s, c) => s + c.fee, 0);
  const totalDiscount = Math.floor((totalFee * bp + 5000) / 10000);

  const rems = [];
  let assigned = 0;
  const shares = sorted.map((c) => {
    const n = c.fee * bp;
    const share = Math.floor(n / 10000);
    rems.push(n % 10000);
    assigned += share;
    return share;
  });

  const extra = totalDiscount - assigned;
  const order = sorted.map((_, i) => i).sort((i, j) => rems[j] - rems[i] || i - j);
  for (let k = 0; k < extra; k++) shares[order[k]] += 1;

  return {
    rows: sorted.map((c, i) => ({
      id: c.id,
      name: c.name,
      fee: c.fee,
      discount: shares[i],
      payable: c.fee - shares[i],
    })),
    totalFee,
    totalDiscount,
    totalPayable: totalFee - totalDiscount,
  };
}
