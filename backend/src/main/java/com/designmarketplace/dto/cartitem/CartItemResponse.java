package com.designmarketplace.dto.cartitem;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CartItemResponse(
        Long id,
        Long cartId,
        Long productId,
        String name,
        BigDecimal price,
        String categoryName,
        String imageUrl,
        LocalDateTime addedAt
) {
}
