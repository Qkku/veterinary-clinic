using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs;

public class ResendEmailConfirmationDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = null!;
}