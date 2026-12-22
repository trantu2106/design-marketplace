package com.designmarketplace.repository;

import com.designmarketplace.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import org.springframework.data.repository.query.Param;
@Repository 
public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findById(Long id);

    List<Product> findByName(String name);

    List<Product> findByNameContainingIgnoreCase(String keyword);

    List<Product> findByModerationStatus(ModerationStatus moderationStatus);
    Page<Product> findByModerationStatus(ModerationStatus moderationStatus, Pageable pageable);

    List<Product> findBySellingStatus(ProductStatus sellingStatus);

    Page<Product> findByEmployee_Id(Long employeeId, Pageable pageable);

    @Query("""
        SELECT p FROM Product p
        WHERE (:keyword IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
        AND (:categoryId IS NULL OR p.category.id = :categoryId)
        AND (:minPrice IS NULL OR p.price >= :minPrice)
        AND (:maxPrice IS NULL OR p.price <= :maxPrice)
        AND (:moderationStatus IS NULL OR p.moderationStatus = :moderationStatus)
        AND (:sellingStatus IS NULL OR p.sellingStatus = :sellingStatus)
    """)
    Page<Product> searchProducts(@Param("keyword") String keyword, @Param("categoryId") Long categoryId, @Param("minPrice") BigDecimal minPrice, @Param("maxPrice") BigDecimal maxPrice, @Param("moderationStatus") ModerationStatus moderationStatus, @Param("sellingStatus") ProductStatus sellingStatus,  Pageable pageable);





    @Query("""
            SELECT p FROM Product p WHERE p.employee.id = :employeeId
            AND (:keyword IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
            AND (:status IS NULL OR p.moderationStatus = :status)
            """)
    Page<Product> searchEmployeeProducts(@Param("employeeId") Long employeeId,
                                         @Param("keyword") String keyword,
                                         @Param("status") ModerationStatus status, Pageable pageable);
}
