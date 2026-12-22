
package com.designmarketplace.controller;

import com.designmarketplace.dto.product.ProductRequest;
import com.designmarketplace.dto.product.ProductUpdateRequest;
import com.designmarketplace.dto.product.ProductResponse;
import com.designmarketplace.entity.ProductAsset;

import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;

import com.designmarketplace.service.ProductService;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.ProductImageStorageService;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.io.IOException;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(
        origins = "${app.frontend-url:http://localhost:5173}",
        exposedHeaders = HttpHeaders.CONTENT_DISPOSITION
)
public class ProductController {

    private final ProductService productService;
    private final ProductImageStorageService productImageStorageService;

    public ProductController(
            ProductService productService,
            ProductImageStorageService productImageStorageService
    ) {
        this.productService = productService;
        this.productImageStorageService = productImageStorageService;
    }

    // ==================== CREATE ====================

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ProductResponse> createProduct(
            @Valid @RequestBody ProductRequest request,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        ProductResponse response =
                productService.createProduct(request, principal.getId());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductResponse> createProductWithImage(
            @Valid @RequestPart("product") ProductRequest request,
            @RequestPart("image") MultipartFile image,
            @RequestPart(value = "source", required = false) MultipartFile source,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        ProductResponse response =
                productService.createProduct(request, principal.getId(), image, source);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ==================== READ ====================

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProductById(
            @PathVariable Long id
    ) {
        ProductResponse response = productService.getProductById(id);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> getProductImage(
            @PathVariable Long id,
            @AuthenticationPrincipal AccountPrincipal principal
    ) throws IOException {
        Long viewerId = principal == null ? null : principal.getId();
        boolean administrator = principal != null && principal.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
        ProductAsset asset = productService.getProductImageAsset(id, viewerId, administrator);
        Resource image = new FileSystemResource(
                productImageStorageService.getStoredPath(asset.getFilePath())
        );
        if (!image.exists() || !image.isReadable()) {
            throw new com.designmarketplace.exception.ResourceNotFoundException(
                    "Không tìm thấy tệp ảnh sản phẩm."
            );
        }

        MediaType contentType = MediaType.parseMediaType(asset.getMimeType());
        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition.inline()
                                .filename(asset.getFileName())
                                .build()
                                .toString())
                .body(image);
    }

    @GetMapping("/{id}/source")
    public ResponseEntity<Resource> getProductSource(
            @PathVariable Long id,
            @AuthenticationPrincipal AccountPrincipal principal
    ) throws IOException {
        boolean administrator = principal.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
        ProductAsset asset = productService.getProductSourceAsset(
                id,
                principal.getId(),
                administrator
        );
        Resource source = new FileSystemResource(
                productImageStorageService.getStoredPath(asset.getFilePath())
        );
        if (!source.exists() || !source.isReadable()) {
            throw new com.designmarketplace.exception.ResourceNotFoundException(
                    "Không tìm thấy file source sản phẩm."
            );
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(asset.getMimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition.attachment()
                                .filename(asset.getFileName())
                                .build()
                                .toString())
                .body(source);
    }

    // ==================== SEARCH ====================

    @GetMapping
    public ResponseEntity<Page<ProductResponse>> searchProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            ) Pageable pageable
    ) {
        Page<ProductResponse> response = productService.searchProducts(
                keyword,
                categoryId,
                minPrice,
                maxPrice,
                ModerationStatus.APPROVED,
                ProductStatus.ON_SALE,
                pageable
        );

        return ResponseEntity.ok(response);
    }

    // ==================== UPDATE ====================

    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductUpdateRequest request,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        ProductResponse response =
                productService.updateProduct(id, request, principal.getId());

        return ResponseEntity.ok(response);
    }

    // ==================== EMPLOYEE PRODUCTS ====================

    @GetMapping("/employee")
    public ResponseEntity<Page<ProductResponse>> getEmployeeProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) ModerationStatus moderationStatus,
            @AuthenticationPrincipal AccountPrincipal principal,
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            ) Pageable pageable
    ) {
        Page<ProductResponse> response =
                productService.getEmployeeProducts(principal.getId(), keyword, moderationStatus, pageable);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/employee/{id}")
    public ResponseEntity<ProductResponse> getEmployeeProductById(
            @PathVariable Long id,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        return ResponseEntity.ok(productService.getEmployeeProductById(id, principal.getId()));
    }

    // ==================== CHANGE SELLING STATUS ====================

    @PatchMapping("/{id}/status")
    public ResponseEntity<ProductResponse> changeSellingStatus(
            @PathVariable Long id,
            @RequestParam ProductStatus status,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        ProductResponse response =
                productService.changeSellingStatus(id, status, principal.getId());

        return ResponseEntity.ok(response);
    }
}
