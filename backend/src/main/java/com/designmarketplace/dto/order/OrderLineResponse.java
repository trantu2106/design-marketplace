package com.designmarketplace.dto.order;

import java.math.BigDecimal;

public record OrderLineResponse(
        Long id,
        Long productId,
        String productName,
        BigDecimal unitPrice,
        boolean sourceAvailable
) {
}
