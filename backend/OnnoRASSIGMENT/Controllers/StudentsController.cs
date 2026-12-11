namespace OnnoRASSIGMENT.Controllers
{
    using global::OnnoRASSIGMENT.Common;
    using global::OnnoRASSIGMENT.Dtos;
    using global::OnnoRASSIGMENT.ModelClass;
    using Microsoft.AspNetCore.Mvc;
    using Microsoft.EntityFrameworkCore;
    

    [ApiController]
    [Route("students")]
    public class StudentsController : ControllerBase
    {
        private readonly AppDbContext _db;

        public StudentsController(AppDbContext db)
        {
            _db = db;
        }

        // ---------- ভর্তি ----------
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateStudentRequest req)
        {
            var name = Validate.Name(req.Name, "Student-এর নাম", 150);
            var mobile = Validate.Mobile(req.Mobile);

            if (req.BranchId is null)
                throw ApiException.BadRequest("Branch বাছাই করতে হবে।");
            if (req.ProgramId is null)
                throw ApiException.BadRequest("Program বাছাই করতে হবে।");

            var percent = req.DiscountPercent ?? 0m;
            if (!Money.TryToBasisPoints(percent, out var bp))
                throw ApiException.BadRequest("Discount ০ থেকে ১০০ এর মধ্যে হতে হবে, দশমিকের পর সর্বোচ্চ ২ ঘর।");

            var ids = req.CourseIds;
            if (ids is null || ids.Count == 0)
                throw ApiException.BadRequest("কমপক্ষে একটি course বাছাই করতে হবে।");
            if (ids.Distinct().Count() != ids.Count)
                throw ApiException.BadRequest("একই course একাধিকবার দেওয়া হয়েছে।");

            var branch = await _db.Branches.FirstOrDefaultAsync(b => b.Id == req.BranchId)
                ?? throw ApiException.NotFound("এই branch পাওয়া যায়নি।", "branch_not_found");
            var program = await _db.Programs.FirstOrDefaultAsync(p => p.Id == req.ProgramId)
                ?? throw ApiException.NotFound("এই program পাওয়া যায়নি।", "program_not_found");

            var found = await _db.Courses.Where(c => ids.Contains(c.Id)).ToListAsync();
            if (found.Count != ids.Count || found.Any(c => c.ProgramId != program.Id))
                throw ApiException.BadRequest("বাছাই করা course গুলো এই program-এর নয়, অথবা পাওয়া যায়নি।");

            // নামের ক্রমে সাজালে discount ভাগের ফল request-এর ক্রমের উপর নির্ভর করে না
            var courses = found.OrderBy(c => c.Name, StringComparer.Ordinal).ToList();

            var fees = courses.Select(c => c.CurrentFee).ToList();
            var shares = Money.AllocateDiscount(fees, bp);
            long totalFee = fees.Sum();
            long discount = shares.Sum();

            var student = new Student
            {
                Id = Guid.NewGuid(),
                AdmissionBranchId = branch.Id,
                ProgramId = program.Id,
                Name = name,
                Mobile = mobile,
                TotalFee = totalFee,
                DiscountPercent = percent,
                DiscountAmount = discount,
                TotalPayable = totalFee - discount,
                CreatedAt = DateTimeOffset.UtcNow
            };

            for (int i = 0; i < courses.Count; i++)
            {
                student.Courses.Add(new StudentCourse
                {
                    Id = Guid.NewGuid(),
                    StudentId = student.Id,
                    CourseId = courses[i].Id,
                    CourseNameSnapshot = courses[i].Name,
                    FeeSnapshot = courses[i].CurrentFee,   // ভর্তির সময়ের fee কপি
                    DiscountShare = shares[i]
                });
            }

            _db.Students.Add(student);
            await _db.SaveChangesAsync();

            var detail = await LoadDetail(student.Id);
            return StatusCode(201, detail);
        }

        // ---------- তালিকা ----------
        [HttpGet]
        public async Task<ActionResult<List<StudentSummaryDto>>> List(
            [FromQuery] string? search, [FromQuery] Guid? branchId)
        {
            var q = _db.Students.AsNoTracking().AsQueryable();

            if (branchId is not null)
                q = q.Where(s => s.AdmissionBranchId == branchId);

            var term = search?.Trim();
            if (!string.IsNullOrEmpty(term))
            {
                var namePattern = "%" + EscapeLike(term) + "%";
                var mobileTerm = term.Replace(" ", "").Replace("-", "");
                var mobilePattern = "%" + EscapeLike(mobileTerm) + "%";
                q = q.Where(s => EF.Functions.ILike(s.Name, namePattern, "\\")
                              || EF.Functions.ILike(s.Mobile, mobilePattern, "\\"));
            }

            var rows = await q.OrderByDescending(s => s.CreatedAt)
                .Select(s => new
                {
                    s.Id,
                    s.Name,
                    s.Mobile,
                    s.AdmissionBranchId,
                    BranchName = s.AdmissionBranch.Name,
                    s.ProgramId,
                    ProgramName = s.Program.Name,
                    s.TotalFee,
                    s.DiscountPercent,
                    s.DiscountAmount,
                    s.TotalPayable,
                    s.CreatedAt,
                    Paid = s.Payments
                        .Where(p => !_db.PaymentReversals.Any(r => r.PaymentId == p.Id))
                        .Sum(p => (long?)p.Amount) ?? 0
                })
                .ToListAsync();

            return rows.Select(r => new StudentSummaryDto(
                r.Id, r.Name, r.Mobile,
                r.AdmissionBranchId, r.BranchName, r.ProgramId, r.ProgramName,
                r.TotalFee, r.DiscountPercent, r.DiscountAmount, r.TotalPayable,
                r.Paid, r.TotalPayable - r.Paid, r.CreatedAt)).ToList();
        }

        // ---------- পুরো হিসাব ----------
        [HttpGet("{studentId}")]
        public async Task<ActionResult<StudentDetailDto>> Get(Guid studentId)
        {
            var detail = await LoadDetail(studentId);
            return detail ?? throw ApiException.NotFound("এই student পাওয়া যায়নি।", "student_not_found");
        }

        // ---------- helper ----------
        private async Task<StudentDetailDto?> LoadDetail(Guid id)
        {
            var s = await _db.Students.AsNoTracking()
                .Include(x => x.AdmissionBranch)
                .Include(x => x.Program)
                .Include(x => x.Courses)
                .Include(x => x.Payments).ThenInclude(p => p.Branch)
                .Include(x => x.Payments).ThenInclude(p => p.Reversal)
                .AsSplitQuery()
                .FirstOrDefaultAsync(x => x.Id == id);

            return s is null ? null : ToDetail(s);
        }

        private static StudentDetailDto ToDetail(Student s)
        {
            long paid = s.Payments.Where(p => p.Reversal is null).Sum(p => p.Amount);

            var courses = s.Courses
                .OrderBy(c => c.CourseNameSnapshot, StringComparer.Ordinal)
                .Select(c => new StudentCourseDto(
                    c.CourseId, c.CourseNameSnapshot, c.FeeSnapshot,
                    c.DiscountShare, c.FeeSnapshot - c.DiscountShare))
                .ToList();

            var payments = s.Payments
                .OrderByDescending(p => p.ReceivedAt)
                .ThenByDescending(p => p.ReceiptNo, StringComparer.Ordinal)
                .Select(p => new PaymentDto(
                    p.Id, p.ReceiptNo, p.BranchId, p.Branch.Name, p.Amount,
                    p.ReceivedAt, p.CreatedAt, p.Reversal is not null,
                    p.Reversal is null
                        ? null
                        : new ReversalDto(p.Reversal.Id, p.Reversal.Reason, p.Reversal.ReversedAt)))
                .ToList();

            return new StudentDetailDto(
                s.Id, s.Name, s.Mobile,
                s.AdmissionBranchId, s.AdmissionBranch.Name, s.ProgramId, s.Program.Name,
                s.TotalFee, s.DiscountPercent, s.DiscountAmount, s.TotalPayable,
                paid, s.TotalPayable - paid, s.CreatedAt,
                courses, payments);
        }

        private static string EscapeLike(string s)
            => s.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
    }
}
