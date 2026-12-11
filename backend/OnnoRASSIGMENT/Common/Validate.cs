using System.Text.RegularExpressions;

namespace OnnoRASSIGMENT.Common
{
    public static class Validate
    {
        public const long MaxFee = 100_000_000;

        public static string Name(string? value, string label, int max)
        {
            var v = value?.Trim();
            if (string.IsNullOrEmpty(v))
                throw ApiException.BadRequest($"{label} দিতে হবে।");
            if (v.Length > max)
                throw ApiException.BadRequest($"{label} সর্বোচ্চ {max} অক্ষরের হতে পারবে।");
            return v;
        }

        public static long Fee(long? value, string label = "Fee")
        {
            if (value is null)
                throw ApiException.BadRequest($"{label} দিতে হবে।");
            if (value < 0 || value > MaxFee)
                throw ApiException.BadRequest($"{label} ০ থেকে {MaxFee} টাকার মধ্যে পূর্ণ সংখ্যা হতে হবে।");
            return value.Value;
        }

        public static string Mobile(string? value)
        {
            var v = value?.Trim().Replace(" ", "").Replace("-", "");
            if (string.IsNullOrEmpty(v))
                throw ApiException.BadRequest("মোবাইল নম্বর দিতে হবে।");
            if (!Regex.IsMatch(v, @"^\+?[0-9]{7,15}$"))
                throw ApiException.BadRequest("মোবাইল নম্বর ঠিক নেই (৭ থেকে ১৫ digit, শুরুতে + থাকতে পারে)।");
            return v;
        }
    }
}
