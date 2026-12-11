
using System.Security.Claims;
using GroomingSalon.API.Data;
using GroomingSalon.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LeaveRequestsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public LeaveRequestsController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll() =>
        Ok(await _db.LeaveRequests
            .Include(x => x.Groomer)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new
            {
                x.Id,
                x.GroomerId,
                GroomerName = x.Groomer.Name,
                x.StartDate,
                x.EndDate,
                x.Reason,
                x.Status,
                x.CreatedAt
            }).ToListAsync());

    [HttpGet("my")]
    [Authorize(Roles = "Groomer")]
    public async Task<IActionResult> GetMine()
    {
        if (!uint.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var id))
            return Unauthorized();

        return Ok(await _db.LeaveRequests
            .Where(x => x.GroomerId == id)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new
            {
                x.Id,
                x.GroomerId,
                x.StartDate,
                x.EndDate,
                x.Reason,
                x.Status,
                x.CreatedAt
            }).ToListAsync());
    }

    [HttpPost]
    [Authorize(Roles = "Groomer")]
    public async Task<IActionResult> Create(LeaveCreateDto dto)
    {
        if (!uint.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var id))
            return Unauthorized();

        DateTime start = dto.StartDate.Date;
        DateTime end = dto.EndDate.Date;

        int duration = (end - start).Days + 1;

        if (string.IsNullOrWhiteSpace(dto.Reason) ||
            dto.Reason.Trim().Length > 500 ||
            start < DateTime.Today.AddMonths(3) ||
            duration < 7 ||
            duration > 30)
        {
            return BadRequest(new
            {
                message = "Отпуск должен составлять от 7 до 30 календарных дней. Подать заявку можно не ранее чем за три месяца до начала отпуска."
            });
        }

        await using var transaction =
            await _db.Database.BeginTransactionAsync();

        try
        {

            await _db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE groomers SET id = id WHERE id = {id}");

            var groomerExists = await _db.Groomers
                .AnyAsync(g => g.Id == id);

            if (!groomerExists)
                return NotFound("Мастер не найден.");

            var usedDays = await GetUsedVacationDaysAsync(id);

            for (var date = start; date <= end; date = date.AddDays(1))
            {
                if (usedDays.Contains(date.Date))
                {
                    return Conflict(new
                    {
                        message = "Выбранный период пересекается с уже запланированным отпуском."
                    });
                }
            }

            foreach (var yearGroup in GetDaysByYear(start, end))
            {
                int used = usedDays.Count(d => d.Year == yearGroup.Key);

                if (used + yearGroup.Value > 60)
                {
                    return Conflict(new
                    {
                        message = $"В {yearGroup.Key} году превышен лимит отпуска. Осталось дней: {60 - used}."
                    });
                }
            }

            var entity = new LeaveRequest
            {
                GroomerId = id,
                StartDate = start,
                EndDate = end,
                Reason = dto.Reason.Trim(),
                Status = "pending",
                CreatedAt = DateTime.UtcNow
            };

            _db.LeaveRequests.Add(entity);
            await _db.SaveChangesAsync();

            await transaction.CommitAsync();

            return CreatedAtAction(
                nameof(GetMine),
                new { id = entity.Id },
                new { entity.Id, entity.Status });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    [HttpPatch("{id:int}/decision")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Decide(
        uint id,
        LeaveDecisionDto dto)
    {
        if (dto.Status is not ("approved" or "rejected"))
            return BadRequest(new
            {
                message = "Допустимые статусы: approved, rejected."
            });

        await using var transaction =
            await _db.Database.BeginTransactionAsync();

        try
        {
            var requestInfo = await _db.LeaveRequests
                .Where(x => x.Id == id)
                .Select(x => new { x.GroomerId })
                .FirstOrDefaultAsync();

            if (requestInfo == null)
                return NotFound();


            await _db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE groomers SET id = id WHERE id = {requestInfo.GroomerId}");

            var request = await _db.LeaveRequests
                .FirstOrDefaultAsync(x => x.Id == id);

            if (request == null)
                return NotFound();

            if (request.Status != "pending")
                return Conflict(new
                {
                    message = "Заявка уже обработана."
                });

            if (dto.Status == "approved")
            {
                int duration =
                    (request.EndDate.Date - request.StartDate.Date).Days + 1;

                if (duration < 7 || duration > 30)
                {
                    return Conflict(new
                    {
                        message = "Продолжительность отпуска должна составлять от 7 до 30 дней."
                    });
                }

                if (request.StartDate.Date < DateTime.Today.AddMonths(3))
                {
                    return Conflict(new
                    {
                        message = "Нельзя одобрить заявку: отпуск должен начинаться не раньше чем через три месяца."
                    });
                }

                var usedDays = await GetUsedVacationDaysAsync(
                    request.GroomerId,
                    request.Id);

                for (var date = request.StartDate.Date;
                     date <= request.EndDate.Date;
                     date = date.AddDays(1))
                {
                    if (usedDays.Contains(date))
                    {
                        return Conflict(new
                        {
                            message = "Отпуск пересекается с другим запланированным периодом."
                        });
                    }
                }

                foreach (var yearGroup in GetDaysByYear(
                    request.StartDate.Date,
                    request.EndDate.Date))
                {
                    int used = usedDays.Count(
                        d => d.Year == yearGroup.Key);

                    if (used + yearGroup.Value > 60)
                    {
                        return Conflict(new
                        {
                            message = $"Нельзя одобрить отпуск: в {yearGroup.Key} году превышен лимит 60 дней."
                        });
                    }
                }

                _db.GroomerTimeOffs.Add(new GroomerTimeOff
                {
                    GroomerId = request.GroomerId,
                    StartDatetime = request.StartDate.Date,
                    EndDatetime = request.EndDate.Date
                        .AddDays(1).AddTicks(-1),
                    Type = "vacation",
                    Comment = request.Reason
                });
            }

            request.Status = dto.Status;

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new { request.Id, request.Status });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    private async Task<HashSet<DateTime>> GetUsedVacationDaysAsync(
        uint groomerId,
        uint? excludeRequestId = null)
    {
        var days = new HashSet<DateTime>();

        var timeOffs = await _db.GroomerTimeOffs
            .Where(x =>
                x.GroomerId == groomerId &&
                x.Type == "vacation")
            .Select(x => new
            {
                x.StartDatetime,
                x.EndDatetime
            })
            .ToListAsync();

        foreach (var period in timeOffs)
        {
            AddDays(days, period.StartDatetime, period.EndDatetime);
        }

        var pendingRequests = await _db.LeaveRequests
            .Where(x =>
                x.GroomerId == groomerId &&
                x.Status == "pending" &&
                (excludeRequestId == null ||
                 x.Id != excludeRequestId.Value))
            .Select(x => new
            {
                x.StartDate,
                x.EndDate
            })
            .ToListAsync();

        foreach (var request in pendingRequests)
        {
            AddDays(days, request.StartDate, request.EndDate);
        }

        return days;
    }

    private static void AddDays(
        HashSet<DateTime> days,
        DateTime start,
        DateTime end)
    {
        for (var date = start.Date;
             date <= end.Date;
             date = date.AddDays(1))
        {
            days.Add(date);
        }
    }

    private static Dictionary<int, int> GetDaysByYear(
        DateTime start,
        DateTime end)
    {
        var result = new Dictionary<int, int>();

        for (var date = start.Date;
             date <= end.Date;
             date = date.AddDays(1))
        {
            if (!result.ContainsKey(date.Year))
                result[date.Year] = 0;

            result[date.Year]++;
        }

        return result;
    }
}

public class LeaveCreateDto
{
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Reason { get; set; } = "";
}

public class LeaveDecisionDto
{
    public string Status { get; set; } = "";
}
