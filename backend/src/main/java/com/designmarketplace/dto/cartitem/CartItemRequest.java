package com.designmarketplace.dto.cartitem;

public record CartItemRequest(
        Long cartId,
        Long productId
) {
}
