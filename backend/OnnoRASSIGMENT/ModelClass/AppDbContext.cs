using Microsoft.EntityFrameworkCore;

namespace OnnoRASSIGMENT.ModelClass
{
  

    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }


        public DbSet<Student> Students => Set<Student>();
        public DbSet<StudentCourse> StudentCourses => Set<StudentCourse>();
        public DbSet<Payment> Payments => Set<Payment>();
        public DbSet<PaymentReversal> PaymentReversals => Set<PaymentReversal>();
        public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();
        public DbSet<Branch> Branches => Set<Branch>();
        public DbSet<BranchReceiptCounter> BranchReceiptCounters => Set<BranchReceiptCounter>();
        public DbSet<TrainingProgram> Programs => Set<TrainingProgram>();
        public DbSet<Course> Courses => Set<Course>();

        protected override void OnModelCreating(ModelBuilder b)
        {
            b.Entity<Branch>(e =>
            {
                e.ToTable("branches", t =>
                    t.HasCheckConstraint("ck_branches_code_format", "code ~ '^[0-9]{3}$'"));
                e.HasKey(x => x.Id);
                e.Property(x => x.Code).HasMaxLength(3).IsRequired();
                e.Property(x => x.Name).HasMaxLength(150).IsRequired();
                e.HasIndex(x => x.Code).IsUnique();
                e.HasIndex(x => x.Name).IsUnique();
                e.HasOne(x => x.ReceiptCounter)
                 .WithOne(c => c.Branch)
                 .HasForeignKey<BranchReceiptCounter>(c => c.BranchId);
            });

            b.Entity<BranchReceiptCounter>(e =>
            {
                e.ToTable("branch_receipt_counters", t =>
                    t.HasCheckConstraint("ck_counter_range", "last_serial >= 0 AND last_serial <= 9999999"));
                e.HasKey(x => x.BranchId);
                e.Property(x => x.LastSerial).HasDefaultValue(0L);
            });

            b.Entity<TrainingProgram>(e =>
            {
                e.ToTable("programs");
                e.HasKey(x => x.Id);
                e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            });

            b.Entity<Course>(e =>
            {
                e.ToTable("courses", t =>
                    t.HasCheckConstraint("ck_courses_fee_nonneg", "current_fee >= 0"));
                e.HasKey(x => x.Id);
                e.Property(x => x.Name).HasMaxLength(200).IsRequired();
                e.HasIndex(x => new { x.ProgramId, x.Name }).IsUnique();
                e.HasOne(x => x.Program)
                 .WithMany(p => p.Courses)
                 .HasForeignKey(x => x.ProgramId)
                 .OnDelete(DeleteBehavior.Cascade);
            });

            b.Entity<Student>(e =>
            {
                e.ToTable("students", t =>
                {
                    t.HasCheckConstraint("ck_students_percent_range",
                        "discount_percent >= 0 AND discount_percent <= 100");
                    t.HasCheckConstraint("ck_students_amounts",
                        "total_fee >= 0 AND discount_amount >= 0 AND discount_amount <= total_fee " +
                        "AND total_payable = total_fee - discount_amount");
                });
                e.HasKey(x => x.Id);
                e.Property(x => x.Name).HasMaxLength(150).IsRequired();
                e.Property(x => x.Mobile).HasMaxLength(30).IsRequired();
                e.Property(x => x.DiscountPercent).HasPrecision(5, 2);
                e.HasIndex(x => x.Mobile);
                e.HasIndex(x => x.AdmissionBranchId);
                e.HasIndex(x => x.ProgramId);
                e.HasOne(x => x.AdmissionBranch).WithMany()
                 .HasForeignKey(x => x.AdmissionBranchId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Program).WithMany()
                 .HasForeignKey(x => x.ProgramId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<StudentCourse>(e =>
            {
                e.ToTable("student_courses", t =>
                    t.HasCheckConstraint("ck_student_courses_amounts",
                        "fee_snapshot >= 0 AND discount_share >= 0 AND discount_share <= fee_snapshot"));
                e.HasKey(x => x.Id);
                e.Property(x => x.CourseNameSnapshot).HasMaxLength(200).IsRequired();
                e.HasIndex(x => new { x.StudentId, x.CourseId }).IsUnique();
                e.HasOne(x => x.Student).WithMany(s => s.Courses)
                 .HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Course).WithMany()
                 .HasForeignKey(x => x.CourseId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<Payment>(e =>
            {
                e.ToTable("payments", t =>
                {
                    t.HasCheckConstraint("ck_payments_amount", "amount > 0");
                    t.HasCheckConstraint("ck_payments_receipt_format", "receipt_no ~ '^[0-9]{10}$'");
                });
                e.HasKey(x => x.Id);
                e.Property(x => x.ReceiptNo).HasMaxLength(10).IsFixedLength().IsRequired();
                e.HasIndex(x => x.ReceiptNo).IsUnique();
                e.HasIndex(x => new { x.BranchId, x.ReceiptSerial }).IsUnique();
                e.HasIndex(x => x.StudentId);
                e.HasIndex(x => new { x.BranchId, x.ReceivedAt });
                e.HasOne(x => x.Student).WithMany(s => s.Payments)
                 .HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Branch).WithMany()
                 .HasForeignKey(x => x.BranchId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Reversal).WithOne(r => r.Payment)
                 .HasForeignKey<PaymentReversal>(r => r.PaymentId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PaymentReversal>(e =>
            {
                e.ToTable("payment_reversals");
                e.HasKey(x => x.Id);
                e.Property(x => x.Reason).HasMaxLength(500).IsRequired();
                e.HasIndex(x => x.PaymentId).IsUnique();
                e.HasIndex(x => x.ReversedAt);
            });

            b.Entity<IdempotencyRecord>(e =>
            {
                e.ToTable("idempotency_records");
                e.HasKey(x => x.Key);
                e.Property(x => x.Key).HasMaxLength(128);
                e.Property(x => x.Endpoint).HasMaxLength(150).IsRequired();
                e.Property(x => x.RequestHash).HasMaxLength(128).IsRequired();
                e.Property(x => x.ResponseJson).HasColumnType("jsonb").IsRequired();
                e.HasIndex(x => x.CreatedAt);
            });
        }
    }
}
