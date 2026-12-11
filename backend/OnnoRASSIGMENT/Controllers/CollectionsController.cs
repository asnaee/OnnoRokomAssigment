namespace OnnoRASSIGMENT.Controllers
{
    using System.Globalization;
    using global::OnnoRASSIGMENT.Common;
    using global::OnnoRASSIGMENT.Dtos;
    using global::OnnoRASSIGMENT.ModelClass;
    using Microsoft.AspNetCore.Mvc;
    using Microsoft.EntityFrameworkCore;
 

    [ApiController]
    public class CollectionsController : ControllerBase
    {
        private readonly AppDbContext _db;

        public CollectionsController(AppDbContext db)
        {
            _db = db;
        }

        [HttpGet("branches/{branchId}/collections")]
        public async Task<ActionResult<CollectionReportDto>> Get(Guid branchId, [FromQuery] string? date)
        {
            DateOnly day;
            if (string.IsNullOrWhiteSpace(date))
            {
                day = DhakaTime.ToDhakaDate(DateTimeOffset.UtcNow);   // না দিলে আজ (Dhaka)
            }
            else if (!DateOnly.TryParseExact(date.Trim(), "yyyy-MM-dd",
                         CultureInfo.InvariantCulture, DateTimeStyles.None, out day))
            {
                throw ApiException.BadRequest("তারিখ YYYY-MM-DD আকারে দিন, যেমন 2026-12-10।");
            }

            var branch = await _db.Branches.AsNoTracking()
                .Where(b => b.Id == branchId)
                .Select(b => new { b.Id, b.Code, b.Name })
                .FirstOrDefaultAsync()
                ?? throw ApiException.NotFound("এই branch পাওয়া যায়নি।", "branch_not_found");

            var (start, end) = DhakaTime.DayRangeUtc(day);

            // payment গোনা হয় receivedAt-এর দিনে, এই branch-এ
            var payments = await _db.Payments.AsNoTracking()
                .Where(p => p.BranchId == branchId && p.ReceivedAt >= start && p.ReceivedAt < end)
                .OrderBy(p => p.ReceivedAt).ThenBy(p => p.ReceiptSerial)
                .Select(p => new CollectionItemDto(
                    p.Id, p.ReceiptNo, p.StudentId, p.Student.Name, p.Amount, p.ReceivedAt,
                    _db.PaymentReversals.Any(r => r.PaymentId == p.Id)))
                .ToListAsync();

            // reversal গোনা হয় reversedAt-এর দিনে, মূল payment-এর branch-এ
            var reversals = await _db.PaymentReversals.AsNoTracking()
                .Where(r => r.ReversedAt >= start && r.ReversedAt < end
                            && r.Payment.BranchId == branchId)
                .OrderBy(r => r.ReversedAt)
                .Select(r => new ReversalItemDto(
                    r.Id, r.PaymentId, r.Payment.ReceiptNo, r.Payment.StudentId,
                    r.Payment.Student.Name, r.Payment.Amount, r.Reason,
                    r.ReversedAt, r.Payment.ReceivedAt))
                .ToListAsync();

            long collected = payments.Sum(p => p.Amount);
            long reversed = reversals.Sum(r => r.Amount);

            return new CollectionReportDto(
                branch.Id, branch.Code, branch.Name, day.ToString("yyyy-MM-dd"),
                payments.Count, collected,
                reversals.Count, reversed,
                collected - reversed,
                payments, reversals);
        }

        // Bonus: যে branch-এ ভর্তি হয়েছে তাদের মোট due, program অনুযায়ী ভাগ করে
        [HttpGet("branches/{branchId}/due-report")]
        public async Task<ActionResult<BranchDueReportDto>> DueReport(Guid branchId)
        {
            var branch = await _db.Branches.AsNoTracking()
                .Where(b => b.Id == branchId)
                .Select(b => new { b.Id, b.Code, b.Name })
                .FirstOrDefaultAsync()
                ?? throw ApiException.NotFound("এই branch পাওয়া যায়নি।", "branch_not_found");

            var rows = await _db.Students.AsNoTracking()
                .Where(s => s.AdmissionBranchId == branchId)
                .Select(s => new
                {
                    s.ProgramId,
                    ProgramName = s.Program.Name,
                    s.TotalPayable,
                    Paid = s.Payments
                        .Where(p => !_db.PaymentReversals.Any(r => r.PaymentId == p.Id))
                        .Sum(p => (long?)p.Amount) ?? 0
                })
                .ToListAsync();

            var programs = rows
                .GroupBy(r => new { r.ProgramId, r.ProgramName })
                .Select(g => new ProgramDueDto(
                    g.Key.ProgramId, g.Key.ProgramName,
                    g.Count(),
                    g.Count(x => x.TotalPayable - x.Paid > 0),
                    g.Sum(x => x.TotalPayable),
                    g.Sum(x => x.Paid),
                    g.Sum(x => x.TotalPayable - x.Paid)))
                .OrderBy(p => p.ProgramName, StringComparer.Ordinal)
                .ToList();

            return new BranchDueReportDto(
                branch.Id, branch.Code, branch.Name, rows.Count,
                programs.Sum(p => p.TotalPayable),
                programs.Sum(p => p.TotalPaid),
                programs.Sum(p => p.TotalDue),
                programs);
        }
    }
}
