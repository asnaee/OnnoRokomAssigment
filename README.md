## Concurrency ও load test

চালানোর নিয়ম: backend চালু রেখে `node loadtest/loadtest.mjs` (Node 18+)।

বিষয় মান 

পরিবেশ | Windows ল্যাপটপে চলমান API, Supabase PostgreSQL (session pooler, ap-northeast-2), Npgsql `Maximum Pool Size=10` |
অনুরোধ / concurrency | 100 / 10 (60 student) |
সফল payment | 90 (বাকি 10টা ইচ্ছাকৃত due-এর বেশি, সবগুলো 422) |
সময় / গতি | 42.97 সেকেন্ড / 2.3 req/s |
latency p50 / p95 / p99 | 3785 / 8971 / 12284 ms |
receipt ফাঁক বা ডুপ্লিকেট | নেই (branch-এর receipt ঠিক 1..N) |
overpayment | নেই |
5xx | 0 |

**যা পরীক্ষা হয়:**
- A: একই student-এ একসাথে অনেক payment, due কখনো ঋণাত্মক হয় না
- B: ফাঁকহীন receipt নম্বর, 10 digit, 5xx নেই
- C: একই payment একসাথে ১০ বার reverse (১টা সফল, ৯টা 409)
- D: একই Idempotency-Key-তে একসাথে অনেক অনুরোধ (payment ও reversal একবারই হয়)
- E: reverse আর নতুন payment একসাথে
- F: collection ও due report-এর যোগফল মেলে

সব পরীক্ষা সফল।

**ধীর হওয়ার কারণ:** Supabase সার্ভার দূরে, প্রতিটা query-তে প্রায় 117ms লাগে। তার ওপর ফাঁকহীন receipt নম্বরের জন্য একই branch-এর counter row-এ payment গুলো একটার পর একটা চলে। তাই গতি কম, 
কিন্তু হিসাব নির্ভুল। এটা ইচ্ছাকৃত trade-off (DECISIONS.md দেখুন)।

**একটা সমস্যা যা ধরা পড়েছিল:** Npgsql-এর ডিফল্ট pool (১০০) Supabase-এর সীমা (১৫) ছাড়িয়ে যেত, তাই বেশি চাপে 5xx আসত। connection string-এ `Maximum Pool Size=10` বসিয়ে ঠিক করা হয়েছে।