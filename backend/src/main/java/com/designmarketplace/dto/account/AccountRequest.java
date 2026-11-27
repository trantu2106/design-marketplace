package com.designmarketplace.dto.account;

import java.time.LocalDate;

public record AccountRequest(
        String username,
        String password,
        String email,
        String phone,
        String fullName,
        String avatarUrl,
        String address,
        LocalDate dateOfBirth,
        Long roleId,
        String status
) {
}
