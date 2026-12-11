using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs.Password;

public class ConfirmPasswordResetDto
{
    [Required]
    public string Token { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    [StringLength(100)]
    public string NewPassword { get; set; } = string.Empty;
}