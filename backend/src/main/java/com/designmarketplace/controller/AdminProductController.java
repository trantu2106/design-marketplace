package com.designmarketplace.controller;

import com.designmarketplace.dto.product.ProductRejectionRequest;
import com.designmarketplace.dto.product.ProductResponse;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import com.designmarketplace.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/admin/products")
@CrossOrigin(origins = "${app.frontend-url:http://localhost:5173}")
@PreAuthorize("hasRole('ADMIN')")
public class AdminProductController {

    private final ProductService productService;

    public AdminProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/pending")
    public ResponseEntity<Page<ProductResponse>> getPendingProducts(
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        return ResponseEntity.ok(productService.withEmployeeNames(productService.getProductsByModerationStatus(
                ModerationStatus.PENDING,
                pageable
        )));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProductDetails(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getAdminProductById(id));
    }

    @PatchMapping("/{id}/approve")
    public ResponseEntity<ProductResponse> approveProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.approveProduct(id));
    }

    @PatchMapping("/{id}/reject")
    public ResponseEntity<ProductResponse> rejectProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductRejectionRequest request
    ) {
        return ResponseEntity.ok(productService.rejectProduct(id, request.reason()));
    }

    @GetMapping
    public ResponseEntity<Page<ProductResponse>> getAllProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) ModerationStatus moderationStatus,
            @RequestParam(required = false) ProductStatus sellingStatus,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        return ResponseEntity.ok(productService.withEmployeeNames(productService.searchProducts(
                keyword,
                categoryId,
                minPrice,
                maxPrice,
                moderationStatus,
                sellingStatus,
                pageable
        )));
    }
}
