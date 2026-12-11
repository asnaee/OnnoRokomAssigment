namespace OnnoRASSIGMENT.Common
{
    public class ErrorHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ErrorHandlingMiddleware> _log;

        public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> log)
        {
            _next = next;
            _log = log;
        }

        public async Task Invoke(HttpContext ctx)
        {
            try
            {
                await _next(ctx);
            }
            catch (ApiException ex)
            {
                await Write(ctx, ex.StatusCode, ex.Code, ex.Message);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogError(ex, "Unhandled exception");
                await Write(ctx, 500, "server_error",
                    "সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।");
            }
        }

        private static Task Write(HttpContext ctx, int status, string code, string message)
        {
            if (ctx.Response.HasStarted) return Task.CompletedTask;
            ctx.Response.Clear();
            ctx.Response.StatusCode = status;
            return ctx.Response.WriteAsJsonAsync(new ErrorBody(code, message));
        }
    }
}
