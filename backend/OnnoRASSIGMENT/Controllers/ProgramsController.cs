using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OnnoRASSIGMENT.Common;
using OnnoRASSIGMENT.Dtos;
using OnnoRASSIGMENT.ModelClass;


namespace OnnoRASSIGMENT.Controllers;

[ApiController]
[Route("programs")]
public class ProgramsController : ControllerBase
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromSeconds(60);
    private readonly AppDbContext _db;
    private readonly ICacheService _cache;

    public ProgramsController(AppDbContext db, ICacheService cache)
    {
        _db = db;
        _cache = cache;
    }

    [HttpGet]
    public async Task<ActionResult<List<ProgramDto>>> GetAll()
    {
        var cached = await _cache.GetAsync<List<ProgramDto>>(CacheKeys.Programs);
        if (cached is not null) return cached;

        var list = await _db.Programs.AsNoTracking()
            .OrderBy(p => p.CreatedAt)
            .Select(p => new ProgramDto(
                p.Id, p.Name, p.CreatedAt,
                p.Courses.OrderBy(c => c.Name)
                    .Select(c => new CourseDto(c.Id, c.Name, c.CurrentFee))
                    .ToList()))
            .ToListAsync();

        await _cache.SetAsync(CacheKeys.Programs, list, CacheTtl);
        return list;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProgramRequest req)
    {
        var name = Validate.Name(req.Name, "Program-এর নাম", 200);
        if (req.Courses is null || req.Courses.Count == 0)
            throw ApiException.BadRequest("কমপক্ষে একটি course দিতে হবে।");

        var now = DateTimeOffset.UtcNow;
        var program = new TrainingProgram { Id = Guid.NewGuid(), Name = name, CreatedAt = now };
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var c in req.Courses)
        {
            var cname = Validate.Name(c?.Name, "Course-এর নাম", 200);
            var fee = Validate.Fee(c?.Fee, $"\"{cname}\" course-এর fee");
            if (!seen.Add(cname))
                throw ApiException.BadRequest($"\"{cname}\" course একই program-এ দুইবার দেওয়া হয়েছে।");

            program.Courses.Add(new Course
            {
                Id = Guid.NewGuid(),
                ProgramId = program.Id,
                Name = cname,
                CurrentFee = fee,
                UpdatedAt = now
            });
        }

        _db.Programs.Add(program);
        await _db.SaveChangesAsync();
        await _cache.RemoveAsync(CacheKeys.Programs);

        var dto = new ProgramDto(
            program.Id, program.Name, program.CreatedAt,
            program.Courses.OrderBy(c => c.Name)
                .Select(c => new CourseDto(c.Id, c.Name, c.CurrentFee))
                .ToList());
        return StatusCode(201, dto);
    }
}