
using System.ComponentModel.DataAnnotations;

namespace GroomingSalon.API.DTOs.Groomers;

public class UpdateMyGroomerProfileDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(30)]
    public string? Phone { get; set; }

    [Range(18, 100)]
    public byte? Age { get; set; }

    [StringLength(255)]
    public string? Education { get; set; }

    [Range(0, 100)]
    public ushort? ExperienceYears { get; set; }

    [StringLength(150)]
    public string? Specialization { get; set; }
}
