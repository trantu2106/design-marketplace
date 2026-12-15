package com.designmarketplace.repository;

import com.designmarketplace.entity.OrderItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findAllByOrder_IdOrderByIdAsc(Long orderId);

    @Query(
            value = """
                    SELECT item FROM OrderItem item
                    JOIN FETCH item.order purchaseOrder
                    JOIN FETCH purchaseOrder.customer customer
                    JOIN FETCH item.product product
                    WHERE product.employee.id = :employeeId
                    ORDER BY purchaseOrder.createdAt DESC, item.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(item) FROM OrderItem item
                    JOIN item.product product
                    WHERE product.employee.id = :employeeId
                    """
    )
    Page<OrderItem> findEmployeeOrderItems(
            @Param("employeeId") Long employeeId,
            Pageable pageable
    );

    @Query("SELECT COUNT(item) FROM OrderItem item WHERE UPPER(item.order.status) = 'PAID'")
    long countSoldItems();

    @Query("""
            SELECT CASE WHEN COUNT(item) > 0 THEN TRUE ELSE FALSE END
            FROM OrderItem item
            WHERE item.product.id = :productId
                AND item.order.customer.id = :customerId
                AND UPPER(item.order.status) = 'PAID'
            """)
    boolean existsPaidOrderForProductAndCustomer(
            @org.springframework.data.repository.query.Param("productId") Long productId,
            @org.springframework.data.repository.query.Param("customerId") Long customerId
    );
}
