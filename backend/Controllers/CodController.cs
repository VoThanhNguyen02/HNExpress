using System.Security.Claims;
using HNExpress.Api.Contracts;
using HNExpress.Api.Data;
using HNExpress.Api.Models;
using HNExpress.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HNExpress.Api.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,DISPATCHER")]
[Route("api/cod")]
public class CodController(AppDbContext db, RealtimeNotifier realtime) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<ActionResult> GetSummary(CancellationToken cancellationToken)
    {
        var totalCollected = await db.CodTransactions
            .Where(t => t.TransactionType == "COLLECTED_FROM_RECEIVER" && t.Status == "CONFIRMED")
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        var shipperHolding = await db.CodTransactions
            .Where(t => t.TransactionType == "COLLECTED_FROM_RECEIVER" && t.Status == "CONFIRMED" && t.ReconciledAtUtc == null)
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        var awaitingCustomerPayout = await db.CodTransactions
            .Where(t => t.TransactionType == "HANDED_TO_COMPANY" && t.Status == "CONFIRMED" && t.ReconciledAtUtc == null)
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        var paidToCustomers = await db.CodTransactions
            .Where(t => t.TransactionType == "RECONCILED_TO_CUSTOMER" && t.Status == "CONFIRMED")
            .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;

        return Ok(new
        {
            totalCollected,
            shipperHolding,
            awaitingCustomerPayout,
            paidToCustomers
        });
    }

    [HttpGet("shipper-pending")]
    public async Task<ActionResult> GetShipperPending(CancellationToken cancellationToken)
    {
        var rows = await db.CodTransactions.AsNoTracking()
            .Where(t => t.TransactionType == "COLLECTED_FROM_RECEIVER" &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null &&
                        t.ShipperId != null)
            .GroupBy(t => new
            {
                ShipperId = t.ShipperId!.Value,
                t.Shipper!.ShipperCode,
                t.Shipper.User.FullName,
                t.Shipper.User.Phone
            })
            .Select(g => new
            {
                g.Key.ShipperId,
                g.Key.ShipperCode,
                g.Key.FullName,
                g.Key.Phone,
                OrderCount = g.Count(),
                TotalAmount = g.Sum(x => x.Amount)
            })
            .OrderByDescending(x => x.TotalAmount)
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    [HttpGet("customer-pending")]
    public async Task<ActionResult> GetCustomerPending(CancellationToken cancellationToken)
    {
        var rows = await db.CodTransactions.AsNoTracking()
            .Where(t => t.TransactionType == "HANDED_TO_COMPANY" &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null)
            .GroupBy(t => new
            {
                t.Order.CustomerId,
                t.Order.Customer.CustomerCode,
                t.Order.Customer.User.FullName,
                t.Order.Customer.User.Email
            })
            .Select(g => new
            {
                g.Key.CustomerId,
                g.Key.CustomerCode,
                g.Key.FullName,
                g.Key.Email,
                OrderCount = g.Count(),
                TotalAmount = g.Sum(x => x.Amount)
            })
            .OrderByDescending(x => x.TotalAmount)
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    [HttpGet("reconciliations")]
    public async Task<ActionResult> GetReconciliations(CancellationToken cancellationToken)
    {
        var batches = await db.CodReconciliations.AsNoTracking()
            .OrderByDescending(r => r.CreatedAtUtc)
            .Take(50)
            .Select(r => new
            {
                r.Id,
                r.ReconciliationCode,
                r.ReconciliationType,
                r.Status,
                r.TotalAmount,
                r.TotalOrders,
                r.CreatedAtUtc,
                r.ConfirmedAtUtc,
                CreatedByName = r.CreatedByUser != null ? r.CreatedByUser.FullName : "-"
            })
            .ToListAsync(cancellationToken);

        return Ok(batches);
    }

    [HttpPost("reconciliations/shipper-to-company")]
    public async Task<ActionResult> ReconcileFromShipper(
        ShipperCodReconcileRequest request,
        CancellationToken cancellationToken)
    {
        var userId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : (ulong?)null;
        var now = DateTime.UtcNow;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var pending = await db.CodTransactions
            .Where(t => t.ShipperId == request.ShipperId &&
                        t.TransactionType == "COLLECTED_FROM_RECEIVER" &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null)
            .ToListAsync(cancellationToken);

        if (pending.Count == 0)
            return BadRequest(new { message = "Shipper này hiện không có khoản COD nào chờ nộp." });

        var totalAmount = pending.Sum(t => t.Amount);
        var distinctOrders = pending.Select(t => t.OrderId).Distinct().ToList();
        var code = $"RSC-{now:yyMMddHHmmss}-{request.ShipperId}";

        var batch = new CodReconciliation
        {
            ReconciliationCode = code,
            CreatedByUserId = userId,
            ReconciliationType = "SHIPPER_TO_COMPANY",
            Status = "CONFIRMED",
            TotalAmount = totalAmount,
            TotalOrders = (uint)distinctOrders.Count,
            CreatedAtUtc = now,
            ConfirmedAtUtc = now
        };

        foreach (var tx in pending)
        {
            tx.ReconciledAtUtc = now;

            batch.Items.Add(new CodReconciliationItem
            {
                OrderId = tx.OrderId,
                CodAmount = tx.Amount,
                ItemStatus = "CONFIRMED",
                CreatedAtUtc = now
            });

            db.CodTransactions.Add(new CodTransaction
            {
                OrderId = tx.OrderId,
                ShipperId = tx.ShipperId,
                TransactionType = "HANDED_TO_COMPANY",
                Amount = tx.Amount,
                Status = "CONFIRMED",
                ReferenceCode = $"HTC-{tx.OrderId}-{now:yyMMddHHmmssfff}",
                CollectedAtUtc = now,
                CreatedAtUtc = now
            });
        }

        db.CodReconciliations.Add(batch);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyCodChangedAsync(action: "shipper_to_company");

        return Ok(new
        {
            message = $"Đã xác nhận thu {totalAmount:N0} ₫ ({distinctOrders.Count} đơn) — mã {code}.",
            batch.Id,
            batch.ReconciliationCode,
            batch.TotalAmount,
            batch.TotalOrders
        });
    }

    [HttpPost("reconciliations/company-to-customer")]
    public async Task<ActionResult> ReconcileToCustomer(
        CustomerCodReconcileRequest request,
        CancellationToken cancellationToken)
    {
        var userId = ulong.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : (ulong?)null;
        var now = DateTime.UtcNow;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var pending = await db.CodTransactions
            .Include(t => t.Order)
            .Where(t => t.Order.CustomerId == request.CustomerId &&
                        t.TransactionType == "HANDED_TO_COMPANY" &&
                        t.Status == "CONFIRMED" &&
                        t.ReconciledAtUtc == null)
            .ToListAsync(cancellationToken);

        if (pending.Count == 0)
            return BadRequest(new { message = "Khách hàng này chưa có khoản COD nào chờ thanh toán." });

        var totalAmount = pending.Sum(t => t.Amount);
        var distinctOrders = pending.Select(t => t.OrderId).Distinct().ToList();
        var code = $"RCC-{now:yyMMddHHmmss}-{request.CustomerId}";

        var batch = new CodReconciliation
        {
            ReconciliationCode = code,
            CreatedByUserId = userId,
            ReconciliationType = "COMPANY_TO_CUSTOMER",
            Status = "CONFIRMED",
            TotalAmount = totalAmount,
            TotalOrders = (uint)distinctOrders.Count,
            CreatedAtUtc = now,
            ConfirmedAtUtc = now
        };

        foreach (var tx in pending)
        {
            tx.ReconciledAtUtc = now;

            batch.Items.Add(new CodReconciliationItem
            {
                OrderId = tx.OrderId,
                CodAmount = tx.Amount,
                ItemStatus = "CONFIRMED",
                CreatedAtUtc = now
            });

            db.CodTransactions.Add(new CodTransaction
            {
                OrderId = tx.OrderId,
                ShipperId = tx.ShipperId,
                TransactionType = "RECONCILED_TO_CUSTOMER",
                Amount = tx.Amount,
                Status = "CONFIRMED",
                ReferenceCode = $"RTC-{tx.OrderId}-{now:yyMMddHHmmssfff}",
                CollectedAtUtc = tx.CollectedAtUtc,
                ReconciledAtUtc = now,
                CreatedAtUtc = now
            });
        }

        db.CodReconciliations.Add(batch);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await realtime.NotifyCodChangedAsync(action: "company_to_customer");

        return Ok(new
        {
            message = $"Đã đối soát trả shop {totalAmount:N0} ₫ ({distinctOrders.Count} đơn) — mã {code}.",
            batch.Id,
            batch.ReconciliationCode,
            batch.TotalAmount,
            batch.TotalOrders
        });
    }
}
