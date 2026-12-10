
using GroomingSalon.API.Data;
using GroomingSalon.API.DTOs;
using GroomingSalon.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/Users")]
public class EmailConfirmationController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;

    public EmailConfirmationController(
        ApplicationDbContext context,
        IEmailService emailService,
        IConfiguration configuration)
    {
        _context = context;
        _emailService = emailService;
        _configuration = configuration;
    }

    [HttpPost("resend-confirmation")]
    [AllowAnonymous]
    public async Task<IActionResult> ResendConfirmation(
        ResendEmailConfirmationDto dto)
    {
        const string responseMessage =
            "Если аккаунт существует и почта ещё не подтверждена, письмо будет отправлено.";

        var email = dto.Email.Trim();

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user == null || user.IsEmailConfirmed)
            return Ok(new { message = responseMessage });

        if (user.EmailConfirmationResendCount >= 3)
            return Ok(new { message = responseMessage });

        var lastSentAt = user.EmailConfirmationLastSentAt ?? user.CreatedAt;

        if (DateTime.UtcNow - lastSentAt < TimeSpan.FromMinutes(1))
            return Ok(new { message = responseMessage });

        var token = Microsoft.AspNetCore.WebUtilities.WebEncoders
            .Base64UrlEncode(RandomNumberGenerator.GetBytes(32));

        var tokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(token)));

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

        user.EmailConfirmationTokenHash = tokenHash;
        user.EmailConfirmationExpiresAt = DateTime.UtcNow.AddHours(24);
        user.EmailConfirmationLastSentAt = DateTime.UtcNow;
        user.EmailConfirmationResendCount++;

        await _context.SaveChangesAsync();

        var encodedToken = Uri.EscapeDataString(token);

        var localLink = $"{localUrl}?token={encodedToken}";
        var publicLink = $"{publicUrl}?token={encodedToken}";

        await _emailService.SendEmailAsync(
            user.Email,
            "Повторное подтверждение почты — Grooming Salon",
            $"""
            <h2>Подтверждение электронной почты</h2>
            <p>Вы запросили повторную отправку ссылки для подтверждения.</p>
            <p><a href="{localLink}">Открыть локальную версию</a></p>
            <p><a href="{publicLink}">Открыть через интернет</a></p>
            <p>Ссылка действительна в течение 24 часов.</p>
            """);

        return Ok(new { message = responseMessage });
    }
}
