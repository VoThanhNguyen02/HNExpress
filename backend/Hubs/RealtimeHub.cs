using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace HNExpress.Api.Hubs;

[Authorize]
public class RealtimeHub : Hub
{
    public const string StaffGroup = "staff";

    public static string UserGroup(ulong userId) => $"user:{userId}";

    public override async Task OnConnectedAsync()
    {
        var user = Context.User;
        if (user is not null)
        {
            if (ulong.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(userId));
            }

            if (user.IsInRole("ADMIN") ||
                user.IsInRole("DISPATCHER") ||
                user.IsInRole("WAREHOUSE_STAFF"))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, StaffGroup);
            }
        }

        await base.OnConnectedAsync();
    }
}
