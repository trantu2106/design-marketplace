package com.designmarketplace.service;

import com.designmarketplace.dto.product.ProductUpdateRequest;
import com.designmarketplace.dto.product.ProductRequest;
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
import com.designmarketplace.repository.ProductAssetRepository;
import com.designmarketplace.repository.ProductRepository;
import com.designmarketplace.repository.OrderItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.ArgumentCaptor;

@ExtendWith(MockitoExtension.class)
class ProductModerationTests {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private ProductAssetRepository productAssetRepository;

    @Mock
    private ProductImageStorageService productImageStorageService;

    @Mock
    private OrderItemRepository orderItemRepository;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(
                productRepository,
                categoryRepository,
                accountRepository,
                productAssetRepository,
                productImageStorageService,
                orderItemRepository
        );
    }

    @Test
    void approvePendingProductKeepsItOffSaleUntilEmployeeStartsSelling() {
        Product product = productWithStatus(ModerationStatus.PENDING);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        productService.approveProduct(10L);

        assertEquals(ModerationStatus.APPROVED, product.getModerationStatus());
        assertEquals(ProductStatus.STOPPED, product.getSellingStatus());
        verify(productRepository).save(product);
    }

    @Test
    void rejectPendingProductStoresTheReason() {
        Product product = productWithStatus(ModerationStatus.PENDING);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        productService.rejectProduct(10L, "  Thiếu thông tin bản quyền  ");

        assertEquals(ModerationStatus.REJECTED, product.getModerationStatus());
        assertEquals(ProductStatus.STOPPED, product.getSellingStatus());
        assertEquals("Thiếu thông tin bản quyền", product.getRejectionReason());
        verify(productRepository).save(product);
    }

    @Test
    void editingRejectedProductResubmitsItForModeration() {
        Product product = productWithStatus(ModerationStatus.REJECTED);
        product.setRejectionReason("Thiếu thông tin");
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(product.getCategory()));

        ProductUpdateRequest request = new ProductUpdateRequest();
        request.setName("Updated design");
        request.setDescription("Updated description");
        request.setPrice(new BigDecimal("125000"));
        request.setCategoryId(2L);

        productService.updateProduct(10L, request, 20L);

        assertEquals(ModerationStatus.PENDING, product.getModerationStatus());
        assertEquals(ProductStatus.STOPPED, product.getSellingStatus());
        assertNull(product.getRejectionReason());
        verify(productRepository).save(product);
    }

    @Test
    void cannotModerateAProductThatIsNotPending() {
        Product product = productWithStatus(ModerationStatus.APPROVED);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        assertThrows(IllegalStateException.class, () -> productService.approveProduct(10L));
    }

    @Test
    void publicProductLookupDoesNotExposePendingProducts() {
        Product product = productWithStatus(ModerationStatus.PENDING);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        assertThrows(ResourceNotFoundException.class, () -> productService.getProductById(10L));
    }

    @Test
    void productResponseIncludesSourceAssetSizeAndMimeType() {
        Product product = productWithStatus(ModerationStatus.APPROVED);
        product.setSellingStatus(ProductStatus.ON_SALE);
        ReflectionTestUtils.setField(product, "id", 10L);
        ProductAsset sourceAsset = new ProductAsset();
        sourceAsset.setFileSize(250000L);
        sourceAsset.setMimeType("application/pdf");
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                10L,
                ProductAsset.ASSET_TYPE_PREVIEW
        )).thenReturn(Optional.empty());
        when(productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                10L,
                ProductAsset.ASSET_TYPE_SOURCE
        )).thenReturn(Optional.of(sourceAsset));

        ProductResponse response = productService.getProductById(10L);

        assertEquals(250000L, response.getSourceFileSizeBytes());
        assertEquals("application/pdf", response.getSourceMimeType());
        assertTrue(response.isSourceAvailable());
    }

    @Test
    void employeeProductPageLoadsAssetMetadataInOneBatch() {
        Product firstProduct = productWithStatus(ModerationStatus.APPROVED);
        Product secondProduct = productWithStatus(ModerationStatus.APPROVED);
        ReflectionTestUtils.setField(firstProduct, "id", 10L);
        ReflectionTestUtils.setField(secondProduct, "id", 11L);
        when(productRepository.findByEmployee_Id(eq(20L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(
                        List.of(firstProduct, secondProduct),
                        PageRequest.of(0, 10),
                        2
                ));

        ProductAsset previewAsset = new ProductAsset();
        previewAsset.setId(1L);
        previewAsset.setProduct(firstProduct);
        previewAsset.setAssetType(ProductAsset.ASSET_TYPE_PREVIEW);
        ProductAsset sourceAsset = new ProductAsset();
        sourceAsset.setId(2L);
        sourceAsset.setProduct(firstProduct);
        sourceAsset.setAssetType(ProductAsset.ASSET_TYPE_SOURCE);
        sourceAsset.setFileSize(250000L);
        sourceAsset.setMimeType("application/pdf");
        when(productAssetRepository.findByProductIdInAndAssetTypeInOrderByProductIdAscIdAsc(
                List.of(10L, 11L),
                List.of(ProductAsset.ASSET_TYPE_PREVIEW, ProductAsset.ASSET_TYPE_SOURCE)
        )).thenReturn(List.of(previewAsset, sourceAsset));

        var response = productService.getEmployeeProducts(20L, PageRequest.of(0, 10));

        assertEquals("/products/10/image", response.getContent().get(0).getImageUrl());
        assertTrue(response.getContent().get(0).isSourceAvailable());
        assertEquals(250000L, response.getContent().get(0).getSourceFileSizeBytes());
        assertNull(response.getContent().get(1).getImageUrl());
        verify(productAssetRepository).findByProductIdInAndAssetTypeInOrderByProductIdAscIdAsc(
                List.of(10L, 11L),
                List.of(ProductAsset.ASSET_TYPE_PREVIEW, ProductAsset.ASSET_TYPE_SOURCE)
        );
        verify(productAssetRepository, never())
                .findFirstByProduct_IdAndAssetTypeOrderByIdAsc(anyLong(), anyString());
    }

    @Test
    void uploadedProductImageIsSavedAsPreviewAsset() {
        Category category = new Category();
        category.setId(2L);
        category.setName("Templates");
        Account employee = new Account();
        employee.setId(20L);
        ProductRequest request = new ProductRequest();
        request.setName("Design");
        request.setPrice(new BigDecimal("100000"));
        request.setCategoryId(2L);
        MockMultipartFile image = new MockMultipartFile(
                "image",
                "design.png",
                "image/png",
                new byte[] {1}
        );
        MockMultipartFile source = new MockMultipartFile(
                "source",
                "design.pdf",
                "application/pdf",
                "%PDF-1.7".getBytes()
        );
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(category));
        when(accountRepository.findById(20L)).thenReturn(Optional.of(employee));
        when(productImageStorageService.store(image)).thenReturn(
                new ProductImageStorageService.StoredProductImage(
                        "design.png",
                        "00000000-0000-0000-0000-000000000000.png",
                        1L,
                        "image/png"
                )
        );
        when(productImageStorageService.storeSource(source)).thenReturn(
                new ProductImageStorageService.StoredProductImage(
                        "design.pdf",
                        "00000000-0000-0000-0000-000000000001.pdf",
                        8L,
                        "application/pdf"
                )
        );
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        productService.createProduct(request, 20L, image, source);

        ArgumentCaptor<ProductAsset> assetCaptor = ArgumentCaptor.forClass(ProductAsset.class);
        verify(productAssetRepository, org.mockito.Mockito.times(2)).save(assetCaptor.capture());
        assertEquals(
                java.util.List.of(ProductAsset.ASSET_TYPE_PREVIEW, ProductAsset.ASSET_TYPE_SOURCE),
                assetCaptor.getAllValues().stream().map(ProductAsset::getAssetType).toList()
        );
    }

    @Test
    void employeeOwnerCanViewPendingProductImage() {
        Product product = productWithStatus(ModerationStatus.PENDING);
        ProductAsset asset = new ProductAsset();
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                10L,
                ProductAsset.ASSET_TYPE_PREVIEW
        ))
                .thenReturn(Optional.of(asset));

        ProductAsset result = productService.getProductImageAsset(10L, 20L, false);

        assertSame(asset, result);
    }

    @Test
    void otherUsersCannotViewPendingProductImage() {
        Product product = productWithStatus(ModerationStatus.PENDING);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        assertThrows(
                org.springframework.security.access.AccessDeniedException.class,
                () -> productService.getProductImageAsset(10L, 30L, false)
        );
    }

    @Test
    void customerWithPaidOrderCanDownloadProductSource() {
        Product product = productWithStatus(ModerationStatus.APPROVED);
        ProductAsset sourceAsset = new ProductAsset();
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(orderItemRepository.existsPaidOrderForProductAndCustomer(10L, 30L)).thenReturn(true);
        when(productAssetRepository.findFirstByProduct_IdAndAssetTypeOrderByIdAsc(
                10L,
                ProductAsset.ASSET_TYPE_SOURCE
        )).thenReturn(Optional.of(sourceAsset));

        ProductAsset result = productService.getProductSourceAsset(10L, 30L, false);

        assertSame(sourceAsset, result);
    }

    @Test
    void customerWithoutPaidOrderCannotDownloadProductSource() {
        Product product = productWithStatus(ModerationStatus.APPROVED);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(orderItemRepository.existsPaidOrderForProductAndCustomer(10L, 30L)).thenReturn(false);

        assertThrows(
                org.springframework.security.access.AccessDeniedException.class,
                () -> productService.getProductSourceAsset(10L, 30L, false)
        );
    }

    private Product productWithStatus(ModerationStatus status) {
        Category category = new Category();
        category.setId(2L);
        category.setName("Templates");

        Account employee = new Account();
        employee.setId(20L);
        employee.setUsername("designer");

        Product product = new Product();
        product.setName("Design");
        product.setDescription("Description");
        product.setPrice(new BigDecimal("100000"));
        product.setCategory(category);
        product.setEmployee(employee);
        product.setModerationStatus(status);
        product.setSellingStatus(ProductStatus.STOPPED);
        return product;
    }
}
