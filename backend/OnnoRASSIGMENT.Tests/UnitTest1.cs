namespace OnnoRASSIGMENT.Tests
{
    using OnnoRASSIGMENT.Common;
    using System.Globalization;
   

    public class MoneyTests
    {
        private static decimal D(string s) => decimal.Parse(s, CultureInfo.InvariantCulture);

        [Theory]
        [InlineData(350, "25", 88)]      // 87.5 -> 88
        //[InlineData(350, "25", 89)]      // 87.5 -> 88
        [InlineData(12000, "12.5", 1500)]
        [InlineData(1000, "0", 0)]
        [InlineData(1000, "100", 1000)]
        [InlineData(99, "10", 10)]       // 9.9 -> 10
        [InlineData(5, "10", 1)]         // 0.5 -> 1
        [InlineData(4, "12.5", 1)]       // 0.5 -> 1
        [InlineData(1, "33.33", 0)]      // 0.3333 -> 0
        public void Discount_rounds_half_up(long fee, string percent, long expected)
        {
            Assert.True(Money.TryToBasisPoints(D(percent), out var bp));
            Assert.Equal(expected, Money.CalcDiscount(fee, bp));
        }

        [Theory]
        [InlineData("0", true, 0)]
        [InlineData("12.5", true, 1250)]
        //[InlineData("12.5", true, 1300)]


        [InlineData("12.50", true, 1250)]
        [InlineData("100", true, 10000)]
        [InlineData("100.01", false, 0)]
        [InlineData("-1", false, 0)]
        [InlineData("12.345", false, 0)]
        public void Percent_validation(string percent, bool ok, int expectedBp)
        {
            Assert.Equal(ok, Money.TryToBasisPoints(D(percent), out var bp));
            if (ok) Assert.Equal(expectedBp, bp);
        }

        [Fact]
        public void Allocation_even_remainder_goes_to_first()
        {
            // মোট 315 x 10% = 31.5 -> 32; প্রতিটা 10.5
            var shares = Money.AllocateDiscount(new long[] { 105, 105, 105 }, 1000);
            Assert.Equal(new long[] { 11, 11, 10 }, shares);
        }

        [Fact]
        public void Allocation_exact_split()
        {
            var shares = Money.AllocateDiscount(new long[] { 5000, 7000 }, 1250);
            Assert.Equal(new long[] { 625, 875 }, shares);
        }

        [Fact]
        public void Allocation_largest_remainder()
        {
            var shares = Money.AllocateDiscount(new long[] { 333, 333, 334 }, 1500);
            Assert.Equal(new long[] { 50, 50, 50 }, shares);
        }

        [Fact]
        public void Allocation_zero_and_full_discount()
        {
            Assert.Equal(new long[] { 0, 0 }, Money.AllocateDiscount(new long[] { 1000, 2000 }, 0));
            Assert.Equal(new long[] { 1000, 2000 }, Money.AllocateDiscount(new long[] { 1000, 2000 }, 10000));
        }

        [Fact]
        public void Allocation_always_sums_to_total_and_never_exceeds_fee()
        {
            var rnd = new Random(42);
            for (int t = 0; t < 2000; t++)
            {
                int n = rnd.Next(1, 7);
                var fees = Enumerable.Range(0, n).Select(_ => (long)rnd.Next(0, 20001)).ToArray();
                int bp = rnd.Next(0, 10001);
                var shares = Money.AllocateDiscount(fees, bp);
                Assert.Equal(Money.CalcDiscount(fees.Sum(), bp), shares.Sum());
                for (int i = 0; i < n; i++)
                    Assert.InRange(shares[i], 0, fees[i]);
            }
        }
    }


    public class DhakaTimeTests
    {
        [Fact]
        public void Day_range_is_18h_utc_to_18h_utc()
        {
            var (start, end) = DhakaTime.DayRangeUtc(new DateOnly(2026, 12, 10));
            Assert.Equal(new DateTimeOffset(2026, 12, 9, 18, 0, 0, TimeSpan.Zero), start);
            //Assert.Equal(new DateTimeOffset(2026, 12, 9, 17, 0, 0, TimeSpan.Zero), start);
            Assert.Equal(new DateTimeOffset(2026, 12, 10, 18, 0, 0, TimeSpan.Zero), end);
        }

        [Fact]
        public void Dhaka_date_changes_at_18_utc()
        {
            var before = new DateTimeOffset(2026, 12, 9, 17, 59, 59, TimeSpan.Zero);
            var after = new DateTimeOffset(2026, 12, 9, 18, 0, 0, TimeSpan.Zero);
            Assert.Equal(new DateOnly(2026, 12, 9), DhakaTime.ToDhakaDate(before));
            Assert.Equal(new DateOnly(2026, 12, 10), DhakaTime.ToDhakaDate(after));
        }

        [Theory]
        [InlineData("2026-12-10T10:00:00")]        // offset ছাড়া = Dhaka
        [InlineData("2026-12-10T10:00:00+06:00")]
        [InlineData("2026-12-10T04:00:00Z")]
        public void Parse_instant_normalizes_to_same_moment(string input)
        {
            Assert.True(DhakaTime.TryParseInstant(input, out var v));
            Assert.Equal(new DateTimeOffset(2026, 12, 10, 4, 0, 0, TimeSpan.Zero), v);
        }

        [Theory]
        [InlineData("abc")]
        [InlineData("")]
        [InlineData(null)]
        public void Parse_instant_rejects_garbage(string? input)
            => Assert.False(DhakaTime.TryParseInstant(input, out _));
    }
}