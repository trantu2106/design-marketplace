package com.designmarketplace.dto.review;

public record ReviewRequest(
        Long customerId,
        Long productId,
        Integer rating,
        String comment
) {
}
