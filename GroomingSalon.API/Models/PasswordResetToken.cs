namespace GroomingSalon.API.Models;

public class PasswordResetToken
{
    public uint Id { get; set; }

    public uint UserId { get; set; }

    public string UserType { get; set; } = null!;

    public string TokenHash { get; set; } = null!;

    public DateTime ExpiresAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public bool IsUsed { get; set; }
}