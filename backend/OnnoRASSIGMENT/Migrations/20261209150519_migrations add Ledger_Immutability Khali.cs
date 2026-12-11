using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OnnoRASSIGMENT.Migrations
{
    /// <inheritdoc />
    public partial class migrationsaddLedger_ImmutabilityKhali : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE OR REPLACE FUNCTION fn_block_modify() RETURNS trigger AS $$
                BEGIN
                    RAISE EXCEPTION '% on % is not allowed (immutable ledger)', TG_OP, TG_TABLE_NAME;
                END;
                $$ LANGUAGE plpgsql;

                CREATE OR REPLACE FUNCTION fn_students_protect() RETURNS trigger AS $$
                BEGIN
                    IF TG_OP = 'DELETE' THEN
                        RAISE EXCEPTION 'DELETE on students is not allowed';
                    END IF;
                    IF NEW.total_fee IS DISTINCT FROM OLD.total_fee
                       OR NEW.discount_percent IS DISTINCT FROM OLD.discount_percent
                       OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
                       OR NEW.total_payable IS DISTINCT FROM OLD.total_payable THEN
                        RAISE EXCEPTION 'student fee snapshot cannot be changed';
                    END IF;
                    RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;

                CREATE OR REPLACE FUNCTION fn_receipt_counter_guard() RETURNS trigger AS $$
                BEGIN
                    IF TG_OP = 'DELETE' THEN
                        RAISE EXCEPTION 'receipt counter row cannot be deleted';
                    END IF;
                    IF NEW.branch_id <> OLD.branch_id OR NEW.last_serial <> OLD.last_serial + 1 THEN
                        RAISE EXCEPTION 'receipt counter may only increase by exactly 1';
                    END IF;
                    RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;
                """);

            migrationBuilder.Sql("""
                CREATE TRIGGER trg_payments_immutable
                    BEFORE UPDATE OR DELETE ON payments
                    FOR EACH ROW EXECUTE FUNCTION fn_block_modify();
                CREATE TRIGGER trg_payments_no_truncate
                    BEFORE TRUNCATE ON payments
                    FOR EACH STATEMENT EXECUTE FUNCTION fn_block_modify();

                CREATE TRIGGER trg_reversals_immutable
                    BEFORE UPDATE OR DELETE ON payment_reversals
                    FOR EACH ROW EXECUTE FUNCTION fn_block_modify();
                CREATE TRIGGER trg_reversals_no_truncate
                    BEFORE TRUNCATE ON payment_reversals
                    FOR EACH STATEMENT EXECUTE FUNCTION fn_block_modify();

                CREATE TRIGGER trg_student_courses_immutable
                    BEFORE UPDATE OR DELETE ON student_courses
                    FOR EACH ROW EXECUTE FUNCTION fn_block_modify();

                CREATE TRIGGER trg_students_protect
                    BEFORE UPDATE OR DELETE ON students
                    FOR EACH ROW EXECUTE FUNCTION fn_students_protect();

                CREATE TRIGGER trg_counter_guard
                    BEFORE UPDATE OR DELETE ON branch_receipt_counters
                    FOR EACH ROW EXECUTE FUNCTION fn_receipt_counter_guard();
                """);
        }
        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP TRIGGER IF EXISTS trg_payments_immutable ON payments;
                DROP TRIGGER IF EXISTS trg_payments_no_truncate ON payments;
                DROP TRIGGER IF EXISTS trg_reversals_immutable ON payment_reversals;
                DROP TRIGGER IF EXISTS trg_reversals_no_truncate ON payment_reversals;
                DROP TRIGGER IF EXISTS trg_student_courses_immutable ON student_courses;
                DROP TRIGGER IF EXISTS trg_students_protect ON students;
                DROP TRIGGER IF EXISTS trg_counter_guard ON branch_receipt_counters;
                DROP FUNCTION IF EXISTS fn_block_modify();
                DROP FUNCTION IF EXISTS fn_students_protect();
                DROP FUNCTION IF EXISTS fn_receipt_counter_guard();
                """);

        }
    }
}
