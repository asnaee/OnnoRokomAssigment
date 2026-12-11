namespace OnnoRASSIGMENT.Controllers
{
    using System.Security.Cryptography;
    using System.Text;
    using System.Text.Json;
    using global::OnnoRASSIGMENT.Common;
    using global::OnnoRASSIGMENT.Dtos;
    using global::OnnoRASSIGMENT.ModelClass;
    using Microsoft.AspNetCore.Mvc;
    using Microsoft.EntityFrameworkCore;
    using Microsoft.EntityFrameworkCore.Storage;
    using Npgsql;

    [ApiController]
    public class PaymentsController : ControllerBase
    {
        private const long MaxSerial = 9_999_999;   // ৭ digit
        private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

        private readonly AppDbContext _db;

        public PaymentsController(AppDbContext db)
        {
            _db = db;
        }

        [HttpPost("students/{studentId}/payments")]
        public async Task<IActionResult> Create(
            Guid studentId,
            [FromBody] CreatePaymentRequest req,
            [FromHeader(Name = "Idempotency-Key")] string? idemKey)
        {
            // ---------- ১. input যাচাই (DB ছোঁয়ার আগে) ----------
            if (req.Amount is null || req.Amount <= 0)
                throw ApiException.BadRequest("টাকার অঙ্ক ১ বা তার বেশি পূর্ণ সংখ্যা হতে হবে।");
            if (req.BranchId is null)
                throw ApiException.BadRequest("Branch বাছাই করতে হবে।");

            long amount = req.Amount.Value;
            var now = DateTimeOffset.UtcNow;
            var receivedAt = now;
            if (!string.IsNullOrWhiteSpace(req.ReceivedAt))
            {
                if (!DhakaTime.TryParseInstant(req.ReceivedAt, out receivedAt))
                    throw ApiException.BadRequest("টাকা নেওয়ার সময় ঠিক নেই।");
                if (receivedAt > now)
                    throw ApiException.BadRequest("টাকা নেওয়ার সময় ভবিষ্যতের হতে পারবে না।", "future_received_at");
            }

            var key = string.IsNullOrWhiteSpace(idemKey) ? null : idemKey.Trim();
            if (key is { Length: > 128 })
                throw ApiException.BadRequest("Idempotency-Key সর্বোচ্চ ১২৮ অক্ষরের হতে পারবে।");

            var branch = await _db.Branches.AsNoTracking()
                .Where(b => b.Id == req.BranchId)
                .Select(b => new { b.Id, b.Code, b.Name })
                .FirstOrDefaultAsync()
                ?? throw ApiException.NotFound("এই branch পাওয়া যায়নি।", "branch_not_found");

            string endpoint = $"payment:{studentId}";
            string hash = Hash($"{studentId}|{amount}|{branch.Id}|{req.ReceivedAt?.Trim()}");

            // ---------- ২. transaction + student lock ----------
            await using var tx = await _db.Database.BeginTransactionAsync();

            var payableObj = await Scalar(tx,
                "SELECT total_payable FROM students WHERE id = @id FOR UPDATE",
                new NpgsqlParameter("id", studentId));
            if (payableObj is null)
                throw ApiException.NotFound("এই student পাওয়া যায়নি।", "student_not_found");
            long totalPayable = Convert.ToInt64(payableObj);

            // ---------- ৩. Idempotency-Key আগে এসেছে কি? (lock-এর পরে, তাই race নেই) ----------
            if (key is not null)
            {
                var rec = await _db.IdempotencyRecords.AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Key == key);
                if (rec is not null)
                {
                    if (rec.Endpoint != endpoint || rec.RequestHash != hash)
                        throw ApiException.Unprocessable(
                            "এই Idempotency-Key আগে অন্য একটি অনুরোধে ব্যবহার করা হয়েছে।",
                            "idempotency_key_reused");

                    Response.Headers["Idempotent-Replayed"] = "true";
                    return new ContentResult
                    {
                        Content = rec.ResponseJson,
                        ContentType = "application/json",
                        StatusCode = rec.StatusCode
                    };
                }
            }

            // ---------- ৪. due যাচাই (এখনো receipt counter ছোঁয়া হয়নি) ----------
            long paid = await _db.Payments
                .Where(p => p.StudentId == studentId
                            && !_db.PaymentReversals.Any(r => r.PaymentId == p.Id))
                .SumAsync(p => (long?)p.Amount) ?? 0;
            long due = totalPayable - paid;

            if (amount > due)
            {
                var msg = due <= 0
                    ? "এই student-এর কোনো বকেয়া (due) নেই।"
                    : $"বকেয়া (due) {due} টাকা। এর বেশি ({amount} টাকা) নেওয়া যাবে না।";
                throw ApiException.Unprocessable(msg, "overpayment");
            }

            // ---------- ৫. gap-free receipt নম্বর ----------
            var serialObj = await Scalar(tx,
                "UPDATE branch_receipt_counters SET last_serial = last_serial + 1 " +
                "WHERE branch_id = @b RETURNING last_serial",
                new NpgsqlParameter("b", branch.Id));
            if (serialObj is null)
                throw new InvalidOperationException("Receipt counter row পাওয়া যায়নি।");
            long serial = Convert.ToInt64(serialObj);
            if (serial > MaxSerial)
                throw ApiException.Unprocessable("এই branch-এর receipt নম্বরের সীমা শেষ।", "receipt_limit");

            var payment = new Payment
            {
                Id = Guid.NewGuid(),
                StudentId = studentId,
                BranchId = branch.Id,
                ReceiptNo = branch.Code + serial.ToString("D7"),
                ReceiptSerial = serial,
                Amount = amount,
                ReceivedAt = receivedAt.ToUniversalTime(),
                CreatedAt = now
            };

            var dto = new PaymentCreatedDto(
                payment.Id, payment.ReceiptNo, studentId,
                branch.Id, branch.Name, amount,
                payment.ReceivedAt, payment.CreatedAt,
                totalPayable, paid + amount, due - amount);

            _db.Payments.Add(payment);
            if (key is not null)
            {
                _db.IdempotencyRecords.Add(new IdempotencyRecord
                {
                    Key = key,
                    Endpoint = endpoint,
                    RequestHash = hash,
                    StatusCode = 201,
                    ResponseJson = JsonSerializer.Serialize(dto, Json),
                    CreatedAt = now
                });
            }

            try
            {
                await _db.SaveChangesAsync();
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23505" })
            {
                // একই key দিয়ে দুই ভিন্ন student-এর অনুরোধ একসাথে এলে; rollback হওয়ায় নম্বর খরচ হয় না
                throw ApiException.Conflict(
                    "এই Idempotency-Key-র অনুরোধ এখনো চলছে। একটু পরে আবার চেষ্টা করুন।",
                    "idempotency_in_progress");
            }

            await tx.CommitAsync();
            return StatusCode(201, dto);
        }

        [HttpPost("payments/{paymentId}/reversal")]
        public async Task<IActionResult> Reverse(
    Guid paymentId,
    [FromBody] CreateReversalRequest req,
    [FromHeader(Name = "Idempotency-Key")] string? idemKey)
        {
            var reason = Validate.Name(req.Reason, "Reverse-এর কারণ", 500);

            var key = string.IsNullOrWhiteSpace(idemKey) ? null : idemKey.Trim();
            if (key is { Length: > 128 })
                throw ApiException.BadRequest("Idempotency-Key সর্বোচ্চ ১২৮ অক্ষরের হতে পারবে।");

            // payment অপরিবর্তনীয়, তাই student_id আগে পড়লে সমস্যা নেই
            var payment = await _db.Payments.AsNoTracking()
                .Where(p => p.Id == paymentId)
                .Select(p => new { p.Id, p.StudentId, p.ReceiptNo, p.Amount })
                .FirstOrDefaultAsync()
                ?? throw ApiException.NotFound("এই payment পাওয়া যায়নি।", "payment_not_found");

            string endpoint = $"reversal:{paymentId}";
            string hash = Hash($"{paymentId}|{reason}");

            await using var tx = await _db.Database.BeginTransactionAsync();

            // payment-এর মতোই একই student row lock, তাই payment আর reversal একসাথে চলে না
            var payableObj = await Scalar(tx,
                "SELECT total_payable FROM students WHERE id = @id FOR UPDATE",
                new NpgsqlParameter("id", payment.StudentId));
            if (payableObj is null)
                throw new InvalidOperationException("Payment-এর student পাওয়া যায়নি।");
            long totalPayable = Convert.ToInt64(payableObj);

            if (key is not null)
            {
                var rec = await _db.IdempotencyRecords.AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Key == key);
                if (rec is not null)
                {
                    if (rec.Endpoint != endpoint || rec.RequestHash != hash)
                        throw ApiException.Unprocessable(
                            "এই Idempotency-Key আগে অন্য একটি অনুরোধে ব্যবহার করা হয়েছে।",
                            "idempotency_key_reused");

                    Response.Headers["Idempotent-Replayed"] = "true";
                    return new ContentResult
                    {
                        Content = rec.ResponseJson,
                        ContentType = "application/json",
                        StatusCode = rec.StatusCode
                    };
                }
            }

            if (await _db.PaymentReversals.AnyAsync(r => r.PaymentId == paymentId))
                throw ApiException.Conflict("এই payment আগেই reverse করা হয়েছে।", "already_reversed");

            long paid = await _db.Payments
                .Where(p => p.StudentId == payment.StudentId
                            && !_db.PaymentReversals.Any(r => r.PaymentId == p.Id))
                .SumAsync(p => (long?)p.Amount) ?? 0;
            long newPaid = paid - payment.Amount;

            var reversedAt = DateTimeOffset.UtcNow;   // lock পাওয়ার পরের সময়
            var reversal = new PaymentReversal
            {
                Id = Guid.NewGuid(),
                PaymentId = paymentId,
                Reason = reason,
                ReversedAt = reversedAt
            };

            var dto = new ReversalResultDto(
                reversal.Id, paymentId, payment.ReceiptNo, payment.StudentId,
                payment.Amount, reason, reversedAt,
                totalPayable, newPaid, totalPayable - newPaid);

            _db.PaymentReversals.Add(reversal);
            if (key is not null)
            {
                _db.IdempotencyRecords.Add(new IdempotencyRecord
                {
                    Key = key,
                    Endpoint = endpoint,
                    RequestHash = hash,
                    StatusCode = 201,
                    ResponseJson = JsonSerializer.Serialize(dto, Json),
                    CreatedAt = reversedAt
                });
            }

            try
            {
                await _db.SaveChangesAsync();
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23505" } pe)
            {
                if (pe.TableName == "idempotency_records")
                    throw ApiException.Conflict(
                        "এই Idempotency-Key-র অনুরোধ এখনো চলছে। একটু পরে আবার চেষ্টা করুন।",
                        "idempotency_in_progress");
                throw ApiException.Conflict("এই payment আগেই reverse করা হয়েছে।", "already_reversed");
            }

            await tx.CommitAsync();
            return StatusCode(201, dto);
        }


        // ---------- helper ----------
        private async Task<object?> Scalar(IDbContextTransaction tx, string sql, params NpgsqlParameter[] ps)
        {
            await using var cmd = _db.Database.GetDbConnection().CreateCommand();
            cmd.CommandText = sql;
            cmd.Transaction = tx.GetDbTransaction();
            cmd.Parameters.AddRange(ps);
            return await cmd.ExecuteScalarAsync();
        }

        private static string Hash(string s)
            => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
    }
}
