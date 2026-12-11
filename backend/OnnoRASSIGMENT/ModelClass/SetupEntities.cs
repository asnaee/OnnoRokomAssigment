namespace OnnoRASSIGMENT.ModelClass
{
  

    public class Student
    {
        public Guid Id { get; set; }
        public Guid AdmissionBranchId { get; set; }
        public Guid ProgramId { get; set; }
        public string Name { get; set; } = "";
        public string Mobile { get; set; } = "";
        public long TotalFee { get; set; }
        public decimal DiscountPercent { get; set; }
        public long DiscountAmount { get; set; }
        public long TotalPayable { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        public Branch AdmissionBranch { get; set; } = null!;
        public TrainingProgram Program { get; set; } = null!;
        public List<StudentCourse> Courses { get; set; } = new();
        public List<Payment> Payments { get; set; } = new();
    }

    public class StudentCourse
    {
        public Guid Id { get; set; }
        public Guid StudentId { get; set; }
        public Guid CourseId { get; set; }
        public string CourseNameSnapshot { get; set; } = "";
        public long FeeSnapshot { get; set; }
        public long DiscountShare { get; set; }

        public Student Student { get; set; } = null!;
        public Course Course { get; set; } = null!;
    }

    public class Payment
    {
        public Guid Id { get; set; }
        public Guid StudentId { get; set; }
        public Guid BranchId { get; set; }          // যে branch-এর cashier টাকা নিয়েছেন
        public string ReceiptNo { get; set; } = ""; // string, শুরুর শূন্য ঠিক রাখতে
        public long ReceiptSerial { get; set; }
        public long Amount { get; set; }
        public DateTimeOffset ReceivedAt { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        public Student Student { get; set; } = null!;
        public Branch Branch { get; set; } = null!;
        public PaymentReversal? Reversal { get; set; }
    }

    public class PaymentReversal
    {
        public Guid Id { get; set; }
        public Guid PaymentId { get; set; }
        public string Reason { get; set; } = "";
        public DateTimeOffset ReversedAt { get; set; }

        public Payment Payment { get; set; } = null!;
    }

    public class IdempotencyRecord
    {
        public string Key { get; set; } = "";
        public string Endpoint { get; set; } = "";
        public string RequestHash { get; set; } = "";
        public int StatusCode { get; set; }
        public string ResponseJson { get; set; } = "";
        public DateTimeOffset CreatedAt { get; set; }
    }

    public class Branch
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = "";
        public string Name { get; set; } = "";
        public DateTimeOffset CreatedAt { get; set; }
        public BranchReceiptCounter? ReceiptCounter { get; set; }
    }

    public class BranchReceiptCounter
    {
        public Guid BranchId { get; set; }
        public long LastSerial { get; set; }
        public Branch Branch { get; set; } = null!;
    }

    public class TrainingProgram
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public DateTimeOffset CreatedAt { get; set; }
        public List<Course> Courses { get; set; } = new();
    }

    public class Course
    {
        public Guid Id { get; set; }
        public Guid ProgramId { get; set; }
        public string Name { get; set; } = "";
        public long CurrentFee { get; set; }
        public DateTimeOffset UpdatedAt { get; set; }
        public TrainingProgram Program { get; set; } = null!;
    }
}
