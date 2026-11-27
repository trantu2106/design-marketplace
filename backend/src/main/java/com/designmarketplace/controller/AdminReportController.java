package com.designmarketplace.controller;

import com.designmarketplace.dto.report.AdminReportResponse;
import com.designmarketplace.service.AdminReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/reports")
@CrossOrigin(origins = "${app.frontend-url:http://localhost:5173}")
@PreAuthorize("hasRole('ADMIN')")
public class AdminReportController {
    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    @GetMapping
    public ResponseEntity<AdminReportResponse> getSummary() {
        return ResponseEntity.ok(adminReportService.getSummary());
    }
}
