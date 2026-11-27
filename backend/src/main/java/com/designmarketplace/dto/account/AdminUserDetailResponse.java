package com.designmarketplace.dto.account;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record AdminUserDetailResponse(
        Long id,
        String username,
        String fullName,
        String email,
        String phone,
        String address,
        LocalDate dateOfBirth,
        String gender,
        String roleName,
        String status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
