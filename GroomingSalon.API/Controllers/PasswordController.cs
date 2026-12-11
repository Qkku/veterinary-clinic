using GroomingSalon.API.Data;
using GroomingSalon.API.DTOs.Password;
using GroomingSalon.API.Models;
using GroomingSalon.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.WebUtilities;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PasswordController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;
    private readonly IPasswordHasher<User> _userPasswordHasher;
    private readonly IPasswordHasher<Groomer> _groomerPasswordHasher;

    private const int TokenLifetimeHours = 1;
    private const int MinimumResendIntervalMinutes = 1;
    private const int MaxRequestsPerDay = 3;

    private const string GenericResponse =
        "Если аккаунт с таким email существует, письмо для восстановления пароля будет отправлено.";

    public PasswordController(
        ApplicationDbContext context,
        IEmailService emailService,
        IConfiguration configuration,
        IPasswordHasher<User> userPasswordHasher,
        IPasswordHasher<Groomer> groomerPasswordHasher)
    {
        _context = context;
        _emailService = emailService;
        _configuration = configuration;
        _userPasswordHasher = userPasswordHasher;
        _groomerPasswordHasher = groomerPasswordHasher;
    }

    // Восстановление пароля без авторизации
    [AllowAnonymous]
    [HttpPost("request")]
    public async Task<IActionResult> RequestReset(RequestPasswordResetDto dto)
    {
        var email = dto.Email.Trim();

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user != null)
        {
            await SendResetEmail(user.Id, user.Email, "user");
            return Ok(new { message = GenericResponse });
        }

        var groomer = await _context.Groomers
            .FirstOrDefaultAsync(g => g.Email == email);

        if (groomer != null)
        {
            await SendResetEmail(groomer.Id, groomer.Email, "groomer");
        }

        return Ok(new { message = GenericResponse });
    }

    // Смена пароля из личного кабинета
    [Authorize]
    [HttpPost("request-authenticated")]
    public async Task<IActionResult> RequestAuthenticatedReset()
    {
        var idValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var role = User.FindFirstValue(ClaimTypes.Role);

        if (!uint.TryParse(idValue, out var id))
            return Unauthorized();

        if (role == "Groomer")
        {
            var groomer = await _context.Groomers
                .FirstOrDefaultAsync(g => g.Id == id);

            if (groomer == null)
                return Unauthorized();

            var result = await SendResetEmail(
                groomer.Id, groomer.Email, "groomer");

            if (!result)
                return BadRequest(new
                {
                    message = "Лимит отправки писем исчерпан. Попробуйте позже."
                });

            return Ok(new
            {
                message = "Письмо для смены пароля отправлено на вашу почту."
            });
        }

        if (role == "Customer" || role == "Admin")
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == id);

            if (user == null)
                return Unauthorized();

            var result = await SendResetEmail(
                user.Id, user.Email, "user");

            if (!result)
                return BadRequest(new
                {
                    message = "Лимит отправки писем исчерпан. Попробуйте позже."
                });

            return Ok(new
            {
                message = "Письмо для смены пароля отправлено на вашу почту."
            });
        }

        return Forbid();
    }

    // Подтверждение смены / восстановления пароля
    [AllowAnonymous]
    [HttpPost("confirm")]
    public async Task<IActionResult> ConfirmReset(ConfirmPasswordResetDto dto)
    {
        var tokenHash = HashToken(dto.Token);

        var resetToken = await _context.PasswordResetTokens
            .FirstOrDefaultAsync(t =>
                t.TokenHash == tokenHash &&
                !t.IsUsed);

        if (resetToken == null ||
            resetToken.ExpiresAt <= DateTime.UtcNow)
        {
            return BadRequest(new
            {
                message = "Ссылка недействительна или срок её действия истёк."
            });
        }

        if (resetToken.UserType == "user")
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == resetToken.UserId);

            if (user == null)
                return BadRequest(new { message = "Аккаунт не найден." });

            user.PasswordHash = _userPasswordHasher.HashPassword(
                user, dto.NewPassword);
        }
        else if (resetToken.UserType == "groomer")
        {
            var groomer = await _context.Groomers
                .FirstOrDefaultAsync(g => g.Id == resetToken.UserId);

            if (groomer == null)
                return BadRequest(new { message = "Аккаунт не найден." });

            groomer.PasswordHash = _groomerPasswordHasher.HashPassword(
                groomer, dto.NewPassword);
        }
        else
        {
            return BadRequest(new { message = "Некорректный тип аккаунта." });
        }

        resetToken.IsUsed = true;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Пароль успешно изменён. Теперь вы можете войти с новым паролем."
        });
    }

    private async Task<bool> SendResetEmail(
        uint userId,
        string email,
        string userType)
    {
        var now = DateTime.UtcNow;

        var recentTokens = await _context.PasswordResetTokens
            .Where(t =>
                t.UserId == userId &&
                t.UserType == userType &&
                t.CreatedAt >= now.AddHours(-24))
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        if (recentTokens.Count >= MaxRequestsPerDay)
            return false;

        if (recentTokens.Any() &&
            now - recentTokens[0].CreatedAt <
            TimeSpan.FromMinutes(MinimumResendIntervalMinutes))
        {
            return false;
        }

        // Старые неиспользованные токены больше не должны работать.
        var oldTokens = await _context.PasswordResetTokens
            .Where(t =>
                t.UserId == userId &&
                t.UserType == userType &&
                !t.IsUsed)
            .ToListAsync();

        foreach (var oldToken in oldTokens)
            oldToken.IsUsed = true;

        var token = WebEncoders.Base64UrlEncode(
            RandomNumberGenerator.GetBytes(32));

        var tokenHash = HashToken(token);

        _context.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = userId,
            UserType = userType,
            TokenHash = tokenHash,
            ExpiresAt = now.AddHours(TokenLifetimeHours),
            CreatedAt = now,
            IsUsed = false
        });

        await _context.SaveChangesAsync();

        var localUrl = _configuration["Frontend:PasswordResetLocalUrl"];
        var publicUrl = _configuration["Frontend:PasswordResetPublicUrl"];

        if (string.IsNullOrWhiteSpace(localUrl) ||
            string.IsNullOrWhiteSpace(publicUrl))
        {
            throw new InvalidOperationException(
                "Не настроены ссылки восстановления пароля.");
        }

        var encodedToken = Uri.EscapeDataString(token);

        var localLink = $"{localUrl}?token={encodedToken}";
        var publicLink = $"{publicUrl}?token={encodedToken}";

        await _emailService.SendEmailAsync(
            email,
            "Восстановление пароля — Grooming Salon",
            $"""
            <h2>Смена пароля</h2>
            <p>Вы запросили смену или восстановление пароля.</p>
            <p><a href="{localLink}">Открыть локальную версию</a></p>
            <p><a href="{publicLink}">Открыть через интернет</a></p>
            <p>Ссылка действительна в течение {TokenLifetimeHours} часа.</p>
            <p>Если вы не запрашивали смену пароля, просто проигнорируйте это письмо.</p>
            """);

        return true;
    }

    private static string HashToken(string token)
    {
        return Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }
}   