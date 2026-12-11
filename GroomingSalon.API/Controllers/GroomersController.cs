using GroomingSalon.API.Data;
using GroomingSalon.API.DTOs;
using GroomingSalon.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GroomingSalon.API.Services;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using GroomingSalon.API.DTOs.Groomers;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GroomersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<Groomer> _passwordHasher;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;

    public GroomersController(
    ApplicationDbContext context,
    IPasswordHasher<Groomer> passwordHasher,
    IEmailService emailService,
    IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _emailService = emailService;
        _configuration = configuration;
    }

    [HttpGet]
    public async Task<IActionResult> GetGroomers(
    [FromQuery] string? search,
    [FromQuery] string? specialization,
    [FromQuery] int? minExperience,
    [FromQuery] int? maxExperience,
    [FromQuery] bool? isActive)
    {
        bool isAdmin = User.IsInRole("Admin");


        if (isAdmin)
        {
            if (minExperience < 0 || maxExperience < 0)
            {
                return BadRequest(new
                {
                    message = "Стаж не может быть отрицательным."
                });
            }

            if (minExperience.HasValue &&
                maxExperience.HasValue &&
                minExperience > maxExperience)
            {
                return BadRequest(new
                {
                    message = "Минимальный стаж не может превышать максимальный."
                });
            }
        }

        IQueryable<Groomer> query = _context.Groomers.AsNoTracking();

        if (isAdmin)
        {

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();

                query = query.Where(g =>
                    g.Name.Contains(term) ||
                    g.Email.Contains(term) ||
                    (g.Phone != null && g.Phone.Contains(term)));
            }

            if (!string.IsNullOrWhiteSpace(specialization))
            {
                var term = specialization.Trim();

                query = query.Where(g =>
                    g.Specialization != null &&
                    g.Specialization.Contains(term));
            }

            if (minExperience.HasValue)
            {
                query = query.Where(g =>
                    g.ExperienceYears.HasValue &&
                    g.ExperienceYears.Value >= minExperience.Value);
            }

            if (maxExperience.HasValue)
            {
                query = query.Where(g =>
                    g.ExperienceYears.HasValue &&
                    g.ExperienceYears.Value <= maxExperience.Value);
            }

            if (isActive.HasValue)
            {
                query = query.Where(g => g.IsActive == isActive.Value);
            }

            var adminGroomers = await query
                .OrderBy(g => g.Name)
                .Select(g => new
                {
                    g.Id,
                    g.Name,
                    g.Email,
                    g.Phone,
                    g.Age,
                    g.Education,
                    g.ExperienceYears,
                    g.Specialization,
                    g.IsActive,
                    g.ImageUrl,
                    g.CreatedAt
                })
                .ToListAsync();

            return Ok(adminGroomers);
        }

        var publicGroomers = await query
            .Where(g => g.IsActive == true)
            .OrderBy(g => g.Name)
            .Select(g => new
            {
                g.Id,
                g.Name,
                g.Education,
                g.ExperienceYears,
                g.Specialization,
                g.ImageUrl
            })
            .ToListAsync();

        return Ok(publicGroomers);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetGroomer(uint id)
    {
        bool isAdmin = User.IsInRole("Admin");

        if (isAdmin)
        {
            var adminGroomer = await _context.Groomers
                .AsNoTracking()
                .Where(g => g.Id == id)
                .Select(g => new
                {
                    g.Id,
                    g.Name,
                    g.Email,
                    g.Phone,
                    g.Age,
                    g.Education,
                    g.ExperienceYears,
                    g.Specialization,
                    g.IsActive,
                    g.ImageUrl,
                    g.CreatedAt
                })
                .FirstOrDefaultAsync();

            return adminGroomer == null
                ? NotFound()
                : Ok(adminGroomer);
        }

        // Публичная карточка: только активные мастера.
        var publicGroomer = await _context.Groomers
            .AsNoTracking()
            .Where(g => g.Id == id && g.IsActive == true)
            .Select(g => new
            {
                g.Id,
                g.Name,
                g.Education,
                g.ExperienceYears,
                g.Specialization,
                g.ImageUrl
            })
            .FirstOrDefaultAsync();

        return publicGroomer == null
            ? NotFound()
            : Ok(publicGroomer);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateGroomer(CreateGroomerDto dto)
    {
        var email = dto.Email.Trim();

        if (await _context.Groomers.AnyAsync(g => g.Email == email))
            return Conflict(new { message = "Мастер с таким email уже существует." });

        var invitationToken = WebEncoders.Base64UrlEncode(
            RandomNumberGenerator.GetBytes(32));

        var tokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(invitationToken)));

        var groomer = new Groomer
        {
            Name = dto.Name.Trim(),
            Email = email,
            Phone = dto.Phone,
            Age = dto.Age,
            Education = dto.Education,
            ExperienceYears = dto.ExperienceYears,
            Specialization = dto.Specialization,
            IsActive = true,
            IsAccountActivated = false,
            InvitationTokenHash = tokenHash,
            InvitationExpiresAt = DateTime.UtcNow.AddHours(24),
            CreatedAt = DateTime.UtcNow
        };

        var temporaryPassword = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(48));

        groomer.PasswordHash = _passwordHasher.HashPassword(
            groomer, temporaryPassword);

        _context.Groomers.Add(groomer);
        await _context.SaveChangesAsync();

        var invitationUrl = _configuration["Frontend:GroomerInvitationUrl"];

        if (string.IsNullOrWhiteSpace(invitationUrl))
            return StatusCode(500, new
            {
                message = "Не настроена ссылка активации мастера."
            });

        var invitationLink =
            $"{invitationUrl}?token={Uri.EscapeDataString(invitationToken)}";

        await _emailService.SendEmailAsync(
            groomer.Email,
            "Приглашение в Grooming Salon",
            $"""
        <h2>Здравствуйте, {System.Net.WebUtility.HtmlEncode(groomer.Name)}!</h2>
        <p>Вас пригласили в систему Grooming Salon в качестве мастера.</p>
        <p>Для активации аккаунта и создания пароля перейдите по ссылке:</p>
        <p><a href="{invitationLink}">Активировать аккаунт</a></p>
        <p>Ссылка действительна в течение 24 часов.</p>
        """);

        return CreatedAtAction(nameof(GetGroomer), new { id = groomer.Id }, new
        {
            groomer.Id,
            groomer.Name,
            groomer.Email,
            message = "Мастер создан. Приглашение отправлено на почту."
        });
    }

    [AllowAnonymous]
    [HttpPost("activate")]
    public async Task<IActionResult> ActivateGroomer(ActivateGroomerDto dto)
    {
        var tokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(dto.Token)));

        var groomer = await _context.Groomers.FirstOrDefaultAsync(
            g => g.InvitationTokenHash == tokenHash);

        if (groomer == null)
            return BadRequest(new
            {
                message = "Ссылка недействительна или уже использована."
            });

        if (groomer.InvitationExpiresAt == null ||
            groomer.InvitationExpiresAt <= DateTime.UtcNow)
        {
            return BadRequest(new
            {
                message = "Срок действия ссылки истёк. Обратитесь к администратору."
            });
        }

        if (groomer.IsAccountActivated)
            return BadRequest(new
            {
                message = "Аккаунт уже активирован."
            });

        groomer.PasswordHash = _passwordHasher.HashPassword(
            groomer, dto.Password);

        groomer.IsAccountActivated = true;
        groomer.InvitationTokenHash = null;
        groomer.InvitationExpiresAt = null;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Аккаунт мастера успешно активирован. Теперь можно войти."
        });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateGroomer(uint id, UpdateGroomerDto dto)
    {
        var groomer = await _context.Groomers.FindAsync(id);

        if (groomer == null)
            return NotFound();

        var email = dto.Email.Trim();
        var emailExists = await _context.Groomers
            .AnyAsync(g => g.Email == email && g.Id != id);

        if (emailExists)
            return Conflict(new { message = "Этот email уже используется другим мастером." });

        groomer.Name = dto.Name.Trim();
        groomer.Email = email;
        groomer.Phone = dto.Phone;
        groomer.Age = dto.Age;
        groomer.Education = dto.Education;
        groomer.ExperienceYears = dto.ExperienceYears;
        groomer.Specialization = dto.Specialization;
        groomer.IsActive = dto.IsActive;

        if (!string.IsNullOrWhiteSpace(dto.Password))
        {
            if (dto.Password.Length < 8)
                return BadRequest(new { message = "Пароль должен содержать минимум 8 символов." });

            groomer.PasswordHash = _passwordHasher.HashPassword(groomer, dto.Password);
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            groomer.Id,
            groomer.Name,
            groomer.Email,
            groomer.Phone,
            groomer.Age,
            groomer.Education,
            groomer.ExperienceYears,
            groomer.Specialization,
            groomer.IsActive,
            groomer.ImageUrl,
            groomer.CreatedAt
        });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteGroomer(uint id)
    {
        var groomer = await _context.Groomers.FindAsync(id);

        if (groomer == null)
            return NotFound();

        _context.Groomers.Remove(groomer);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
