package com.designmarketplace.dto.productasset;

public record ProductAssetRequest(
        Long productId,
        String assetType,
        String fileName,
        String filePath,
        Long fileSize,
        String mimeType
) {
}
