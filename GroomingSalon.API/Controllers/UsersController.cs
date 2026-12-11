
using GroomingSalon.API.Data;
using GroomingSalon.API.DTOs;
using GroomingSalon.API.Models;
using GroomingSalon.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using GroomingSalon.API.DTOs.Users;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;

    public UsersController(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher,
        IEmailService emailService,
        IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _emailService = emailService;
        _configuration = configuration;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _context.Users.Select(u => new
        {
            u.Id,
            u.Name,
            u.Email,
            u.Phone,
            u.IsAdmin,
            u.IsBanned,
            u.ImageUrl,
            u.CreatedAt
        }).ToListAsync();

        return Ok(users);
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetUser(uint id)
    {
        var user = await _context.Users
            .Where(u => u.Id == id)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Phone,
                u.IsAdmin,
                u.IsBanned,
                u.ImageUrl,
                u.CreatedAt
            })
            .FirstOrDefaultAsync();

        return user == null ? NotFound() : Ok(user);
    }


    // Получение и изменение собственного профиля
    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var idValue = User.FindFirstValue(
            System.Security.Claims.ClaimTypes.NameIdentifier);

        if (!uint.TryParse(idValue, out var userId))
            return Unauthorized();

        var user = await _context.Users
            .Where(u => u.Id == userId)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Phone,
                u.IsAdmin,
                u.ImageUrl,
                u.CreatedAt
            })
            .FirstOrDefaultAsync();

        if (user == null)
            return NotFound(new { message = "Пользователь не найден." });

        return Ok(user);
    }

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMyProfile(
        UpdateMyProfileDto dto)
    {
        var idValue = User.FindFirstValue(
            System.Security.Claims.ClaimTypes.NameIdentifier);

        if (!uint.TryParse(idValue, out var userId))
            return Unauthorized();

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound(new { message = "Пользователь не найден." });

        user.Name = dto.Name.Trim();
        user.Phone = dto.Phone?.Trim();

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Профиль успешно обновлён.",
            user.Id,
            user.Name,
            user.Email,
            user.Phone,
            user.IsAdmin,
            user.ImageUrl,
            user.CreatedAt
        });
    }



    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register(RegisterUserDto dto)
    {
        var email = dto.Email.Trim();

        if (await _context.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "Пользователь с таким email уже существует." });

        var token = WebEncoders.Base64UrlEncode(
            RandomNumberGenerator.GetBytes(32));

        var tokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = email,
            Phone = dto.Phone?.Trim(),
            IsAdmin = false,
            IsEmailConfirmed = false,
            EmailConfirmationTokenHash = tokenHash,
            EmailConfirmationExpiresAt = DateTime.UtcNow.AddHours(24),
            CreatedAt = DateTime.UtcNow,
            EmailConfirmationLastSentAt = DateTime.UtcNow,
            EmailConfirmationResendCount = 0
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, dto.Password);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var localUrl = _configuration["Frontend:LocalEmailConfirmationUrl"];
        var publicUrl = _configuration["Frontend:PublicEmailConfirmationUrl"];

        if (string.IsNullOrWhiteSpace(localUrl) ||
            string.IsNullOrWhiteSpace(publicUrl))
        {
            return StatusCode(500, new
            {
                message = "Не настроены ссылки подтверждения почты."
            });
        }

        var encodedToken = Uri.EscapeDataString(token);

        var localLink = $"{localUrl}?token={encodedToken}";
        var publicLink = $"{publicUrl}?token={encodedToken}";

        await _emailService.SendEmailAsync(
            user.Email,
            "Подтверждение регистрации — Grooming Salon",
            $"""
            <h2>Подтверждение электронной почты</h2>
            <p>Для завершения регистрации перейдите по одной из ссылок:</p>

            <p>
                <a href="{localLink}">Открыть локальную версию</a>
            </p>

            <p>
                <a href="{publicLink}">Открыть через интернет</a>
            </p>

            <p>Ссылка действительна в течение 24 часов.</p>
            """);

        return StatusCode(StatusCodes.Status201Created, new
        {
            message = "Аккаунт создан. Для завершения регистрации подтвердите почту по ссылке из письма.",
            user.Email
        });
    }

    [HttpPost("confirm-email")]
    [AllowAnonymous]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailDto dto)
    {
        var tokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(dto.Token)));

        var user = await _context.Users.FirstOrDefaultAsync(
            u => u.EmailConfirmationTokenHash == tokenHash);

        if (user == null)
            return BadRequest(new { message = "Ссылка недействительна или уже использована." });

        if (user.EmailConfirmationExpiresAt == null ||
            user.EmailConfirmationExpiresAt <= DateTime.UtcNow)
        {
            return BadRequest(new { message = "Срок действия ссылки истёк. Запросите новую ссылку." });
        }

        user.IsEmailConfirmed = true;
        user.EmailConfirmationTokenHash = null;
        user.EmailConfirmationExpiresAt = null;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Электронная почта успешно подтверждена." });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateUser(uint id, User updatedUser)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound();

        var email = updatedUser.Email.Trim();

        if (await _context.Users.AnyAsync(u => u.Email == email && u.Id != id))
            return Conflict(new { message = "Этот email уже используется другим пользователем." });

        user.Name = updatedUser.Name.Trim();
        user.Email = email;
        user.Phone = updatedUser.Phone?.Trim();

        // ImageUrl меняется через ImagesController.

        await _context.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.Name,
            user.Email,
            user.Phone,
            user.IsAdmin,
            user.IsBanned,
            user.ImageUrl,
            user.CreatedAt
        });
    }

    [HttpPut("{id:int}/ban")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> BanUser(uint id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound(new { message = "Пользователь не найден." });

        if (user.IsAdmin)
            return BadRequest(new { message = "Нельзя заблокировать администратора." });

        user.IsBanned = true;

        var futureAppointments = await _context.Appointments
            .Where(a => a.Pet.UserId == id
                && a.StartDatetime > DateTime.Now
                && (a.Status == "booked"))
            .ToListAsync();

        foreach (var appointment in futureAppointments)
            appointment.Status = "cancelled";

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Пользователь заблокирован.",
            userId = user.Id,
            user.IsBanned,
            cancelledAppointments = futureAppointments.Count
        });
    }

    [HttpPut("{id:int}/unban")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UnbanUser(uint id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound(new { message = "Пользователь не найден." });

        user.IsBanned = false;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Пользователь разблокирован.",
            userId = user.Id,
            user.IsBanned
        });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteUser(uint id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound();

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
