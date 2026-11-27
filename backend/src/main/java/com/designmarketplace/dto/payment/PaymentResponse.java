package com.designmarketplace.dto.payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long orderId,
        BigDecimal amount,
        String method,
        String status,
        String transactionCode,
        LocalDateTime createdAt,
        LocalDateTime paidAt
) {
}
