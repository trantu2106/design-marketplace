package com.designmarketplace.dto.account;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record AccountResponse(
        Long id,
        String username,
        String email,
        String phone,
        String fullName,
        String avatarUrl,
        String address,
        LocalDate dateOfBirth,
        String gender,
        boolean usernameChangeAvailable,
        Long roleId,
        String roleName,
        String status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
