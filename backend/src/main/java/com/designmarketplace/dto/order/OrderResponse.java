package com.designmarketplace.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderCode,
        Long customerId,
        String customerName,
        String customerEmail,
        BigDecimal totalAmount,
        String status,
        LocalDateTime createdAt,
        LocalDateTime paidAt,
        List<OrderLineResponse> items
) {
}
