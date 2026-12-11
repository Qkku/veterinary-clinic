
using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs.Users;

public class UpdateMyProfileDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(30)]
    public string? Phone { get; set; }
}
