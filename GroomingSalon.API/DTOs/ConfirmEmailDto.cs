using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs;

public class ConfirmEmailDto
{
    [Required]
    public string Token { get; set; } = null!;
}