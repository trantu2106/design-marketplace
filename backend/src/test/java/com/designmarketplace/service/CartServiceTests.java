package com.designmarketplace.service;

import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Cart;
import com.designmarketplace.entity.CartItem;
import com.designmarketplace.entity.Product;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.CartItemRepository;
import com.designmarketplace.repository.CartRepository;
import com.designmarketplace.repository.ProductAssetRepository;
import com.designmarketplace.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTests {
    @Mock
    private AccountRepository accountRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductAssetRepository productAssetRepository;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartService(
                accountRepository,
                cartRepository,
                cartItemRepository,
                productRepository,
                productAssetRepository
        );
    }

    @Test
    void addItemCreatesCustomerCartAndPersistsProductOnce() {
        Product product = availableProduct();
        Account customer = new Account();
        customer.setId(7L);
        when(productRepository.findById(12L)).thenReturn(Optional.of(product));
        when(cartRepository.findByCustomer_Id(7L)).thenReturn(Optional.empty());
        when(accountRepository.getReferenceById(7L)).thenReturn(customer);
        when(cartRepository.save(any(Cart.class))).thenAnswer(invocation -> {
            Cart cart = invocation.getArgument(0);
            cart.setId(31L);
            return cart;
        });
        when(cartItemRepository.findByCart_IdAndProduct_Id(31L, 12L))
                .thenReturn(Optional.empty());
        when(cartItemRepository.findAllByCart_IdOrderByAddedAtDesc(31L))
                .thenReturn(java.util.List.of());

        var response = cartService.addItem(7L, 12L);

        assertEquals(31L, response.id());
        assertEquals(7L, response.customerId());
        assertEquals(0, response.items().size());
        verify(cartItemRepository).save(any(CartItem.class));
    }

    @Test
    void addingExistingProductDoesNotCreateDuplicateCartItem() {
        Product product = availableProduct();
        Cart cart = new Cart();
        cart.setId(31L);
        CartItem existingItem = new CartItem();
        when(productRepository.findById(12L)).thenReturn(Optional.of(product));
        when(cartRepository.findByCustomer_Id(7L)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_IdAndProduct_Id(31L, 12L))
                .thenReturn(Optional.of(existingItem));
        when(cartItemRepository.findAllByCart_IdOrderByAddedAtDesc(31L))
                .thenReturn(java.util.List.of());

        cartService.addItem(7L, 12L);

        verify(cartItemRepository, never()).save(any(CartItem.class));
    }

    @Test
    void addItemRejectsProductsThatAreNotForSale() {
        Product product = availableProduct();
        product.setSellingStatus(ProductStatus.STOPPED);
        when(productRepository.findById(12L)).thenReturn(Optional.of(product));

        assertThrows(IllegalStateException.class, () -> cartService.addItem(7L, 12L));
        verify(cartRepository, never()).save(any(Cart.class));
    }

    @Test
    void addItemRejectsUnknownProducts() {
        when(productRepository.findById(12L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> cartService.addItem(7L, 12L));
    }

    private Product availableProduct() {
        Product product = new Product();
        product.setModerationStatus(ModerationStatus.APPROVED);
        product.setSellingStatus(ProductStatus.ON_SALE);
        return product;
    }
}
