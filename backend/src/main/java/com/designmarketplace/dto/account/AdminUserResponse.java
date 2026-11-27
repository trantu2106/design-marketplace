package com.designmarketplace.dto.account;

import java.time.LocalDateTime;

public record AdminUserResponse(
        Long id,
        String username,
        String fullName,
        String email,
        String phone,
        String roleName,
        String status,
        LocalDateTime createdAt
) {
}
