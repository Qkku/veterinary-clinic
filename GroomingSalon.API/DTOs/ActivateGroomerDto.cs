using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs;

public class ActivateGroomerDto
{
    [Required]
    public string Token { get; set; } = null!;

    [Required]
    [MinLength(8)]
    [StringLength(100)]
    public string Password { get; set; } = null!;
}