package com.designmarketplace.dto.orderitem;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long orderId,
        Long productId,
        String productName,
        BigDecimal unitPrice
) {
}
