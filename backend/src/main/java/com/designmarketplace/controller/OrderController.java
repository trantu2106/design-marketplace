package com.designmarketplace.controller;

import com.designmarketplace.dto.order.OrderRequest;
import com.designmarketplace.dto.order.OrderResponse;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody OrderRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.createOrder(principal.getId(), request));
    }

    @GetMapping
    public ResponseEntity<Page<OrderResponse>> getCustomerOrders(
            @org.springframework.web.bind.annotation.RequestParam(required = false) String status,
            @AuthenticationPrincipal AccountPrincipal principal,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        return ResponseEntity.ok(orderService.getCustomerOrders(principal.getId(), status, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getCustomerOrder(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(orderService.getCustomerOrder(principal.getId(), id));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<OrderResponse> cancelCustomerOrder(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(orderService.cancelCustomerOrder(principal.getId(), id));
    }

    @PostMapping("/{id}/demo-payment")
    public ResponseEntity<OrderResponse> payCustomerOrderDemo(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(orderService.payCustomerOrderDemo(principal.getId(), id));
    }
}
