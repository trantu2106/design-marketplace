package com.designmarketplace.dto.orderitem;

import java.math.BigDecimal;

public record OrderItemRequest(
        Long orderId,
        Long productId,
        String productName,
        BigDecimal unitPrice
) {
}
