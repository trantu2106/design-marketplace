package com.designmarketplace.dto.payment;

import java.math.BigDecimal;

public record PaymentRequest(
        Long orderId,
        BigDecimal amount,
        String method,
        String status,
        String transactionCode
) {
}
