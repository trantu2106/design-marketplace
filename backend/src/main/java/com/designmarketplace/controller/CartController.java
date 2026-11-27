package com.designmarketplace.controller;

import com.designmarketplace.dto.cart.CartResponse;
import com.designmarketplace.dto.cartitem.AddCartItemRequest;
import com.designmarketplace.dto.cartitem.RemoveCartItemsRequest;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {
    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartResponse getCart(@AuthenticationPrincipal AccountPrincipal principal) {
        return cartService.getCart(principal.getId());
    }

    @PostMapping("/items")
    public CartResponse addItem(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody AddCartItemRequest request
    ) {
        return cartService.addItem(principal.getId(), request.productId());
    }

    @DeleteMapping("/items")
    public ResponseEntity<Void> removeItems(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody RemoveCartItemsRequest request
    ) {
        cartService.removeItems(principal.getId(), request.productIds());
        return ResponseEntity.noContent().build();
    }
}
