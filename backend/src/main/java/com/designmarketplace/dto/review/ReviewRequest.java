package com.designmarketplace.dto.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewRequest(
        @NotNull(message = "Vui lòng chọn số sao đánh giá")
        @Min(value = 1, message = "Số sao đánh giá phải từ 1 đến 5")
        @Max(value = 5, message = "Số sao đánh giá phải từ 1 đến 5")
        Integer rating,

        @Size(max = 255, message = "Nhận xét không được vượt quá 255 ký tự")
        String comment
) {
}
