package com.designmarketplace.dto.auth;

import com.designmarketplace.dto.account.AccountResponse;

public record AuthResponse(
        String accessToken,
        String tokenType,
        AccountResponse account
) {
}
