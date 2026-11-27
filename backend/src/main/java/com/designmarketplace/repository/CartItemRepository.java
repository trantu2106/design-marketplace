package com.designmarketplace.repository;

import com.designmarketplace.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    Optional<CartItem> findByCart_IdAndProduct_Id(Long cartId, Long productId);
    List<CartItem> findAllByCart_IdOrderByAddedAtDesc(Long cartId);
    List<CartItem> findAllByCart_IdAndProduct_IdIn(Long cartId, List<Long> productIds);
}
