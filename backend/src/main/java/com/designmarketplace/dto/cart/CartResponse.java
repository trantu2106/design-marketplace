package com.designmarketplace.dto.cart;

import com.designmarketplace.dto.cartitem.CartItemResponse;

import java.time.LocalDateTime;
import java.util.List;

public record CartResponse(
        Long id,
        Long customerId,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<CartItemResponse> items
) {
}
