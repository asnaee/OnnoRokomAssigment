using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OnnoRASSIGMENT.Common;
using OnnoRASSIGMENT.Dtos;
using OnnoRASSIGMENT.ModelClass;

namespace OnnoRASSIGMENT.Controllers;

[ApiController]
[Route("branches")]
public class BranchesController : ControllerBase
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromSeconds(60);
    private readonly AppDbContext _db;
    private readonly ICacheService _cache;

    public BranchesController(AppDbContext db, ICacheService cache)
    {
        _db = db;
        _cache = cache;
    }

    [HttpGet]
    public async Task<ActionResult<List<BranchDto>>> GetAll()
    {
        var cached = await _cache.GetAsync<List<BranchDto>>(CacheKeys.Branches);
        if (cached is not null) return cached;

        var list = await _db.Branches.AsNoTracking()
            .OrderBy(b => b.Code)
            .Select(b => new BranchDto(b.Id, b.Code, b.Name, b.CreatedAt))
            .ToListAsync();

        await _cache.SetAsync(CacheKeys.Branches, list, CacheTtl);
        return list;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBranchRequest req)
    {
        var name = Validate.Name(req.Name, "Branch-এর নাম", 150);

        await using var tx = await _db.Database.BeginTransactionAsync();
        // একসাথে দুটো branch তৈরি হলেও একই code যেন না যায়
        await _db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(7001)");

        if (await _db.Branches.AnyAsync(b => b.Name.ToLower() == name.ToLower()))
            throw ApiException.Conflict("এই নামে আগেই একটি branch আছে।", "branch_exists");

        var codes = await _db.Branches.Select(b => b.Code).ToListAsync();
        int next = codes.Count == 0 ? 1 : codes.Max(c => int.Parse(c)) + 1;
        if (next > 999)
            throw ApiException.Unprocessable("সর্বোচ্চ ৯৯৯টি branch তৈরি করা যায়।", "branch_limit");

        var branch = new Branch
        {
            Id = Guid.NewGuid(),
            Code = next.ToString("D3"),
            Name = name,
            CreatedAt = DateTimeOffset.UtcNow
        };
        _db.Branches.Add(branch);
        _db.BranchReceiptCounters.Add(new BranchReceiptCounter { BranchId = branch.Id, LastSerial = 0 });

        await _db.SaveChangesAsync();
        await tx.CommitAsync();
        await _cache.RemoveAsync(CacheKeys.Branches);

        return StatusCode(201, new BranchDto(branch.Id, branch.Code, branch.Name, branch.CreatedAt));
    }
}



//{
//  "id": "97a2a055-154b-4970-92e0-99875f578bbf",
//  "name": "Web Development - Spring 2027 Batch",
//  "createdAt": "2026-12-09T18:30:06.5642375+00:00",
//  "courses": [
//    {
//      "id": "08e24057-805a-4f91-b04c-e08e221a932d",
//      "name": "Backend",
//      "fee": 7000
//    },
//    {
//    "id": "497e1287-1089-4035-b472-7c94a6dc1f8c",
//      "name": "Database",
//      "fee": 4000
//    },
//    {
//    "id": "eb86da0c-285a-45b5-bc3b-3095e039d2b3",
//      "name": "Frontend",
//      "fee": 5000
//    }
//  ]
//}