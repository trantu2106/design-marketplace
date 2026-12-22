package com.designmarketplace.service;

import com.designmarketplace.dto.product.ProductRequest;
import com.designmarketplace.dto.product.ProductUpdateRequest;
import com.designmarketplace.dto.product.ProductResponse;

import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Category;
import com.designmarketplace.entity.Product;
import com.designmarketplace.entity.ProductAsset;

import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;

import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.CategoryRepository;
import com.designmarketplace.repository.ProductRepository;
import com.designmarketplace.repository.ProductAssetRepository;
import com.designmarketplace.repository.OrderItemRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final AccountRepository accountRepository;
    private final ProductAssetRepository productAssetRepository;
    private final ProductImageStorageService productImageStorageService;
    private final OrderItemRepository orderItemRepository;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            AccountRepository accountRepository,
            ProductAssetRepository productAssetRepository,
            ProductImageStorageService productImageStorageService,
            OrderItemRepository orderItemRepository
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.productAssetRepository = productAssetRepository;
        this.productImageStorageService = productImageStorageService;
        this.orderItemRepository = orderItemRepository;
    }

    // ==================== CREATE ====================

    @Transactional
    public ProductResponse createProduct(
            ProductRequest request,
            Long employeeId
    ) {
        Category category = getCategoryOrThrow(request.getCategoryId());

        Account employee = getEmployeeOrThrow(employeeId);

        Product product = mapToEntity(request, category, employee);

        Product savedProduct = productRepository.save(product);

        return mapToResponse(savedProduct);
    }

    @Transactional
    public ProductResponse createProduct(
            ProductRequest request,
            Long employeeId,
            MultipartFile image
    ) {
        return createProduct(request, employeeId, image, null);
    }

    @Transactional
    public ProductResponse createProduct(
            ProductRequest request,
            Long employeeId,
            MultipartFile image,
            MultipartFile source
    ) {
        Category category = getCategoryOrThrow(request.getCategoryId());
        Account employee = getEmployeeOrThrow(employeeId);
        ProductImageStorageService.StoredProductImage storedImage =
                productImageStorageService.store(image);
        ProductImageStorageService.StoredProductImage storedSource = null;

        try {
            if (source != null) {
                storedSource = productImageStorageService.storeSource(source);
            }
            Product product = mapToEntity(request, category, employee);
            Product savedProduct = productRepository.save(product);
            productAssetRepository.save(mapToAsset(savedProduct, storedImage));
            if (storedSource != null) {
                productAssetRepository.save(mapToAsset(
                        savedProduct,
                        storedSource,
                        ProductAsset.ASSET_TYPE_SOURCE
                ));
            }
            return mapToResponse(savedProduct);
        } catch (RuntimeException error) {
            try {
                productImageStorageService.delete(storedImage.storedFileName());
                if (storedSource != null) {
                    productImageStorageService.delete(storedSource.storedFileName());
                }
            } catch (IOException cleanupError) {
                error.addSuppressed(cleanupError);
            }
            throw error;
        }
    }

    // ==================== READ ====================

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long productId) {

        Product product = getProductOrThrow(productId);
        if (product.getModerationStatus() != ModerationStatus.APPROVED
                || product.getSellingStatus() != ProductStatus.ON_SALE) {
            throw new ResourceNotFoundException("Product not found with id: " + productId);
        }

        return mapToResponse(product);
    }

    @Transactional(readOnly = true)
    public ProductResponse getAdminProductById(Long productId) {
        Product product = getProductOrThrow(productId);
        ProductResponse response = mapToResponse(product);
        response.setEmployeeName(displayName(product.getEmployee()));
        return response;
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getProductsByModerationStatus(
            ModerationStatus moderationStatus,
            Pageable pageable
    ) {
        return mapPageToResponse(productRepository.findByModerationStatus(moderationStatus, pageable));
    }

    @Transactional
    public ProductResponse approveProduct(Long productId) {
        Product product = getProductOrThrow(productId);
        requirePendingModeration(product);
        product.setModerationStatus(ModerationStatus.APPROVED);
        product.setSellingStatus(ProductStatus.STOPPED);
        product.setRejectionReason(null);
        return mapToResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse rejectProduct(Long productId, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("Rejection reason is required");
        }

        Product product = getProductOrThrow(productId);
        requirePendingModeration(product);
        product.setModerationStatus(ModerationStatus.REJECTED);
        product.setSellingStatus(ProductStatus.STOPPED);
        product.setRejectionReason(reason.trim());
        return mapToResponse(productRepository.save(product));
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(
            String keyword,
            Long categoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            ModerationStatus moderationStatus,
            ProductStatus sellingStatus,
            Pageable pageable
    ) {
        validatePriceRange(minPrice, maxPrice);

        String normalizedKeyword = normalizeKeyword(keyword);

        return mapPageToResponse(productRepository.searchProducts(
                normalizedKeyword,
                categoryId,
                minPrice,
                maxPrice,
                moderationStatus,
                sellingStatus,
                pageable
        ));
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getEmployeeProducts(
            Long employeeId,
            Pageable pageable
    ) {
        return mapPageToResponse(productRepository.findByEmployee_Id(employeeId, pageable));
    }

    @Transactional(readOnly = true)
    public ProductResponse getEmployeeProductById(Long productId, Long employeeId) {
        Product product = getProductOrThrow(productId);
        validateProductOwnership(product, employeeId);
        return mapToResponse(product);
    }

    @Transactional(readOnly = true)
    public ProductAsset getProductImageAsset(
            Long productId,
            Long viewerId,
            boolean administrator
    ) {
        Product product = getProductOrThrow(productId);
        boolean publiclyVisible = product.getModerationStatus() == ModerationStatus.APPROVED
                && product.getSellingStatus() == ProductStatus.ON_SALE;
        boolean owner = viewerId != null && product.getEmployee().getId().equals(viewerId);
        if (!publiclyVisible && !administrator && !owner) {
            throw new AccessDeniedException("Bạn không có quyền xem ảnh của sản phẩm này.");
        }
        return productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                        productId,
                        ProductAsset.ASSET_TYPE_PREVIEW
                )
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ảnh sản phẩm."));
    }

    @Transactional(readOnly = true)
    public ProductAsset getProductSourceAsset(
            Long productId,
            Long viewerId,
            boolean administrator
    ) {
        Product product = getProductOrThrow(productId);
        boolean owner = viewerId != null
                && product.getEmployee() != null
                && product.getEmployee().getId().equals(viewerId);
        boolean paidCustomer = viewerId != null
                && orderItemRepository.existsPaidOrderForProductAndCustomer(productId, viewerId);
        if (!administrator && !owner && !paidCustomer) {
            throw new AccessDeniedException("Bạn không có quyền tải file source này.");
        }
        return productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                        productId,
                        ProductAsset.ASSET_TYPE_SOURCE
                )
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy file source sản phẩm."));
    }

    // ==================== UPDATE ====================

    @Transactional
    public ProductResponse updateProduct(
            Long productId,
            ProductUpdateRequest request,
            Long employeeId
    ) {
        Product product = getProductOrThrow(productId);

        validateProductOwnership(product, employeeId);

        Category category = getCategoryOrThrow(request.getCategoryId());

        updateProductFields(product, request, category);

        resetModerationForResubmission(product);

        Product updatedProduct = productRepository.save(product);

        return mapToResponse(updatedProduct);
    }

    // ==================== CHANGE SELLING STATUS ====================

    @Transactional
    public ProductResponse changeSellingStatus(
            Long productId,
            ProductStatus newStatus,
            Long employeeId
    ) {
        Product product = getProductOrThrow(productId);

        validateProductOwnership(product, employeeId);

        validateProductApproved(product);

        product.setSellingStatus(newStatus);

        return mapToResponse(productRepository.save(product));
    }

    // ==================== FIND METHODS ====================

    private Product getProductOrThrow(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product not found with id: " + productId
                ));
    }

    private Category getCategoryOrThrow(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Category not found with id: " + categoryId
                ));
    }

    private Account getEmployeeOrThrow(Long employeeId) {
        Account employee = accountRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Employee not found with id: " + employeeId
                ));

        return employee;
    }

    // ==================== VALIDATION ====================

    private void validateProductOwnership(
            Product product,
            Long employeeId
    ) {
        if (!product.getEmployee().getId().equals(employeeId)) {
            throw new AccessDeniedException(
                    "You do not have permission to modify this product"
            );
        }
    }

    private void validateProductApproved(Product product) {
        if (product.getModerationStatus() != ModerationStatus.APPROVED) {
            throw new IllegalStateException(
                    "Only approved products can change selling status"
            );
        }
    }

    private void validatePriceRange(
            BigDecimal minPrice,
            BigDecimal maxPrice
    ) {
        if (minPrice != null && maxPrice != null
                && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException(
                    "Minimum price must not exceed maximum price"
            );
        }
    }

    // ==================== UPDATE HELPERS ====================

    private void updateProductFields(
            Product product,
            ProductUpdateRequest request,
            Category category
    ) {
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setCategory(category);
    }

    private void resetModerationForResubmission(Product product) {
        if (product.getModerationStatus() != ModerationStatus.PENDING) {
            product.setModerationStatus(ModerationStatus.PENDING);
            product.setSellingStatus(ProductStatus.STOPPED);
            product.setRejectionReason(null);
        }
    }

    private void requirePendingModeration(Product product) {
        if (product.getModerationStatus() != ModerationStatus.PENDING) {
            throw new IllegalStateException("Only pending products can be moderated");
        }
    }

    // ==================== MAPPING ====================

    private Product mapToEntity(
            ProductRequest request,
            Category category,
            Account employee
    ) {
        Product product = new Product();

        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setCategory(category);
        product.setEmployee(employee);

        product.setModerationStatus(ModerationStatus.PENDING);
        product.setSellingStatus(ProductStatus.STOPPED);

        return product;
    }

    private ProductAsset mapToAsset(
            Product product,
            ProductImageStorageService.StoredProductImage storedImage
    ) {
        return mapToAsset(product, storedImage, ProductAsset.ASSET_TYPE_PREVIEW);
    }

    private ProductAsset mapToAsset(
            Product product,
            ProductImageStorageService.StoredProductImage storedImage,
            String assetType
    ) {
        ProductAsset asset = new ProductAsset();
        asset.setProduct(product);
        asset.setAssetType(assetType);
        asset.setFileName(storedImage.originalFileName());
        asset.setFilePath(storedImage.storedFileName());
        asset.setFileSize(storedImage.fileSize());
        asset.setMimeType(storedImage.mimeType());
        return asset;
    }

    private String displayName(Account employee) {
        return employee.getFullName() == null || employee.getFullName().isBlank()
                ? employee.getUsername() : employee.getFullName();
    }

    // Only admin list endpoints request employee names. Keep public DTOs anonymous.
    @Transactional(readOnly = true)
    public Page<ProductResponse> withEmployeeNames(Page<ProductResponse> page) {
        var ids = page.getContent().stream().map(ProductResponse::getEmployeeId).distinct().toList();
        Map<Long, String> names = new HashMap<>();
        accountRepository.findAllById(ids).forEach(account -> names.put(account.getId(), displayName(account)));
        page.forEach(item -> item.setEmployeeName(names.get(item.getEmployeeId())));
        return page;
    }

    private Page<ProductResponse> mapPageToResponse(Page<Product> products) {
        List<Long> productIds = products.getContent().stream()
                .map(Product::getId)
                .filter(Objects::nonNull)
                .toList();
        Map<Long, Map<String, ProductAsset>> assetsByProductId = new HashMap<>();

        if (!productIds.isEmpty()) {
            productAssetRepository.findByProductIdInAndAssetTypeInOrderByProductIdAscIdAsc(
                            productIds,
                            List.of(ProductAsset.ASSET_TYPE_PREVIEW, ProductAsset.ASSET_TYPE_SOURCE)
                    )
                    .forEach(asset -> assetsByProductId
                            .computeIfAbsent(asset.getProductId(), ignored -> new HashMap<>())
                            .putIfAbsent(asset.getAssetType(), asset));
        }

        return products.map(product -> mapToResponse(
                product,
                assetsByProductId.getOrDefault(product.getId(), Map.of())
        ));
    }

    private ProductResponse mapToResponse(Product product) {
        Map<String, ProductAsset> assetsByType = new HashMap<>();
        if (product.getId() != null) {
            productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                            product.getId(),
                            ProductAsset.ASSET_TYPE_PREVIEW
                    )
                    .ifPresent(asset -> assetsByType.put(ProductAsset.ASSET_TYPE_PREVIEW, asset));
            productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                            product.getId(),
                            ProductAsset.ASSET_TYPE_SOURCE
                    )
                    .ifPresent(asset -> assetsByType.put(ProductAsset.ASSET_TYPE_SOURCE, asset));
        }
        return mapToResponse(product, assetsByType);
    }

    private ProductResponse mapToResponse(
            Product product,
            Map<String, ProductAsset> assetsByType
    ) {
        ProductResponse response = new ProductResponse();

        response.setId(product.getId());
        response.setName(product.getName());
        response.setDescription(product.getDescription());
        response.setPrice(product.getPrice());

        response.setCategoryId(product.getCategory().getId());
        response.setCategoryName(product.getCategory().getName());

        response.setEmployeeId(product.getEmployee().getId());

        response.setModerationStatus(product.getModerationStatus());
        response.setSellingStatus(product.getSellingStatus());
        response.setRejectionReason(product.getRejectionReason());
        ProductAsset previewAsset = assetsByType.get(ProductAsset.ASSET_TYPE_PREVIEW);
        response.setImageUrl(previewAsset == null
                ? null
                : "/products/" + product.getId() + "/image");
        ProductAsset sourceAsset = assetsByType.get(ProductAsset.ASSET_TYPE_SOURCE);
        response.setSourceAvailable(sourceAsset != null);
        response.setSourceFileSizeBytes(sourceAsset == null ? null : sourceAsset.getFileSize());
        response.setSourceMimeType(sourceAsset == null ? null : sourceAsset.getMimeType());

        response.setCreatedAt(product.getCreatedAt());
        response.setUpdatedAt(product.getUpdatedAt());

        return response;
    }

    // ==================== COMMON ====================

    private String normalizeKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }

        return keyword.trim();
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getEmployeeProducts(Long employeeId, String keyword,
                                                      ModerationStatus status, Pageable pageable) {
        if (keyword == null && status == null) return getEmployeeProducts(employeeId, pageable);
        return mapPageToResponse(productRepository.searchEmployeeProducts(employeeId, keyword, status, pageable));
    }
}
