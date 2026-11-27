package com.designmarketplace.repository;

import com.designmarketplace.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    boolean existsByOrder_IdAndStatusIgnoreCase(Long orderId, String status);
}
