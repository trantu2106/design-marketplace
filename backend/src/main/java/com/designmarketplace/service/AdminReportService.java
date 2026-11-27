package com.designmarketplace.service;

import com.designmarketplace.dto.report.AdminReportResponse;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.OrderItemRepository;
import com.designmarketplace.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class AdminReportService {
    private final AccountRepository accountRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;

    public AdminReportService(
            AccountRepository accountRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository
    ) {
        this.accountRepository = accountRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public AdminReportResponse getSummary() {
        BigDecimal paidRevenue = orderRepository.sumPaidRevenue();
        return new AdminReportResponse(
                paidRevenue == null ? BigDecimal.ZERO : paidRevenue,
                orderRepository.count(),
                orderRepository.countByStatusIgnoreCase("PENDING_PAYMENT"),
                orderRepository.countByStatusIgnoreCase("PAID"),
                orderRepository.countByStatusIgnoreCase("CANCELLED"),
                accountRepository.count(),
                orderItemRepository.countSoldItems()
        );
    }
}
