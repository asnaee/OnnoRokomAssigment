namespace OnnoRASSIGMENT.Dtos
{


    public class CreateStudentRequest
    {
        public string? Name { get; set; }
        public string? Mobile { get; set; }
        public Guid? BranchId { get; set; }
        public Guid? ProgramId { get; set; }
        public List<Guid>? CourseIds { get; set; }
        public decimal? DiscountPercent { get; set; }
    }

    public record StudentCourseDto(Guid CourseId, string CourseName, long Fee, long Discount, long Payable);

    public record ReversalDto(Guid Id, string Reason, DateTimeOffset ReversedAt);

    public record PaymentDto(
        Guid Id, string ReceiptNo, Guid BranchId, string BranchName, long Amount,
        DateTimeOffset ReceivedAt, DateTimeOffset CreatedAt, bool IsReversed, ReversalDto? Reversal);

    public record StudentSummaryDto(
        Guid Id, string Name, string Mobile,
        Guid BranchId, string BranchName, Guid ProgramId, string ProgramName,
        long TotalFee, decimal DiscountPercent, long DiscountAmount, long TotalPayable,
        long TotalPaid, long Due, DateTimeOffset CreatedAt);

    public record StudentDetailDto(
        Guid Id, string Name, string Mobile,
        Guid BranchId, string BranchName, Guid ProgramId, string ProgramName,
        long TotalFee, decimal DiscountPercent, long DiscountAmount, long TotalPayable,
        long TotalPaid, long Due, DateTimeOffset CreatedAt,
        List<StudentCourseDto> Courses, List<PaymentDto> Payments);
}
