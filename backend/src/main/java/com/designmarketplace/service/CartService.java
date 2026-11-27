package com.designmarketplace.service;

import com.designmarketplace.dto.cart.CartResponse;
import com.designmarketplace.dto.cartitem.CartItemResponse;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Cart;
import com.designmarketplace.entity.CartItem;
import com.designmarketplace.entity.Product;
import com.designmarketplace.entity.ProductAsset;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.CartItemRepository;
import com.designmarketplace.repository.CartRepository;
import com.designmarketplace.repository.ProductAssetRepository;
import com.designmarketplace.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CartService {
    private final AccountRepository accountRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductAssetRepository productAssetRepository;

    public CartService(
            AccountRepository accountRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            ProductAssetRepository productAssetRepository
    ) {
        this.accountRepository = accountRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.productAssetRepository = productAssetRepository;
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(Long customerId) {
        return cartRepository.findByCustomer_Id(customerId)
                .map(this::mapToResponse)
                .orElseGet(() -> new CartResponse(null, customerId, null, null, List.of()));
    }

    @Transactional
    public CartResponse addItem(Long customerId, Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy sản phẩm với id: " + productId
                ));
        if (product.getModerationStatus() != ModerationStatus.APPROVED
                || product.getSellingStatus() != ProductStatus.ON_SALE) {
            throw new IllegalStateException("Sản phẩm hiện không được phép thêm vào giỏ hàng.");
        }

        Cart cart = cartRepository.findByCustomer_Id(customerId).orElseGet(() -> {
            Account customer = accountRepository.getReferenceById(customerId);
            Cart newCart = new Cart();
            newCart.setCustomer(customer);
            return cartRepository.save(newCart);
        });

        if (cartItemRepository.findByCart_IdAndProduct_Id(cart.getId(), productId).isEmpty()) {
            CartItem cartItem = new CartItem();
            cartItem.setCart(cart);
            cartItem.setProduct(product);
            cartItemRepository.save(cartItem);
            cart.setUpdatedAt(LocalDateTime.now());
            cartRepository.save(cart);
        }

        return mapToResponse(cart);
    }

    @Transactional
    public void removeItems(Long customerId, List<Long> productIds) {
        cartRepository.findByCustomer_Id(customerId).ifPresent(cart -> {
            List<CartItem> items = cartItemRepository
                    .findAllByCart_IdAndProduct_IdIn(cart.getId(), productIds.stream().distinct().toList());
            if (!items.isEmpty()) {
                cartItemRepository.deleteAll(items);
                cart.setUpdatedAt(LocalDateTime.now());
                cartRepository.save(cart);
            }
        });
    }

    private CartResponse mapToResponse(Cart cart) {
        List<CartItemResponse> items = cartItemRepository
                .findAllByCart_IdOrderByAddedAtDesc(cart.getId())
                .stream()
                .map(this::mapItemToResponse)
                .toList();
        return new CartResponse(
                cart.getId(),
                cart.getCustomerId(),
                cart.getCreatedAt(),
                cart.getUpdatedAt(),
                items
        );
    }

    private CartItemResponse mapItemToResponse(CartItem item) {
        Product product = item.getProduct();
        String imageUrl = productAssetRepository
                .findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                        product.getId(),
                        ProductAsset.ASSET_TYPE_PREVIEW
                )
                .map(asset -> "/products/" + product.getId() + "/image")
                .orElse(null);
        return new CartItemResponse(
                item.getId(),
                item.getCartId(),
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getCategory().getName(),
                imageUrl,
                item.getAddedAt()
        );
    }
}
