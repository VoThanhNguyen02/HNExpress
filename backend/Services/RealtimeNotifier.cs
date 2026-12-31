using HNExpress.Api.Data;
using HNExpress.Api.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Services;

public class RealtimeNotifier(
    IHubContext<RealtimeHub> hub,
    AppDbContext db,
    ILogger<RealtimeNotifier> logger)
{
    public const string EventName = "realtime:event";

    public async Task NotifyOrderChangedAsync(
        ulong orderId,
        string action = "updated",
        IEnumerable<ulong>? extraUserIds = null,
        bool includeShippersTopic = false,
        bool includeCodTopic = false)
    {
        try
        {
            var groups = new HashSet<string> { RealtimeHub.StaffGroup };

            var customerUserId = await db.Orders.AsNoTracking()
                .Where(o => o.Id == orderId)
                .Select(o => (ulong?)o.Customer.UserId)
                .FirstOrDefaultAsync();
            if (customerUserId.HasValue)
                groups.Add(RealtimeHub.UserGroup(customerUserId.Value));

            var shipperUserIds = await db.ShipperAssignments.AsNoTracking()
                .Where(a => a.OrderId == orderId &&
                            (a.AssignmentStatus == "ASSIGNED" || a.AssignmentStatus == "ACCEPTED"))
                .Select(a => a.Shipper.UserId)
                .Distinct()
                .ToListAsync();
            foreach (var uid in shipperUserIds)
                groups.Add(RealtimeHub.UserGroup(uid));

            if (extraUserIds is not null)
            {
                foreach (var uid in extraUserIds)
                    groups.Add(RealtimeHub.UserGroup(uid));
            }

            var at = DateTime.UtcNow;
            var targets = groups.ToList();

            await hub.Clients.Groups(targets).SendAsync(EventName, new
            {
                topic = "orders",
                orderId,
                action,
                at
            });

            if (includeShippersTopic)
            {
                await hub.Clients.Groups(targets).SendAsync(EventName, new
                {
                    topic = "shippers",
                    orderId,
                    action,
                    at
                });
            }

            if (includeCodTopic)
            {
                await hub.Clients.Groups(targets).SendAsync(EventName, new
                {
                    topic = "cod",
                    orderId,
                    action,
                    at
                });
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to broadcast realtime order event for order {OrderId}", orderId);
        }
    }

    public async Task NotifyShippersChangedAsync(ulong? shipperUserId = null, string action = "updated")
    {
        try
        {
            var groups = new HashSet<string> { RealtimeHub.StaffGroup };
            if (shipperUserId.HasValue)
                groups.Add(RealtimeHub.UserGroup(shipperUserId.Value));

            await hub.Clients.Groups(groups.ToList()).SendAsync(EventName, new
            {
                topic = "shippers",
                action,
                at = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to broadcast realtime shipper event");
        }
    }

    public async Task NotifyCodChangedAsync(IEnumerable<ulong>? extraUserIds = null, string action = "reconciled")
    {
        try
        {
            var groups = new HashSet<string> { RealtimeHub.StaffGroup };
            if (extraUserIds is not null)
            {
                foreach (var uid in extraUserIds)
                    groups.Add(RealtimeHub.UserGroup(uid));
            }

            await hub.Clients.Groups(groups.ToList()).SendAsync(EventName, new
            {
                topic = "cod",
                action,
                at = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to broadcast realtime COD event");
        }
    }

    public async Task NotifyRequestsChangedAsync(IEnumerable<ulong>? extraUserIds = null, string action = "updated")
    {
        try
        {
            var groups = new HashSet<string> { RealtimeHub.StaffGroup };
            if (extraUserIds is not null)
            {
                foreach (var uid in extraUserIds)
                    groups.Add(RealtimeHub.UserGroup(uid));
            }

            await hub.Clients.Groups(groups.ToList()).SendAsync(EventName, new
            {
                topic = "requests",
                action,
                at = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to broadcast realtime request event");
        }
    }
}
