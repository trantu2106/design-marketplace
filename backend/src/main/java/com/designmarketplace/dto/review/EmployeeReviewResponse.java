package com.designmarketplace.dto.review;

import java.time.LocalDateTime;

public record EmployeeReviewResponse(
        Long id,
        Long productId,
        String productName,
        String customerName,
        Integer rating,
        String comment,
        LocalDateTime createdAt,
        Long orderId,
        String orderCode,
        LocalDateTime orderCreatedAt
) {
}
