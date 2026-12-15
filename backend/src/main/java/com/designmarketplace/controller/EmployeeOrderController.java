package com.designmarketplace.controller;

import com.designmarketplace.dto.order.EmployeeOrderResponse;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.OrderService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employee/orders")
@PreAuthorize("hasRole('EMPLOYEE')")
public class EmployeeOrderController {
    private final OrderService orderService;

    public EmployeeOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public ResponseEntity<Page<EmployeeOrderResponse>> getEmployeeOrders(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        return ResponseEntity.ok(orderService.getEmployeeOrders(principal.getId(), pageable));
    }
}
