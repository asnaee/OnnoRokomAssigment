using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OnnoRASSIGMENT.Common;
using OnnoRASSIGMENT.Dtos;
using OnnoRASSIGMENT.ModelClass;

namespace OnnoRASSIGMENT.Controllers;

[ApiController]
[Route("courses")]
public class CoursesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICacheService _cache;

    public CoursesController(AppDbContext db, ICacheService cache)
    {
        _db = db;
        _cache = cache;
    }

    [HttpPatch("{courseId}")]
    public async Task<IActionResult> UpdateFee(Guid courseId, [FromBody] UpdateCourseFeeRequest req)
    {
        var fee = Validate.Fee(req.Fee);

        var course = await _db.Courses.FirstOrDefaultAsync(c => c.Id == courseId)
            ?? throw ApiException.NotFound("এই course পাওয়া যায়নি।", "course_not_found");

        course.CurrentFee = fee;
        course.UpdatedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync();
        await _cache.RemoveAsync(CacheKeys.Programs);

        return Ok(new CourseDto(course.Id, course.Name, course.CurrentFee));
    }
}