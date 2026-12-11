# DECISIONS.md
 
Student Fee & Due Ledger প্রজেক্টে নেওয়া ডিজাইন-সিদ্ধান্ত, আর কেন নেওয়া হয়েছে তার কারণ।
 
## ১. প্রযুক্তি
 
- Backend: .NET 8 Web API, EF Core + Npgsql
- Database: PostgreSQL (Supabase, session pooler)
- Frontend: React + TypeScript
 
## ২. Redis ও cache
 
- **Redis পুরোটাই বাদ দেওয়া হয়েছে**, কোনো cache নেই। সব read সরাসরি database থেকে আসে।
- **বাদ দেওয়ার ব্যবহারিক কারণ:** Supabase-এ Redis নেই, তাই আলাদা Redis লাগত। দুটো উপায় ছিল, কোনোটাই সম্ভব হয়নি:
  1. **লোকাল Docker:** আমার ডেভেলপমেন্ট পিসিতে Docker নেই, আর পিসির সক্ষমতা কম হওয়ায় সেটা install করে চালানো সম্ভব নয়।
  2. **Upstash (বিনামূল্যে Redis):** Upstash-এ account খুলতে পারিনি।
- মূল্যায়নকারীরা নিজেদের পরিবেশে app চালাবেন, তাই একটা বাইরের সার্ভিসের ওপর নির্ভর না করাও নিরাপদ।
- শুরুতে program/branch তালিকার জন্য ৬০ সেকেন্ডের cache ভাবা হয়েছিল (write হলে মোছা)। কিন্তু Redis বন্ধ থাকলে মোছা ব্যর্থ হয়ে সর্বোচ্চ ৬০ সেকেন্ড পুরনো তালিকা দেখা যেত।
- Idempotency key Redis-এ রাখলে restart বা eviction-এ key হারিয়ে ডুপ্লিকেট payment হতে পারত। টাকার হিসাবে এই ঝুঁকি নেওয়া যায় না, তাই key Postgres-এ রাখা হয়েছে (দেখুন §৫)।
- এই ডেটা ছোট (শত শত student), তাই cache ছাড়াও গতি যথেষ্ট। বাড়তি একটা সার্ভিস না থাকায় চালানো ও যাচাই করা সহজ।
 
## ৩. Branch, Program ও Course
 
- Branch code নিজে বসে এবং ৩ digit (001, 002, ...), সর্বোচ্চ ৯৯৯টি branch।
- Branch-এর নাম case-insensitive unique (`Dhaka Main` আর `dhaka main` একই ধরা হয়)। ডুপ্লিকেট হলে 409 `branch_exists`।
- একটা course-এর fee সর্বোচ্চ ১০ কোটি টাকা। fee পূর্ণসংখ্যা টাকায়, ঋণাত্মক বা অসংখ্যা মান 400।
- একই program-এর ভেতরে একই course-নাম দুইবার দেওয়া যায় না (400)।
- Course-এর fee `PATCH /courses/{id}` দিয়ে বদলানো যায়।
 
## ৪. ভর্তি (Admission)
 
- **Fee snapshot:** ভর্তির সময় প্রতিটা course-এর fee student-এর record-এ কপি হয়। পরে course-এর fee বদলালে পুরনো student-এর হিসাব বদলায় না, নতুন ভর্তিতে নতুন fee ধরা হয়।
- **Discount:** `discountPercent` ০–১০০ (১০১, ঋণাত্মক, আর বেশি দশমিক অঙ্ক যেমন 12.345 বাতিল)। মোট discount পূর্ণ টাকায় round করা হয় (যেমন ৩১.৫ → ৩২)।
- **Course-wise discount:** মোট discount-কে largest remainder method-এ course-গুলোর মধ্যে ভাগ করা হয়, যাতে যোগফল ঠিক মোট discount-এর সমান হয়। remainder সমান হলে course-এর নামের ক্রমে আগে যে, সে একটা বাড়তি টাকা পায়।
- মোবাইল নম্বর ৭–১৫ digit (বিদেশি নম্বরও চলে)।
- একই মোবাইলে একাধিক ভর্তি চলে, কারণ একজন student দুটো program-এ ভর্তি হতে পারে।
- ভর্তির সময় একটা course অন্য program-এর হলে 400। অচেনা branch, program বা course হলে 404 (বাংলা বার্তাসহ)।
- Student তালিকা pagination ছাড়া। শত শত student-এর জন্য যথেষ্ট। Production-এ pagination যোগ করতাম।
- ভর্তির request-এ idempotency নেই (brief শুধু payment আর reverse-এর কথা বলেছে)। UI-তে submit button disable করে দ্বিতীয় ক্লিক ঠেকানো হবে।
 
## ৫. Payment
 
### Receipt নম্বর
 
- Receipt নম্বর ১০ digit: ৩ digit branch code + ৭ digit serial (যেমন `0010000001`)।
- প্রতি branch-এর নিজের counter, ১ থেকে শুরু। নম্বর **ফাঁকহীন** (কোনো নম্বর বাদ পড়ে না), কারণ receipt নম্বরের ফাঁক হিসাবরক্ষণে সন্দেহ তৈরি করে।
 
### Concurrency ও lock-এর ক্রম
 
একটা payment-এর transaction-এর ক্রম:
 
1. Student row-এ lock নেওয়া
2. Due যাচাই (overpayment হলে 422 `overpayment`)
3. Payment লেখা
4. Branch counter বাড়ানো (**সবার শেষে**)
 
কেন এই ক্রম:
 
- **Lock আগে, due পরে:** দুজন cashier একসাথে এলে দ্বিতীয়জন প্রথমজনের commit পর্যন্ত অপেক্ষা করে, তারপর নতুন paid দেখে। তাই overpayment হয় না।
- **Counter শেষে:** 422 বা অন্য error হলে transaction rollback হয়, counter-এর বাড়ানোও ফেরত যায়। তাই নম্বর বাদ পড়ে না।
- **Lock-এর ক্রম সবসময় student, তারপর counter।** দুটো payment আলাদা student-এর হলেও শুধু counter-এ একটু অপেক্ষা করবে, deadlock হবে না।
- Transaction isolation **READ COMMITTED + row lock**, Serializable নয়। Serializable-এ retry-র জটিলতা বাড়ে, অথচ row lock-ই এখানে যথেষ্ট।
 
### Idempotency
 
- `Idempotency-Key` header ঐচ্ছিক। key ছাড়া অনুরোধ সরাসরি চলে, কিন্তু UI সবসময় পাঠাবে।
- Key Postgres-এ রাখা হয়, **payment-এর একই transaction-এ**। payment commit হলে record-ও আছে, না হলে দুটোই নেই। তাই ডুপ্লিকেট payment হয় না (Redis ছাড়াও)।
- একই key + একই body আবার পাঠালে একই উত্তর (একই receipt), response header-এ `Idempotent-Replayed: true`। একই key + অন্য amount হলে 422 `idempotency_key_reused`।
- শুধু সফল উত্তর রাখা হয়। ব্যর্থ অনুরোধ (যেমন 422) আবার পাঠালে নতুন করে যাচাই হয়।
- Production-এ পুরনো idempotency record (যেমন ২৪ ঘণ্টার বেশি) মুছতে একটা cleanup job রাখতাম।
 
### অন্যান্য নিয়ম
 
- Amount পূর্ণসংখ্যা এবং ০-র বেশি। `0`, `-5`, `1.5` বা না দিলে 400।
- `receivedAt` ভবিষ্যতের হলে 400, কোনো tolerance নেই। অতীতের সময় সীমাহীন চলে (দেরিতে এন্ট্রি করার জন্য)।
- Offset ছাড়া সময় Dhaka সময় ধরা হয়, database-এ UTC-তে রাখা হয়।
- Payment immutable: database trigger দিয়ে `UPDATE` আটকানো (ledger মোছা বা বদলানো যায় না)।
- Branch-ভিত্তিক counter row একটা hot row, তাই এক branch-এর payment commit পর্যন্ত একে একে চলে। শত শত payment/মিনিটের জন্য যথেষ্ট। এটাই ফাঁকহীন নম্বরের মূল্য।
 
## ৬. Reversal ও রিপোর্ট
 
- Payment মোছা হয় না। ভুল payment বাতিল করতে আলাদা reversal record তৈরি হয় (কারণসহ), তাই ledger-এর ইতিহাস অক্ষত থাকে।
- একই payment একসাথে বহুবার reverse করলে ঠিক একবার সফল (201), বাকিরা 409।
- Collection রিপোর্ট: মোট জমা, মোট reversal, আর net (জমা − reversal)। "দিন" ধরা হয় Dhaka সময়ে।
- **Due report (bonus):** brief-এর bonus অংশ অনুযায়ী একটাই বাড়তি endpoint (১২ নম্বর), branch-এর due program অনুযায়ী। প্রতি program-এ `totalPayable`, `totalPaid` (সফল payment − reversal) আর `totalDue = payable − paid`।
 
## ৭. Database connection ও performance
 
- Supabase session pooler একসাথে সর্বোচ্চ ১৫টা connection দেয়, কিন্তু Npgsql-এর ডিফল্ট pool ১০০। load test-এ বেশি চাপে `EMAXCONNSESSION` error আর 5xx এসেছিল।
- সমাধান: connection string-এ `Maximum Pool Size=10`, `Timeout=60`, `Command Timeout=60`। এখন ১০টার বেশি request error না পেয়ে লাইনে অপেক্ষা করে।
- Supabase সার্ভার দূরে, প্রতিটা query-তে প্রায় ১১৭ms। ফাঁকহীন নম্বরের জন্য একই branch-এর payment গুলো একটার পর একটা চলে, তাই গতি কম (পরিমাপ: ২.৩ req/s, ১০০ অনুরোধ, concurrency ১০)। হিসাব নির্ভুল থাকাই এখানে অগ্রাধিকার।
 
## ৮. Testing
 
- Concurrency test-এর জন্য আলাদা test database না রেখে চলমান API-র বিরুদ্ধে `loadtest/loadtest.mjs` চালানো হয়েছে। Trade-off: প্রতিবার একটা branch code খরচ হয় আর data থেকে যায়, কারণ ledger মোছা যায় না। Production-এ Testcontainers দিয়ে আলাদা DB-তে করতাম।
- Script যা যাচাই করে: একই student-এ concurrent payment (due ঋণাত্মক হয় না), ফাঁকহীন receipt আর কোনো 5xx নেই, একসাথে reverse, একই Idempotency-Key-তে একসাথে অনুরোধ, reverse আর payment একসাথে, collection ও due report-এর যোগফল।
- ফল: সব পরীক্ষা সফল, 5xx = 0 (বিস্তারিত README-তে)।
 
## ৯. খোলা বিষয় ও সীমাবদ্ধতা
 
- **Program-এর নাম:** এখন একই নামের একাধিক program তৈরি করা যায়। Branch-এর মতো unique করা হবে কিনা, তা এখনো ঠিক হয়নি। করলে 409 `program_exists` আর database-এ unique index লাগবে।
- Student তালিকায় pagination নেই (§৪)।
- ভর্তির অনুরোধে idempotency নেই, UI-তে button disable করে ঠেকানো হবে (§৪)।
- Idempotency record-এর cleanup job নেই (§৫)।
- Load test আলাদা DB-তে নয় (§৮)।
 
