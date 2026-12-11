namespace OnnoRASSIGMENT.Dtos
{

    public class CreatePaymentRequest
    {
        public long? Amount { get; set; }
        public Guid? BranchId { get; set; }
        public string? ReceivedAt { get; set; }   // ঐচ্ছিক, ISO সময়; না দিলে এখনকার সময়
    }
    public record PaymentCreatedDto(
        Guid Id, string ReceiptNo, Guid StudentId,
        Guid BranchId, string BranchName, long Amount,
        DateTimeOffset ReceivedAt, DateTimeOffset CreatedAt,
        long TotalPayable, long TotalPaid, long Due);
    public class CreateReversalRequest
    {
        public string? Reason { get; set; }
    }

    public record ReversalResultDto(
        Guid ReversalId, Guid PaymentId, string ReceiptNo, Guid StudentId,
        long Amount, string Reason, DateTimeOffset ReversedAt,
        long TotalPayable, long TotalPaid, long Due);
}
