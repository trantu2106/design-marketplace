package com.designmarketplace.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EmployeeOrderResponse(
        Long orderItemId,
        Long orderId,
        String orderCode,
        String customerName,
        Long productId,
        String productName,
        BigDecimal unitPrice,
        String status,
        LocalDateTime createdAt,
        LocalDateTime paidAt
) {
}
