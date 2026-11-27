package com.designmarketplace.dto.order;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderRequest(
        @NotEmpty(message = "Đơn hàng phải có ít nhất một sản phẩm")
        @Size(max = 50, message = "Mỗi đơn hàng tối đa 50 sản phẩm")
        List<@NotNull @Positive Long> productIds
) {
}
