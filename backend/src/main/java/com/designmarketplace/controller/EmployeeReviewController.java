package com.designmarketplace.controller;

import com.designmarketplace.dto.review.EmployeeReviewResponse;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.ReviewService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employee/reviews")
@PreAuthorize("hasRole('EMPLOYEE')")
public class EmployeeReviewController {
    private final ReviewService reviewService;

    public EmployeeReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public ResponseEntity<Page<EmployeeReviewResponse>> getEmployeeReviews(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        return ResponseEntity.ok(reviewService.getEmployeeReviews(principal.getId(), pageable));
    }
}
