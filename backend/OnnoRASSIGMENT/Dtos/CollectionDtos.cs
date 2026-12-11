namespace OnnoRASSIGMENT.Dtos
{
    public record ProgramDueDto(
     Guid ProgramId, string ProgramName, int StudentCount, int StudentsWithDue,
     long TotalPayable, long TotalPaid, long TotalDue);

    public record BranchDueReportDto(
        Guid BranchId, string BranchCode, string BranchName, int StudentCount,
        long TotalPayable, long TotalPaid, long TotalDue,
        List<ProgramDueDto> Programs);
}
