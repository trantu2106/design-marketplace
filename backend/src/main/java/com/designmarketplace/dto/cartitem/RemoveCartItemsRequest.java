package com.designmarketplace.dto.cartitem;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record RemoveCartItemsRequest(
        @NotEmpty List<@NotNull @Positive Long> productIds
) {
}
