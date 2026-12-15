package com.designmarketplace.repository;

import com.designmarketplace.dto.review.EmployeeReviewResponse;
import com.designmarketplace.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    Page<Review> findAllByProduct_IdOrderByCreatedAtDesc(Long productId, Pageable pageable);
    Optional<Review> findByCustomer_IdAndProduct_Id(Long customerId, Long productId);

    @Query(
            value = """
                    SELECT new com.designmarketplace.dto.review.EmployeeReviewResponse(
                        review.id,
                        product.id,
                        product.name,
                        CASE WHEN customer.fullName IS NULL OR customer.fullName = ''
                            THEN customer.username ELSE customer.fullName END,
                        review.rating,
                        review.comment,
                        review.createdAt,
                        purchaseOrder.id,
                        purchaseOrder.orderCode,
                        purchaseOrder.createdAt
                    )
                    FROM Review review
                    JOIN review.customer customer
                    JOIN review.product product
                    JOIN OrderItem item
                        ON item.product = product AND item.order.customer = customer
                    JOIN item.order purchaseOrder
                    WHERE product.employee.id = :employeeId
                        AND UPPER(purchaseOrder.status) = 'PAID'
                        AND purchaseOrder.createdAt = (
                            SELECT MAX(recentItem.order.createdAt)
                            FROM OrderItem recentItem
                            WHERE recentItem.product = product
                                AND recentItem.order.customer = customer
                                AND UPPER(recentItem.order.status) = 'PAID'
                        )
                        AND purchaseOrder.id = (
                            SELECT MAX(recentItem.order.id)
                            FROM OrderItem recentItem
                            WHERE recentItem.product = product
                                AND recentItem.order.customer = customer
                                AND UPPER(recentItem.order.status) = 'PAID'
                                AND recentItem.order.createdAt = purchaseOrder.createdAt
                        )
                    ORDER BY review.createdAt DESC, review.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(review) FROM Review review
                    JOIN review.product product
                    WHERE product.employee.id = :employeeId
                        AND EXISTS (
                            SELECT item.id FROM OrderItem item
                            WHERE item.product = product
                                AND item.order.customer = review.customer
                                AND UPPER(item.order.status) = 'PAID'
                        )
                    """
    )
    Page<EmployeeReviewResponse> findEmployeeReviews(
            @Param("employeeId") Long employeeId,
            Pageable pageable
    );
}
