namespace OnnoRASSIGMENT.Dtos
{
   

    public record CollectionItemDto(
        Guid PaymentId, string ReceiptNo, Guid StudentId, string StudentName,
        long Amount, DateTimeOffset ReceivedAt, bool IsReversed);

    public record ReversalItemDto(
        Guid ReversalId, Guid PaymentId, string ReceiptNo, Guid StudentId, string StudentName,
        long Amount, string Reason, DateTimeOffset ReversedAt, DateTimeOffset PaymentReceivedAt);

    public record CollectionReportDto(
        Guid BranchId, string BranchCode, string BranchName, string Date,
        int PaymentCount, long TotalCollected,
        int ReversalCount, long TotalReversed,
        long NetCollection,
        List<CollectionItemDto> Payments, List<ReversalItemDto> Reversals);
}
