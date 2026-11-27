package com.designmarketplace.dto.productasset;

import java.time.LocalDateTime;

public record ProductAssetResponse(
        Long id,
        Long productId,
        String assetType,
        String fileName,
        String filePath,
        Long fileSize,
        String mimeType,
        LocalDateTime createdAt
) {
}
