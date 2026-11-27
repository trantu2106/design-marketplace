package com.designmarketplace.dto.product;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProductRejectionRequest(
        @NotBlank(message = "Rejection reason is required")
        @Size(max = 255, message = "Rejection reason must not exceed 255 characters")
        String reason
) {
}
