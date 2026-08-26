using HNExpress.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Shipment> Shipments => Set<Shipment>();

    public DbSet<User> Users => Set<User>();

    public DbSet<Role> Roles => Set<Role>();

    public DbSet<UserRole> UserRoles => Set<UserRole>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(user => user.Id);
            entity.Property(user => user.Id)
              .HasColumnName("id");
            entity.Property(user => user.FullName)
              .HasColumnName("full_name")
              .HasMaxLength(120);
            entity.Property(user => user.Email)
              .HasColumnName("email")
              .HasMaxLength(180);
            entity.Property(user => user.Phone)
             .HasColumnName("phone")
             .HasMaxLength(20);

            entity.Property(user => user.PasswordHash)
             .HasColumnName("password_hash")
             .HasMaxLength(500);

            entity.Property(user => user.IsActive)
              .HasColumnName("is_active");

            entity.Property(user => user.LastLoginAtUtc)
            .HasColumnName("last_login_at_utc");

            entity.Property(user => user.CreatedAtUtc)
               .HasColumnName("created_at_utc");

            entity.Property(user => user.UpdatedAtUtc)
            .HasColumnName("updated_at_utc");

            entity.HasIndex(user => user.Email)
            .IsUnique();

            entity.HasIndex(user => user.Phone)
            .IsUnique();

        });
        modelBuilder.Entity<Role>(entity =>
        {
            entity.ToTable("roles");
            entity.HasKey(role => role.Id);

            entity.Property(role => role.Id)
                .HasColumnName("id");

            entity.Property(role => role.Code)
                .HasColumnName("code")
                     .HasMaxLength(40);

            entity.Property(role => role.Name)
                 .HasColumnName("name")
                     .HasMaxLength(100);

            entity.Property(role => role.Description)
                .HasColumnName("description")
                    .HasMaxLength(500);

            entity.Property(role => role.IsActive)
                .HasColumnName("is_active");

            entity.Property(role => role.CreatedAtUtc)
                .HasColumnName("created_at_utc");

            entity.HasIndex(role => role.Code)
                .IsUnique();
        });

        modelBuilder.Entity<UserRole>(entity =>
        {
            entity.ToTable("user_roles");
            entity.HasKey(userRole => new { userRole.UserId, userRole.RoleId });

            entity.Property(userRole => userRole.UserId)
                .HasColumnName("user_id");

            entity.Property(userRole => userRole.RoleId)
                .HasColumnName("role_id");

            entity.Property(userRole => userRole.AssignedByUserId)
                .HasColumnName("assigned_by_user_id");

            entity.Property(userRole => userRole.AssignedAtUtc)
                .HasColumnName("assigned_at_utc");

            entity.HasOne(userRole => userRole.User)
                .WithMany()
                .HasForeignKey(userRole => userRole.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(userRole => userRole.Role)
                .WithMany()
                 .HasForeignKey(userRole => userRole.RoleId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(userRole => userRole.AssignedByUser)
                .WithMany()
                .HasForeignKey(userRole => userRole.AssignedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }

}

