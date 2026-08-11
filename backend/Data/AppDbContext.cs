using HNExpress.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Shipment> Shipments => Set<Shipment>();
}

