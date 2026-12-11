namespace OnnoRASSIGMENT.Common
{
    public record ErrorBody(string Code, string Message);

    public class ApiException : Exception
    {
        public int StatusCode { get; }
        public string Code { get; }

        public ApiException(int statusCode, string code, string message) : base(message)
        {
            StatusCode = statusCode;
            Code = code;
        }

        public static ApiException BadRequest(string message, string code = "invalid_input")
            => new(400, code, message);
        public static ApiException NotFound(string message, string code = "not_found")
            => new(404, code, message);
        public static ApiException Conflict(string message, string code = "conflict")
            => new(409, code, message);
        public static ApiException Unprocessable(string message, string code = "unprocessable")
            => new(422, code, message);
    }
}
