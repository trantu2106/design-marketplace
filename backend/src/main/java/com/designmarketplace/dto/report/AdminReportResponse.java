package com.designmarketplace.dto.report;

import java.math.BigDecimal;

public record AdminReportResponse(
        BigDecimal paidRevenue,
        long totalOrders,
        long pendingOrders,
        long paidOrders,
        long cancelledOrders,
        long totalUsers,
        long productsSold
) {
}
