using GroomingSalon.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class EmailTestController : ControllerBase
{
    private readonly IEmailService _emailService;

    public EmailTestController(IEmailService emailService)
    {
        _emailService = emailService;
    }

    [HttpPost("send")]
    public async Task<IActionResult> SendTestEmail(string recipient)
    {
        await _emailService.SendEmailAsync(
            recipient,
            "Тестовое письмо Grooming Salon",
            "<h2>Почта подключена!</h2><p>Сервис отправки писем работает.</p>");

        return Ok(new { message = "Письмо отправлено." });
    }
}