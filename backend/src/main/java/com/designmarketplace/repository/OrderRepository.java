package com.designmarketplace.repository;

import com.designmarketplace.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;
import jakarta.persistence.LockModeType;

public interface OrderRepository extends JpaRepository<Order, Long> {
    @Query(
            value = """
                    SELECT purchaseOrder FROM Order purchaseOrder
                    JOIN FETCH purchaseOrder.customer customer
                    WHERE customer.id = :customerId AND (:status IS NULL OR purchaseOrder.status = :status)
                    """,
            countQuery = "SELECT COUNT(purchaseOrder) FROM Order purchaseOrder WHERE purchaseOrder.customer.id = :customerId AND (:status IS NULL OR purchaseOrder.status = :status)"
    )
    Page<Order> findCustomerOrders(@Param("customerId") Long customerId, @Param("status") String status, Pageable pageable);

    @Query("""
            SELECT purchaseOrder FROM Order purchaseOrder
            JOIN FETCH purchaseOrder.customer customer
            WHERE purchaseOrder.id = :orderId AND customer.id = :customerId
            """)
    Optional<Order> findCustomerOrder(
            @Param("orderId") Long orderId,
            @Param("customerId") Long customerId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT purchaseOrder FROM Order purchaseOrder
            JOIN FETCH purchaseOrder.customer customer
            WHERE purchaseOrder.id = :orderId AND customer.id = :customerId
            """)
    Optional<Order> findCustomerOrderForUpdate(
            @Param("orderId") Long orderId,
            @Param("customerId") Long customerId
    );

    @Query(
            value = """
                    SELECT purchaseOrder FROM Order purchaseOrder
                    JOIN FETCH purchaseOrder.customer customer
                    WHERE (:status IS NULL OR UPPER(purchaseOrder.status) = :status)
                        AND (:startDate IS NULL OR purchaseOrder.createdAt >= :startDate)
                        AND (:endDate IS NULL OR purchaseOrder.createdAt < :endDate)
                        AND (:keyword IS NULL
                            OR LOWER(purchaseOrder.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(customer.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(COALESCE(customer.fullName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(COALESCE(customer.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(purchaseOrder) FROM Order purchaseOrder
                    JOIN purchaseOrder.customer customer
                    WHERE (:status IS NULL OR UPPER(purchaseOrder.status) = :status)
                        AND (:startDate IS NULL OR purchaseOrder.createdAt >= :startDate)
                        AND (:endDate IS NULL OR purchaseOrder.createdAt < :endDate)
                        AND (:keyword IS NULL
                            OR LOWER(purchaseOrder.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(customer.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(COALESCE(customer.fullName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(COALESCE(customer.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
                    """
    )
    Page<Order> searchForAdmin(
            @Param("keyword") String keyword,
            @Param("status") String status,
            @Param("startDate") java.time.LocalDateTime startDate,
            @Param("endDate") java.time.LocalDateTime endDate,
            Pageable pageable
    );

    long countByStatusIgnoreCase(String status);

    @Query("SELECT COALESCE(SUM(purchaseOrder.totalAmount), 0) FROM Order purchaseOrder WHERE UPPER(purchaseOrder.status) = 'PAID'")
    BigDecimal sumPaidRevenue();
}
