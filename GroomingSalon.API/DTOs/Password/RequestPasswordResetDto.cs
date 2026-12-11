using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs.Password;

public class RequestPasswordResetDto
{
    [Required]
    [EmailAddress]
    [StringLength(150)]
    public string Email { get; set; } = string.Empty;
}