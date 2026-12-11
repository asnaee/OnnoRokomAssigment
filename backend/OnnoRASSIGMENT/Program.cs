using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OnnoRASSIGMENT.Common;
using OnnoRASSIGMENT.ModelClass;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(o =>
    {
        o.InvalidModelStateResponseFactory = ctx =>
        {
            var first = ctx.ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault(m => !string.IsNullOrWhiteSpace(m));
            var msg = "ইনপুটে ভুল আছে।" + (first is null ? "" : " " + first);
            return new BadRequestObjectResult(new ErrorBody("invalid_input", msg));
        };
    });

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Postgres"))
     .UseSnakeCaseNamingConvention());
//For Radis connection
builder.Services.AddSingleton<ICacheService>(sp =>
    new RedisCacheService(
        builder.Configuration.GetConnectionString("Redis"),
        sp.GetRequiredService<ILogger<RedisCacheService>>()));

builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins("http://localhost:5173")
    .AllowAnyHeader().AllowAnyMethod()
    .WithExposedHeaders("Idempotent-Replayed")));

var app = builder.Build();

app.UseCors();
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}
app.UseMiddleware<ErrorHandlingMiddleware>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
