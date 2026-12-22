package com.designmarketplace.repository;

import com.designmarketplace.entity.ProductAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductAssetRepository extends JpaRepository<ProductAsset, Long> {
    List<ProductAsset> findByProductIdInAndAssetTypeInOrderByProductIdAscIdAsc(
            Collection<Long> productIds,
            Collection<String> assetTypes
    );

    Optional<ProductAsset> findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
            Long productId,
            String assetType
    );

    boolean existsByProduct_IdAndAssetType(Long productId, String assetType);
}
