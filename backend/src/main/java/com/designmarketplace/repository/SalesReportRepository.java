package com.designmarketplace.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public class SalesReportRepository {
    private final JdbcClient jdbc;

    public SalesReportRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record Day(LocalDate date, long orders, long paid, long pending, long cancelled, BigDecimal revenue) {}
    public record Bestseller(Long id, String name, long sold) {}
    public record Report(List<Day> days, List<Bestseller> top, long productsSold, long totalUsers) {}

    // Group by the order date. A paid order contributes its total exactly once.
    public Report report(LocalDate from, LocalDate to) {
        var start = from.atStartOfDay();
        var end = to.plusDays(1).atStartOfDay();
        var days = jdbc.sql("""
                SELECT CAST(created_at AS DATE), COUNT(*),
                    SUM(CASE WHEN status='PAID' THEN 1 ELSE 0 END),
                    SUM(CASE WHEN status='PENDING_PAYMENT' THEN 1 ELSE 0 END),
                    SUM(CASE WHEN status='CANCELLED' THEN 1 ELSE 0 END),
                    SUM(CASE WHEN status='PAID' THEN total_amount ELSE 0 END)
                FROM orders WHERE created_at >= ? AND created_at < ?
                GROUP BY CAST(created_at AS DATE) ORDER BY CAST(created_at AS DATE)
                """).params(start, end).query((rs, row) -> new Day(rs.getDate(1).toLocalDate(),
                        rs.getLong(2), rs.getLong(3), rs.getLong(4), rs.getLong(5), rs.getBigDecimal(6))).list();
        String soldItems = """
                FROM order_items i JOIN orders o ON o.id = i.order_id
                WHERE o.status='PAID' AND o.created_at >= ? AND o.created_at < ?
                """;
        var top = jdbc.sql("SELECT i.product_id, MAX(i.product_name), COUNT(*) " + soldItems +
                " GROUP BY i.product_id ORDER BY COUNT(*) DESC, i.product_id LIMIT 5")
                .params(start, end).query((rs, row) -> new Bestseller(rs.getLong(1), rs.getString(2), rs.getLong(3))).list();
        long sold = jdbc.sql("SELECT COUNT(*) " + soldItems).params(start, end).query(Long.class).single();
        long users = jdbc.sql("SELECT COUNT(*) FROM accounts").query(Long.class).single();
        return new Report(days, top, sold, users);
    }
}
