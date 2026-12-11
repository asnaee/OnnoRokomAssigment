using System.Globalization;

namespace OnnoRASSIGMENT.Common
{
    public static class DhakaTime
    {
        // বাংলাদেশে DST নেই, তাই fixed +06:00। server-এ tzdata না থাকলেও ভাঙবে না।
        public static readonly TimeSpan Offset = TimeSpan.FromHours(6);

        public static DateOnly ToDhakaDate(DateTimeOffset t)
            => DateOnly.FromDateTime(t.ToOffset(Offset).DateTime);

        // Dhaka-র একটা দিন = [start, end) UTC range
        public static (DateTimeOffset StartUtc, DateTimeOffset EndUtc) DayRangeUtc(DateOnly date)
        {
            var start = new DateTimeOffset(date.ToDateTime(TimeOnly.MinValue), Offset);
            return (start.ToUniversalTime(), start.AddDays(1).ToUniversalTime());
        }

        // offset ছাড়া সময় এলে Dhaka সময় ধরা হবে
        public static bool TryParseInstant(string? input, out DateTimeOffset value)
        {
            value = default;
            if (string.IsNullOrWhiteSpace(input)) return false;
            if (!DateTime.TryParse(input, CultureInfo.InvariantCulture,
                    DateTimeStyles.RoundtripKind, out var dt)) return false;
            value = dt.Kind == DateTimeKind.Unspecified
                ? new DateTimeOffset(dt, Offset)
                : new DateTimeOffset(dt);
            return true;
        }
    }
    public static class Money
    {
        // discountPercent (০–১০০, সর্বোচ্চ ২ দশমিক ঘর) -> basis point (১২.৫% = ১২৫০)
        public static bool TryToBasisPoints(decimal percent, out int bp)
        {
            bp = 0;
            if (percent < 0m || percent > 100m) return false;
            if (decimal.Round(percent, 2) != percent) return false;
            bp = (int)(percent * 100m);
            return true;
        }

        // মোট discount, পূর্ণ টাকায়, ঠিক .৫ হলে উপরে। শুধু integer হিসাব, float নেই।
        public static long CalcDiscount(long totalFee, int bp)
            => (totalFee * bp + 5000) / 10000;

        // মোট discount একবার round করে course-এ ভাগ (largest remainder), যাতে যোগফল মোট discount-এর সমান হয়
        public static long[] AllocateDiscount(IReadOnlyList<long> fees, int bp)
        {
            int n = fees.Count;
            long total = CalcDiscount(fees.Sum(), bp);
            var shares = new long[n];
            var rems = new long[n];
            long assigned = 0;
            for (int i = 0; i < n; i++)
            {
                long num = fees[i] * bp;
                shares[i] = num / 10000;
                rems[i] = num % 10000;
                assigned += shares[i];
            }
            long extra = total - assigned;
            var order = Enumerable.Range(0, n)
                .OrderByDescending(i => rems[i])
                .ThenBy(i => i)
                .ToList();
            for (int k = 0; k < extra; k++) shares[order[k]]++;
            return shares;
        }
    }
}
