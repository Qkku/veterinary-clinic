namespace GroomingSalon.API.Models;

public class EmailVerification
{
    public uint Id { get; set; }

    public uint UserId { get; set; }

    public string UserType { get; set; } = null!;

    public string TokenHash { get; set; } = null!;

    public DateTime ExpiresAt { get; set; }

    public DateTime LastSentAt { get; set; }

    public int ResendCount { get; set; } = 0;

    public bool IsUsed { get; set; } = false;
}