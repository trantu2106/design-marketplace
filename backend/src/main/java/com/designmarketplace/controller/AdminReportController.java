package com.designmarketplace.controller;

import com.designmarketplace.repository.SalesReportRepository;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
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
    private final SalesReportRepository reports;
    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService, SalesReportRepository reports) {
        this.reports = reports;
        this.adminReportService = adminReportService;
    }

    @GetMapping
    public ResponseEntity<AdminReportResponse> getSummary() {
        return ResponseEntity.ok(adminReportService.getSummary());
    }

    @GetMapping("/sales")
    @Transactional(readOnly = true)
    public SalesReportRepository.Report getSales(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        if (from.isAfter(to) || to.isAfter(LocalDate.of(9999, 12, 30))) {
            throw new IllegalArgumentException("Khoảng thời gian không hợp lệ.");
        }
        return reports.report(from, to);
    }
}
