using HNExpress.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Shipment> Shipments => Set<Shipment>();

    public DbSet<User> Users => Set<User>();

    public DbSet<Role> Roles => Set<Role>();

    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<PasswordResetCode> PasswordResetCodes =>
    Set<PasswordResetCode>();
    public DbSet<CustomerProfile> CustomerProfiles => Set<CustomerProfile>();
    public DbSet<Order> Orders => Set<Order>();

    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    public DbSet<OrderStatusHistory> OrderStatusHistories => Set<OrderStatusHistory>();

    public DbSet<ShipperProfile> ShipperProfiles => Set<ShipperProfile>();

    public DbSet<ShipperAssignment> ShipperAssignments => Set<ShipperAssignment>();

    public DbSet<DeliveryAttempt> DeliveryAttempts => Set<DeliveryAttempt>();

    public DbSet<CodTransaction> CodTransactions => Set<CodTransaction>();

    public DbSet<ShipperActivationToken> ShipperActivationTokens => Set<ShipperActivationToken>();

    public DbSet<Warehouse> Warehouses => Set<Warehouse>();

    public DbSet<OrderRoute> OrderRoutes => Set<OrderRoute>();

    public DbSet<CodReconciliation> CodReconciliations => Set<CodReconciliation>();

    public DbSet<CodReconciliationItem> CodReconciliationItems => Set<CodReconciliationItem>();

    public DbSet<EmailVerificationCode> EmailVerificationCodes => Set<EmailVerificationCode>();

    public DbSet<Product> Products => Set<Product>();

    public DbSet<OrderRequest> OrderRequests => Set<OrderRequest>();

    public DbSet<ShippingRateSetting> ShippingRateSettings => Set<ShippingRateSetting>();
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

            entity.Property(user => user.AvatarUrl)
             .HasColumnName("avatar_url")
             .HasColumnType("mediumtext");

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

        modelBuilder.Entity<PasswordResetCode>(entity =>
{
    entity.ToTable("password_reset_codes");

    entity.HasKey(resetCode => resetCode.Id);

    entity.Property(resetCode => resetCode.Id)
        .HasColumnName("id");

    entity.Property(resetCode => resetCode.UserId)
        .HasColumnName("user_id");

    entity.Property(resetCode => resetCode.CodeHash)
        .HasColumnName("code_hash")
        .HasMaxLength(500)
        .IsRequired();

    entity.Property(resetCode => resetCode.ExpiresAtUtc)
        .HasColumnName("expires_at_utc");

    entity.Property(resetCode => resetCode.VerifiedAtUtc)
        .HasColumnName("verified_at_utc");

    entity.Property(resetCode => resetCode.UsedAtUtc)
        .HasColumnName("used_at_utc");

    entity.Property(resetCode => resetCode.FailedAttempts)
        .HasColumnName("failed_attempts")
        .HasColumnType("tinyint unsigned");

    entity.Property(resetCode => resetCode.CreatedAtUtc)
        .HasColumnName("created_at_utc");

    entity.HasIndex(resetCode => new
    {
        resetCode.UserId,
        resetCode.CreatedAtUtc
    })
        .HasDatabaseName(
            "ix_password_reset_codes_user_created"
        );

    entity.HasIndex(resetCode => resetCode.ExpiresAtUtc)
        .HasDatabaseName(
            "ix_password_reset_codes_expiry"
        );

    entity.HasOne(resetCode => resetCode.User)
        .WithMany()
        .HasForeignKey(resetCode => resetCode.UserId)
        .OnDelete(DeleteBehavior.Cascade);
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
        modelBuilder.Entity<CustomerProfile>(entity =>
{
    entity.ToTable("customer_profiles");
    entity.HasKey(x => x.Id);

    entity.Property(x => x.Id).HasColumnName("id");
    entity.Property(x => x.UserId).HasColumnName("user_id");
    entity.Property(x => x.CustomerCode).HasColumnName("customer_code").HasMaxLength(30);
    entity.Property(x => x.CompanyName).HasColumnName("company_name").HasMaxLength(180);
    entity.Property(x => x.TaxCode).HasColumnName("tax_code").HasMaxLength(30);
    entity.Property(x => x.DefaultAddress).HasColumnName("default_address").HasMaxLength(500);
    entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

    entity.HasIndex(x => x.UserId).IsUnique();
    entity.HasIndex(x => x.CustomerCode).IsUnique();

    entity.HasOne(x => x.User)
        .WithMany()
        .HasForeignKey(x => x.UserId)
        .OnDelete(DeleteBehavior.Restrict);
});

        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("orders");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.TrackingNumber).HasColumnName("tracking_number").HasMaxLength(40);
            entity.Property(x => x.ShopOrderCode).HasColumnName("shop_order_code").HasMaxLength(60);
            entity.Property(x => x.CustomerId).HasColumnName("customer_id");
            entity.Property(x => x.OriginWarehouseId).HasColumnName("origin_warehouse_id");
            entity.Property(x => x.DestinationWarehouseId).HasColumnName("destination_warehouse_id");
            entity.Property(x => x.SenderName).HasColumnName("sender_name").HasMaxLength(120);
            entity.Property(x => x.SenderPhone).HasColumnName("sender_phone").HasMaxLength(20);
            entity.Property(x => x.SenderAddress).HasColumnName("sender_address").HasMaxLength(500);
            entity.Property(x => x.ReceiverName).HasColumnName("receiver_name").HasMaxLength(120);
            entity.Property(x => x.ReceiverPhone).HasColumnName("receiver_phone").HasMaxLength(20);
            entity.Property(x => x.ReceiverAddress).HasColumnName("receiver_address").HasMaxLength(500);
            entity.Property(x => x.ReceiverProvinceCode).HasColumnName("receiver_province_code").HasMaxLength(20);
            entity.Property(x => x.ReceiverWardCode).HasColumnName("receiver_ward_code").HasMaxLength(20);
            entity.Property(x => x.ServiceType).HasColumnName("service_type").HasMaxLength(40);
            entity.Property(x => x.CurrentStatus).HasColumnName("current_status").HasMaxLength(40);
            entity.Property(x => x.TotalWeight).HasColumnName("total_weight").HasColumnType("decimal(12,3)");
            entity.Property(x => x.ShippingFee).HasColumnName("shipping_fee").HasColumnType("decimal(18,2)");
            entity.Property(x => x.CodAmount).HasColumnName("cod_amount").HasColumnType("decimal(18,2)");
            entity.Property(x => x.Note).HasColumnName("note").HasMaxLength(1000);
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");
            entity.Property(x => x.UpdatedAtUtc).HasColumnName("updated_at_utc");

            entity.HasIndex(x => x.TrackingNumber).IsUnique();

            entity.HasOne(x => x.Customer)
                .WithMany()
                .HasForeignKey(x => x.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.ToTable("order_items");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.ItemName).HasColumnName("item_name").HasMaxLength(180);
            entity.Property(x => x.Quantity).HasColumnName("quantity");
            entity.Property(x => x.Weight).HasColumnName("weight").HasColumnType("decimal(12,3)");
            entity.Property(x => x.DeclaredValue).HasColumnName("declared_value").HasColumnType("decimal(18,2)");
            entity.Property(x => x.Description).HasColumnName("description").HasMaxLength(500);

            entity.HasOne(x => x.Order)
                .WithMany(order => order.Items)
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderStatusHistory>(entity =>
        {
            entity.ToTable("order_status_history");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.ChangedByUserId).HasColumnName("changed_by_user_id");
            entity.Property(x => x.PreviousStatus).HasColumnName("previous_status").HasMaxLength(40);
            entity.Property(x => x.NewStatus).HasColumnName("new_status").HasMaxLength(40);
            entity.Property(x => x.Location).HasColumnName("location").HasMaxLength(300);
            entity.Property(x => x.Note).HasColumnName("note").HasMaxLength(1000);
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasOne(x => x.Order)
                .WithMany(order => order.StatusHistory)
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.ChangedByUser)

                .WithMany()
                .HasForeignKey(x => x.ChangedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });
        modelBuilder.Entity<ShipperProfile>(entity =>
{
    entity.ToTable("shipper_profiles");
    entity.HasKey(x => x.Id);

    entity.Property(x => x.Id).HasColumnName("id");
    entity.Property(x => x.UserId).HasColumnName("user_id");
    entity.Property(x => x.ShipperCode).HasColumnName("shipper_code").HasMaxLength(30);
    entity.Property(x => x.VehicleType).HasColumnName("vehicle_type").HasMaxLength(40);
    entity.Property(x => x.LicensePlate).HasColumnName("license_plate").HasMaxLength(20);
    entity.Property(x => x.IdentityNumber).HasColumnName("identity_number").HasMaxLength(30);
    entity.Property(x => x.WorkingStatus).HasColumnName("working_status").HasMaxLength(30);
    entity.Property(x => x.CurrentLatitude).HasColumnName("current_latitude").HasColumnType("decimal(10,7)");
    entity.Property(x => x.CurrentLongitude).HasColumnName("current_longitude").HasColumnType("decimal(10,7)");
    entity.Property(x => x.LocationUpdatedAtUtc).HasColumnName("location_updated_at_utc");
    entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

    entity.HasIndex(x => x.UserId).IsUnique();
    entity.HasIndex(x => x.ShipperCode).IsUnique();
    entity.HasIndex(x => x.IdentityNumber).IsUnique();

    entity.HasOne(x => x.User)
        .WithMany()
        .HasForeignKey(x => x.UserId)
        .OnDelete(DeleteBehavior.Restrict);
});

        modelBuilder.Entity<ShipperAssignment>(entity =>
        {
            entity.ToTable("shipper_assignments");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.ShipperId).HasColumnName("shipper_id");
            entity.Property(x => x.AssignedByUserId).HasColumnName("assigned_by_user_id");
            entity.Property(x => x.AssignmentStatus).HasColumnName("assignment_status").HasMaxLength(30);
            entity.Property(x => x.AssignedAtUtc).HasColumnName("assigned_at_utc");
            entity.Property(x => x.AcceptedAtUtc).HasColumnName("accepted_at_utc");
            entity.Property(x => x.CompletedAtUtc).HasColumnName("completed_at_utc");

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Shipper)
                .WithMany()
                .HasForeignKey(x => x.ShipperId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.AssignedByUser)
                .WithMany()
                .HasForeignKey(x => x.AssignedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<DeliveryAttempt>(entity =>
        {
            entity.ToTable("delivery_attempts");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.ShipperId).HasColumnName("shipper_id");
            entity.Property(x => x.AttemptNumber).HasColumnName("attempt_number").HasColumnType("tinyint unsigned");
            entity.Property(x => x.Result).HasColumnName("result").HasMaxLength(30);
            entity.Property(x => x.FailureReason).HasColumnName("failure_reason").HasMaxLength(500);
            entity.Property(x => x.ProofImageUrl).HasColumnName("proof_image_url").HasColumnType("mediumtext");
            entity.Property(x => x.SignatureUrl).HasColumnName("signature_url").HasColumnType("mediumtext");
            entity.Property(x => x.Latitude).HasColumnName("latitude").HasColumnType("decimal(10,7)");
            entity.Property(x => x.Longitude).HasColumnName("longitude").HasColumnType("decimal(10,7)");
            entity.Property(x => x.AttemptedAtUtc).HasColumnName("attempted_at_utc");

            entity.HasIndex(x => new { x.OrderId, x.AttemptNumber }).IsUnique();

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Shipper)
                .WithMany()
                .HasForeignKey(x => x.ShipperId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CodTransaction>(entity =>
        {
            entity.ToTable("cod_transactions");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.ShipperId).HasColumnName("shipper_id");
            entity.Property(x => x.TransactionType).HasColumnName("transaction_type").HasMaxLength(40);
            entity.Property(x => x.Amount).HasColumnName("amount").HasColumnType("decimal(18,2)");
            entity.Property(x => x.Status).HasColumnName("status").HasMaxLength(30);
            entity.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(60);
            entity.Property(x => x.CollectedAtUtc).HasColumnName("collected_at_utc");
            entity.Property(x => x.ReconciledAtUtc).HasColumnName("reconciled_at_utc");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasIndex(x => x.ReferenceCode).IsUnique();

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Shipper)
                .WithMany()
                .HasForeignKey(x => x.ShipperId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<ShipperActivationToken>(entity =>
        {
            entity.ToTable("shipper_activation_tokens");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.ShipperId).HasColumnName("shipper_id");
            entity.Property(x => x.TokenHash).HasColumnName("token_hash").HasMaxLength(128);
            entity.Property(x => x.ExpiresAtUtc).HasColumnName("expires_at_utc");
            entity.Property(x => x.UsedAtUtc).HasColumnName("used_at_utc");
            entity.Property(x => x.RevokedAtUtc).HasColumnName("revoked_at_utc");
            entity.Property(x => x.CreatedByUserId).HasColumnName("created_by_user_id");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasIndex(x => x.TokenHash).IsUnique();

            entity.HasOne(x => x.Shipper)
                .WithMany()
                .HasForeignKey(x => x.ShipperId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.CreatedByUser)
                .WithMany()
                .HasForeignKey(x => x.CreatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Warehouse>(entity =>
        {
            entity.ToTable("warehouses");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.Code).HasColumnName("code").HasMaxLength(30);
            entity.Property(x => x.Name).HasColumnName("name").HasMaxLength(180);
            entity.Property(x => x.WarehouseType).HasColumnName("warehouse_type").HasMaxLength(40);
            entity.Property(x => x.Province).HasColumnName("province").HasMaxLength(100);
            entity.Property(x => x.District).HasColumnName("district").HasMaxLength(100);
            entity.Property(x => x.Ward).HasColumnName("ward").HasMaxLength(100);
            entity.Property(x => x.AddressLine).HasColumnName("address_line").HasMaxLength(300);
            entity.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(20);
            entity.Property(x => x.IsActive).HasColumnName("is_active");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasIndex(x => x.Code).IsUnique();
        });

        modelBuilder.Entity<OrderRoute>(entity =>
        {
            entity.ToTable("order_routes");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.WarehouseId).HasColumnName("warehouse_id");
            entity.Property(x => x.SequenceNumber).HasColumnName("sequence_number");
            entity.Property(x => x.RouteStatus).HasColumnName("route_status").HasMaxLength(30);
            entity.Property(x => x.ExpectedArrivalAtUtc).HasColumnName("expected_arrival_at_utc");
            entity.Property(x => x.ArrivedAtUtc).HasColumnName("arrived_at_utc");
            entity.Property(x => x.DepartedAtUtc).HasColumnName("departed_at_utc");

            entity.HasIndex(x => new { x.OrderId, x.SequenceNumber }).IsUnique();

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Warehouse)
                .WithMany()
                .HasForeignKey(x => x.WarehouseId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CodReconciliation>(entity =>
        {
            entity.ToTable("cod_reconciliations");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.ReconciliationCode).HasColumnName("reconciliation_code").HasMaxLength(50);
            entity.Property(x => x.CreatedByUserId).HasColumnName("created_by_user_id");
            entity.Property(x => x.ReconciliationType).HasColumnName("reconciliation_type").HasMaxLength(40);
            entity.Property(x => x.Status).HasColumnName("status").HasMaxLength(30);
            entity.Property(x => x.TotalAmount).HasColumnName("total_amount").HasColumnType("decimal(18,2)");
            entity.Property(x => x.TotalOrders).HasColumnName("total_orders");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");
            entity.Property(x => x.ConfirmedAtUtc).HasColumnName("confirmed_at_utc");

            entity.HasIndex(x => x.ReconciliationCode).IsUnique();

            entity.HasOne(x => x.CreatedByUser)
                .WithMany()
                .HasForeignKey(x => x.CreatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<CodReconciliationItem>(entity =>
        {
            entity.ToTable("cod_reconciliation_items");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.ReconciliationId).HasColumnName("reconciliation_id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.CodAmount).HasColumnName("cod_amount").HasColumnType("decimal(18,2)");
            entity.Property(x => x.ItemStatus).HasColumnName("item_status").HasMaxLength(30);
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasIndex(x => new { x.ReconciliationId, x.OrderId }).IsUnique();

            entity.HasOne(x => x.Reconciliation)
                .WithMany(r => r.Items)
                .HasForeignKey(x => x.ReconciliationId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EmailVerificationCode>(entity =>
        {
            entity.ToTable("email_verification_codes");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.UserId).HasColumnName("user_id");
            entity.Property(x => x.CodeHash).HasColumnName("code_hash").HasMaxLength(500).IsRequired();
            entity.Property(x => x.ExpiresAtUtc).HasColumnName("expires_at_utc");
            entity.Property(x => x.UsedAtUtc).HasColumnName("used_at_utc");
            entity.Property(x => x.FailedAttempts).HasColumnName("failed_attempts").HasColumnType("tinyint unsigned");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");

            entity.HasIndex(x => new { x.UserId, x.CreatedAtUtc })
                .HasDatabaseName("ix_email_verification_codes_user_created");

            entity.HasIndex(x => x.ExpiresAtUtc)
                .HasDatabaseName("ix_email_verification_codes_expiry");

            entity.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("products");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.UserId).HasColumnName("user_id");
            entity.Property(x => x.SkuCode).HasColumnName("sku_code").HasMaxLength(40);
            entity.Property(x => x.Name).HasColumnName("name").HasMaxLength(180);
            entity.Property(x => x.WeightKg).HasColumnName("weight_kg").HasColumnType("decimal(12,3)");
            entity.Property(x => x.LengthCm).HasColumnName("length_cm").HasColumnType("decimal(10,2)");
            entity.Property(x => x.WidthCm).HasColumnName("width_cm").HasColumnType("decimal(10,2)");
            entity.Property(x => x.HeightCm).HasColumnName("height_cm").HasColumnType("decimal(10,2)");
            entity.Property(x => x.DeclaredValue).HasColumnName("declared_value").HasColumnType("decimal(18,2)");
            entity.Property(x => x.DefaultCod).HasColumnName("default_cod").HasColumnType("decimal(18,2)");
            entity.Property(x => x.Note).HasColumnName("note").HasMaxLength(500);
            entity.Property(x => x.IsActive).HasColumnName("is_active");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");
            entity.Property(x => x.UpdatedAtUtc).HasColumnName("updated_at_utc");

            entity.HasIndex(x => new { x.UserId, x.SkuCode }).IsUnique();

            entity.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderRequest>(entity =>
        {
            entity.ToTable("order_requests");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.OrderId).HasColumnName("order_id");
            entity.Property(x => x.TrackingNumber).HasColumnName("tracking_number").HasMaxLength(40);
            entity.Property(x => x.CreatedByUserId).HasColumnName("created_by_user_id");
            entity.Property(x => x.RequestType).HasColumnName("request_type").HasMaxLength(40);
            entity.Property(x => x.Title).HasColumnName("title").HasMaxLength(160);
            entity.Property(x => x.Description).HasColumnName("description").HasMaxLength(1000);
            entity.Property(x => x.Status).HasColumnName("status").HasMaxLength(30);
            entity.Property(x => x.StaffReply).HasColumnName("staff_reply").HasMaxLength(1000);
            entity.Property(x => x.HandledByUserId).HasColumnName("handled_by_user_id");
            entity.Property(x => x.CreatedAtUtc).HasColumnName("created_at_utc");
            entity.Property(x => x.UpdatedAtUtc).HasColumnName("updated_at_utc");

            entity.HasOne(x => x.Order)
                .WithMany()
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.CreatedByUser)
                .WithMany()
                .HasForeignKey(x => x.CreatedByUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.HandledByUser)
                .WithMany()
                .HasForeignKey(x => x.HandledByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<ShippingRateSetting>(entity =>
        {
            entity.ToTable("shipping_settings");
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Id).HasColumnName("id");
            entity.Property(x => x.ServiceType).HasColumnName("service_type").HasMaxLength(40);
            entity.Property(x => x.DisplayName).HasColumnName("display_name").HasMaxLength(100);
            entity.Property(x => x.BaseFee).HasColumnName("base_fee").HasColumnType("decimal(18,2)");
            entity.Property(x => x.StepFee).HasColumnName("step_fee").HasColumnType("decimal(18,2)");
            entity.Property(x => x.InsuranceThreshold).HasColumnName("insurance_threshold").HasColumnType("decimal(18,2)");
            entity.Property(x => x.InsuranceRate).HasColumnName("insurance_rate").HasColumnType("decimal(6,4)");
            entity.Property(x => x.UpdatedAtUtc).HasColumnName("updated_at_utc");

            entity.HasIndex(x => x.ServiceType).IsUnique();
        });
    }

}

