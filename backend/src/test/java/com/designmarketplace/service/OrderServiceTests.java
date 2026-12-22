package com.designmarketplace.service;

import com.designmarketplace.dto.order.OrderRequest;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Cart;
import com.designmarketplace.entity.CartItem;
import com.designmarketplace.entity.Category;
import com.designmarketplace.entity.Product;
import com.designmarketplace.entity.Order;
import com.designmarketplace.entity.OrderItem;
import com.designmarketplace.entity.Review;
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
import com.designmarketplace.repository.ReviewRepository;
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
    private com.designmarketplace.repository.SalesReportRepository salesReport;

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
    private ReviewRepository reviewRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private ReviewService reviewService;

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

        var today = java.time.LocalDate.now();
        var daily = salesReport.report(today, today);
        assertEquals(1, daily.days().size());
        assertEquals(1, daily.days().getFirst().orders());
        assertEquals(1, daily.days().getFirst().paid());
        assertEquals(0, daily.days().getFirst().revenue().compareTo(new BigDecimal("125000")));
        assertEquals(1, daily.productsSold());
        assertEquals(product.getId(), daily.top().getFirst().id());
        assertTrue(salesReport.report(today.minusDays(1), today.minusDays(1)).days().isEmpty());
        assertEquals(0, orderService.getCustomerOrders(customer.getId(), "CANCELLED", PageRequest.of(0, 10)).getTotalElements());
        assertEquals(0, orderService.getAdminOrders(null, null, today.minusDays(1), today.minusDays(1),
                PageRequest.of(0, 10)).getTotalElements());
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

    @Test
    void employeeManagementShowsOnlyOrdersAndReviewsForTheirProducts() {
        Account employee = new Account();
        employee.setUsername("employee-test-" + UUID.randomUUID());
        employee.setPassword("not-used-by-this-test");
        employee.setEmail("employee-test@example.com");
        employee = accountRepository.saveAndFlush(employee);

        Account otherEmployee = new Account();
        otherEmployee.setUsername("other-emp-" + UUID.randomUUID());
        otherEmployee.setPassword("not-used-by-this-test");
        otherEmployee.setEmail("other-employee-test@example.com");
        otherEmployee = accountRepository.saveAndFlush(otherEmployee);

        Account customer = new Account();
        customer.setUsername("reviewer-" + UUID.randomUUID());
        customer.setPassword("not-used-by-this-test");
        customer.setEmail("review-customer-test@example.com");
        customer.setFullName("Review Customer");
        customer = accountRepository.saveAndFlush(customer);

        Category category = new Category();
        category.setName("Employee management " + UUID.randomUUID());
        category = categoryRepository.saveAndFlush(category);

        Product employeeProduct = createApprovedProduct("Employee's product", category, employee);
        Product otherProduct = createApprovedProduct("Other employee's product", category, otherEmployee);

        Order order = new Order();
        order.setOrderCode("DM-EMPLOYEE-" + UUID.randomUUID());
        order.setCustomer(customer);
        order.setTotalAmount(new BigDecimal("200000.00"));
        order.setStatus("PAID");
        order = orderRepository.saveAndFlush(order);

        saveOrderItem(order, employeeProduct);
        saveOrderItem(order, otherProduct);

        Order latestOrder = new Order();
        latestOrder.setOrderCode("DM-LATEST-" + UUID.randomUUID());
        latestOrder.setCustomer(customer);
        latestOrder.setTotalAmount(new BigDecimal("100000.00"));
        latestOrder.setStatus("PAID");
        latestOrder = orderRepository.saveAndFlush(latestOrder);
        saveOrderItem(latestOrder, employeeProduct);

        saveReview(customer, employeeProduct, 5);
        saveReview(customer, otherProduct, 3);

        var employeeOrders = orderService.getEmployeeOrders(employee.getId(), PageRequest.of(0, 10));
        assertEquals(2, employeeOrders.getTotalElements());
        assertEquals("Employee's product", employeeOrders.getContent().get(0).productName());
        assertEquals(latestOrder.getOrderCode(), employeeOrders.getContent().get(0).orderCode());

        var employeeReviews = reviewService.getEmployeeReviews(employee.getId(), PageRequest.of(0, 10));
        assertEquals(1, employeeReviews.getTotalElements());
        assertEquals("Employee's product", employeeReviews.getContent().get(0).productName());
        assertEquals(5, employeeReviews.getContent().get(0).rating());
        assertEquals(latestOrder.getId(), employeeReviews.getContent().get(0).orderId());
    }

    private Product createApprovedProduct(String name, Category category, Account employee) {
        Product product = new Product();
        product.setName(name);
        product.setPrice(new BigDecimal("100000.00"));
        product.setCategory(category);
        product.setEmployee(employee);
        product.setModerationStatus(ModerationStatus.APPROVED);
        product.setSellingStatus(ProductStatus.ON_SALE);
        return productRepository.saveAndFlush(product);
    }

    private void saveOrderItem(Order order, Product product) {
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setProduct(product);
        item.setProductName(product.getName());
        item.setUnitPrice(product.getPrice());
        orderItemRepository.saveAndFlush(item);
    }

    private void saveReview(Account customer, Product product, int rating) {
        Review review = new Review();
        review.setCustomer(customer);
        review.setProduct(product);
        review.setRating(rating);
        review.setComment("Test review");
        reviewRepository.saveAndFlush(review);
    }
}
