package com.designmarketplace.service;

import com.designmarketplace.dto.order.OrderLineResponse;
import com.designmarketplace.dto.order.OrderRequest;
import com.designmarketplace.dto.order.OrderResponse;
import com.designmarketplace.dto.order.EmployeeOrderResponse;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Cart;
import com.designmarketplace.entity.CartItem;
import com.designmarketplace.entity.Order;
import com.designmarketplace.entity.OrderItem;
import com.designmarketplace.entity.Payment;
import com.designmarketplace.enums.ModerationStatus;
import com.designmarketplace.enums.ProductStatus;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.CartItemRepository;
import com.designmarketplace.repository.CartRepository;
import com.designmarketplace.repository.OrderItemRepository;
import com.designmarketplace.repository.OrderRepository;
import com.designmarketplace.repository.PaymentRepository;
import com.designmarketplace.repository.ProductAssetRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class OrderService {
    private static final String PENDING_PAYMENT = "PENDING_PAYMENT";
    private static final String PAID = "PAID";
    private static final String CANCELLED = "CANCELLED";
    private static final Set<String> ORDER_STATUSES = Set.of(PENDING_PAYMENT, PAID, CANCELLED);

    private final AccountRepository accountRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentRepository paymentRepository;
    private final ProductAssetRepository productAssetRepository;

    public OrderService(
            AccountRepository accountRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            PaymentRepository paymentRepository,
            ProductAssetRepository productAssetRepository
    ) {
        this.accountRepository = accountRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.paymentRepository = paymentRepository;
        this.productAssetRepository = productAssetRepository;
    }

    @Transactional
    public OrderResponse createOrder(Long customerId, OrderRequest request) {
        List<Long> productIds = request.productIds().stream().distinct().toList();
        if (productIds.size() != request.productIds().size()) {
            throw new IllegalArgumentException("Đơn hàng không được chứa sản phẩm trùng lặp");
        }

        Cart cart = cartRepository.findByCustomer_Id(customerId)
                .orElseThrow(() -> new IllegalStateException("Giỏ hàng đang trống"));
        List<CartItem> cartItems = cartItemRepository.findAllByCart_IdAndProduct_IdIn(
                cart.getId(),
                productIds
        );
        if (cartItems.size() != productIds.size()) {
            throw new IllegalArgumentException("Một hoặc nhiều sản phẩm không còn trong giỏ hàng");
        }

        BigDecimal total = BigDecimal.ZERO;
        for (CartItem cartItem : cartItems) {
            var product = cartItem.getProduct();
            if (product.getModerationStatus() != ModerationStatus.APPROVED
                    || product.getSellingStatus() != ProductStatus.ON_SALE) {
                throw new IllegalStateException(
                        "Sản phẩm \"" + product.getName() + "\" hiện không thể đặt hàng"
                );
            }
            if (product.getPrice() == null || product.getPrice().signum() < 0) {
                throw new IllegalStateException("Giá sản phẩm không hợp lệ");
            }
            total = total.add(product.getPrice());
        }

        Account customer = accountRepository.getReferenceById(customerId);
        Order order = new Order();
        order.setOrderCode("DM-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16)
                .toUpperCase(Locale.ROOT));
        order.setCustomer(customer);
        order.setTotalAmount(total);
        order.setStatus(PENDING_PAYMENT);
        Order savedOrder = orderRepository.saveAndFlush(order);

        List<OrderItem> orderItems = cartItems.stream().map(cartItem -> {
            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setProduct(cartItem.getProduct());
            orderItem.setProductName(cartItem.getProduct().getName());
            orderItem.setUnitPrice(cartItem.getProduct().getPrice());
            return orderItem;
        }).toList();
        orderItemRepository.saveAll(orderItems);
        cartItemRepository.deleteAll(cartItems);

        return toResponse(savedOrder);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getCustomerOrders(Long customerId, Pageable pageable) {
        return getCustomerOrders(customerId, null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getCustomerOrders(Long customerId, String status, Pageable pageable) {
        return orderRepository.findCustomerOrders(customerId, status, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public OrderResponse getCustomerOrder(Long customerId, Long orderId) {
        Order order = orderRepository.findCustomerOrder(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        return toResponse(order);
    }

    @Transactional
    public OrderResponse cancelCustomerOrder(Long customerId, Long orderId) {
        Order order = orderRepository.findCustomerOrder(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (!PENDING_PAYMENT.equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Chỉ có thể hủy đơn hàng đang chờ thanh toán");
        }
        order.setStatus(CANCELLED);
        return toResponse(orderRepository.saveAndFlush(order));
    }

    @Transactional
    public OrderResponse payCustomerOrderDemo(Long customerId, Long orderId) {
        Order order = orderRepository.findCustomerOrderForUpdate(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (PAID.equalsIgnoreCase(order.getStatus())
                && paymentRepository.existsByOrder_IdAndStatusIgnoreCase(orderId, "SUCCESS")) {
            return toResponse(order);
        }
        if (!PENDING_PAYMENT.equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Chỉ có thể thanh toán đơn đang chờ thanh toán");
        }

        LocalDateTime paidAt = LocalDateTime.now();
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(order.getTotalAmount());
        payment.setMethod("DEMO");
        payment.setStatus("SUCCESS");
        payment.setTransactionCode("DEMO-" + UUID.randomUUID().toString()
                .replace("-", "").substring(0, 20).toUpperCase(Locale.ROOT));
        payment.setPaidAt(paidAt);
        paymentRepository.saveAndFlush(payment);

        order.setStatus(PAID);
        order.setPaidAt(paidAt);
        return toResponse(orderRepository.saveAndFlush(order));
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getAdminOrders(String keyword, String status, Pageable pageable) {
        return getAdminOrders(keyword, status, null, null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getAdminOrders(String keyword, String status, java.time.LocalDate from,
                                               java.time.LocalDate to, Pageable pageable) {
        String normalizedKeyword = normalizeOptional(keyword);
        String normalizedStatus = normalizeOptional(status);
        if (normalizedStatus != null) {
            normalizedStatus = normalizedStatus.toUpperCase(Locale.ROOT);
            if (!ORDER_STATUSES.contains(normalizedStatus)) {
                throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ");
            }
        }
        return orderRepository.searchForAdmin(normalizedKeyword, normalizedStatus,
                from == null ? null : from.atStartOfDay(),
                to == null ? null : to.plusDays(1).atStartOfDay(), pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<EmployeeOrderResponse> getEmployeeOrders(Long employeeId, Pageable pageable) {
        return orderItemRepository.findEmployeeOrderItems(employeeId, pageable)
                .map(this::toEmployeeOrderResponse);
    }

    private EmployeeOrderResponse toEmployeeOrderResponse(OrderItem item) {
        Order order = item.getOrder();
        Account customer = order.getCustomer();
        String customerName = customer.getFullName() == null || customer.getFullName().isBlank()
                ? customer.getUsername()
                : customer.getFullName();
        String productName = item.getProductName() == null
                ? item.getProduct().getName()
                : item.getProductName();
        return new EmployeeOrderResponse(
                item.getId(),
                order.getId(),
                order.getOrderCode(),
                customerName,
                item.getProductId(),
                productName,
                item.getUnitPrice(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getPaidAt()
        );
    }

    private OrderResponse toResponse(Order order) {
        List<OrderLineResponse> items = orderItemRepository
                .findAllByOrder_IdOrderByIdAsc(order.getId())
                .stream()
                .map(item -> new OrderLineResponse(
                        item.getId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getUnitPrice(),
                        productAssetRepository.existsByProduct_IdAndAssetType(
                                item.getProductId(),
                                com.designmarketplace.entity.ProductAsset.ASSET_TYPE_SOURCE
                        )
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderCode(),
                order.getCustomerId(),
                order.getCustomer().getFullName(),
                order.getCustomer().getEmail(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getPaidAt(),
                items
        );
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
