namespace HNExpress.Api.Models;

public class UserRole
{
    public ulong UserId { get; set; }

    public uint RoleId { get; set; }

    public ulong? AssignedByUserId { get; set; }

    public DateTime AssignedAtUtc { get; set; }

    public User User { get; set; } = null!;

    public Role Role { get; set; } = null!;

    public User? AssignedByUser { get; set; }
}