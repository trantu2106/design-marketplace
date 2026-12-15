package com.designmarketplace.service;

import com.designmarketplace.dto.review.ReviewRequest;
import com.designmarketplace.dto.review.ReviewResponse;
import com.designmarketplace.dto.review.EmployeeReviewResponse;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Product;
import com.designmarketplace.entity.Review;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.OrderItemRepository;
import com.designmarketplace.repository.ProductRepository;
import com.designmarketplace.repository.ReviewRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final AccountRepository accountRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            AccountRepository accountRepository,
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.accountRepository = accountRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getProductReviews(Long productId, Pageable pageable) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm");
        }
        return reviewRepository.findAllByProduct_IdOrderByCreatedAtDesc(productId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ReviewResponse getMyReview(Long customerId, Long productId) {
        return reviewRepository.findByCustomer_IdAndProduct_Id(customerId, productId)
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public Page<EmployeeReviewResponse> getEmployeeReviews(Long employeeId, Pageable pageable) {
        return reviewRepository.findEmployeeReviews(employeeId, pageable);
    }

    @Transactional
    public ReviewResponse upsertReview(Long customerId, Long productId, ReviewRequest request) {
        if (!orderItemRepository.existsPaidOrderForProductAndCustomer(productId, customerId)) {
            throw new IllegalStateException("Chỉ người đã thanh toán và mua sản phẩm mới được đánh giá");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        Account customer = accountRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));

        Review review = reviewRepository.findByCustomer_IdAndProduct_Id(customerId, productId)
                .orElseGet(Review::new);
        review.setCustomer(customer);
        review.setProduct(product);
        review.setRating(request.rating());
        review.setComment(request.comment() == null ? null : request.comment().trim());

        return toResponse(reviewRepository.saveAndFlush(review));
    }

    private ReviewResponse toResponse(Review review) {
        Account customer = review.getCustomer();
        String customerName = customer == null
                ? "Người mua"
                : (customer.getFullName() != null && !customer.getFullName().isBlank()
                    ? customer.getFullName()
                    : customer.getUsername());
        return new ReviewResponse(
                review.getId(),
                review.getCustomerId(),
                customerName,
                review.getProductId(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                review.getUpdatedAt()
        );
    }

}
