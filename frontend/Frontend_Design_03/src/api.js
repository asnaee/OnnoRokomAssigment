const BASE = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status; // 0 = সার্ভারে পৌঁছানোই যায়নি
    this.code = code;
  }
}

function fallbackMessage(status) {
  if (status === 404) return "যা খোঁজা হয়েছে তা পাওয়া যায়নি।";
  if (status === 409) return "অনুরোধটি আগের কোনো কাজের সাথে মিলছে না (conflict)।";
  if (status === 422) return "অনুরোধটি গ্রহণ করা গেল না।";
  if (status >= 500) return "সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।";
  return "ইনপুটে ভুল আছে। যা লিখেছেন আবার দেখুন।";
}

async function request(method, path, { body, key } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (key) headers["Idempotency-Key"] = key;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      "network",
      "সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। সার্ভার চালু আছে কিনা আর নেটওয়ার্ক ঠিক আছে কিনা দেখুন, তারপর আবার চেষ্টা করুন।"
    );
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.message) || fallbackMessage(res.status);
    throw new ApiError(res.status, (data && data.code) || "error", message);
  }
  return data;
}

const get = (path) => request("GET", path);
const post = (path, body, key) => request("POST", path, { body, key });

export const api = {
  branches: () => get("/branches"),
  createBranch: (name) => post("/branches", { name }),
  programs: () => get("/programs"),
  createProgram: (body) => post("/programs", body),
  updateFee: (courseId, fee) => request("PATCH", `/courses/${courseId}`, { body: { fee } }),
  students: (search) => get("/students" + (search ? `?search=${encodeURIComponent(search)}` : "")),
  student: (id) => get(`/students/${id}`),
  admit: (body) => post("/students", body),
  pay: (studentId, body, key) => post(`/students/${studentId}/payments`, body, key),
  reverse: (paymentId, body, key) => post(`/payments/${paymentId}/reversal`, body, key),
  collections: (branchId, date) => get(`/branches/${branchId}/collections?date=${encodeURIComponent(date)}`),
  dueReport: (branchId) => get(`/branches/${branchId}/due-report`),
};
