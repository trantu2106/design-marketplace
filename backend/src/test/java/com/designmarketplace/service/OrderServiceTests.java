package com.designmarketplace.service;

import com.designmarketplace.dto.order.OrderRequest;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Cart;
import com.designmarketplace.entity.CartItem;
import com.designmarketplace.entity.Category;
import com.designmarketplace.entity.Product;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.CartItemRepository;
import com.designmarketplace.repository.CartRepository;
import com.designmarketplace.repository.CategoryRepository;
import com.designmarketplace.repository.OrderRepository;
import com.designmarketplace.repository.OrderItemRepository;
import com.designmarketplace.repository.PaymentRepository;
import com.designmarketplace.repository.ProductAssetRepository;
import com.designmarketplace.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class OrderServiceTests {
    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private CartRepository cartRepository;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductAssetRepository productAssetRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private AdminReportService adminReportService;

    @Test
    void createsPendingOrderFromCartPricesAndReportsOnlyPaidSales() {
        Account customer = new Account();
        customer.setUsername("order-test-" + UUID.randomUUID());
        customer.setPassword("not-used-by-this-test");
        customer.setEmail("order-test@example.com");
        customer.setStatus("ACTIVE");
        customer = accountRepository.saveAndFlush(customer);

        Category category = new Category();
        category.setName("Order test " + UUID.randomUUID());
        category = categoryRepository.saveAndFlush(category);

        Product product = new Product();
        product.setName("Order test design");
        product.setPrice(new BigDecimal("125000.00"));
        product.setCategory(category);
        product.setModerationStatus(ModerationStatus.APPROVED);
        product.setSellingStatus(ProductStatus.ON_SALE);
        product = productRepository.saveAndFlush(product);

        Cart cart = new Cart();
        cart.setCustomer(customer);
        cart = cartRepository.saveAndFlush(cart);

        CartItem cartItem = new CartItem();
        cartItem.setCart(cart);
        cartItem.setProduct(product);
        cartItemRepository.saveAndFlush(cartItem);

        var createdOrder = orderService.createOrder(
                customer.getId(),
                new OrderRequest(List.of(product.getId()))
        );

        assertEquals("PENDING_PAYMENT", createdOrder.status());
        assertEquals(new BigDecimal("125000.00"), createdOrder.totalAmount());
        assertEquals("Order test design", createdOrder.items().get(0).productName());
        assertEquals(0, cartItemRepository.findAllByCart_IdOrderByAddedAtDesc(cart.getId()).size());

        var pendingReport = adminReportService.getSummary();
        assertEquals(1, pendingReport.totalOrders());
        assertEquals(1, pendingReport.pendingOrders());
        assertEquals(BigDecimal.ZERO, pendingReport.paidRevenue());
        assertEquals(0, pendingReport.productsSold());
        assertFalse(orderItemRepository.existsPaidOrderForProductAndCustomer(
                product.getId(),
                customer.getId()
        ));

        var paidOrder = orderService.payCustomerOrderDemo(customer.getId(), createdOrder.id());
        assertEquals("PAID", paidOrder.status());
        assertNotNull(paidOrder.paidAt());
        assertTrue(paymentRepository.existsByOrder_IdAndStatusIgnoreCase(
                createdOrder.id(),
                "SUCCESS"
        ));
        orderService.payCustomerOrderDemo(customer.getId(), createdOrder.id());
        assertEquals(1, paymentRepository.count());

        var paidReport = adminReportService.getSummary();
        assertEquals(new BigDecimal("125000.00"), paidReport.paidRevenue());
        assertEquals(1, paidReport.paidOrders());
        assertEquals(1, paidReport.productsSold());
        assertTrue(orderItemRepository.existsPaidOrderForProductAndCustomer(
                product.getId(),
                customer.getId()
        ));
        assertFalse(productAssetRepository.existsByProduct_IdAndAssetType(
                product.getId(),
                "SOURCE"
        ));

        assertEquals(1, orderService.getCustomerOrders(
                customer.getId(),
                PageRequest.of(0, 10)
        ).getTotalElements());
        assertEquals(1, orderService.getAdminOrders(
                createdOrder.orderCode(),
                "PAID",
                PageRequest.of(0, 10)
        ).getTotalElements());
    }
}
