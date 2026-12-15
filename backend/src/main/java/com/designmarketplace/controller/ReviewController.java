package com.designmarketplace.controller;

import com.designmarketplace.dto.review.ReviewRequest;
import com.designmarketplace.dto.review.ReviewResponse;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {
    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/products/{productId}")
    public ResponseEntity<Page<ReviewResponse>> getProductReviews(
            @PathVariable Long productId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        return ResponseEntity.ok(reviewService.getProductReviews(productId, pageable));
    }

    @GetMapping("/products/{productId}/my")
    public ResponseEntity<ReviewResponse> getMyReview(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(reviewService.getMyReview(principal.getId(), productId));
    }

    @PostMapping("/products/{productId}")
    public ResponseEntity<ReviewResponse> upsertReview(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable Long productId,
            @Valid @RequestBody ReviewRequest request
    ) {
        return ResponseEntity.ok(reviewService.upsertReview(principal.getId(), productId, request));
    }
}
