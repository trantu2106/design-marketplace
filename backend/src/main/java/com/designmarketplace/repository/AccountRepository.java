package com.designmarketplace.repository;

import com.designmarketplace.entity.Account;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {
    @EntityGraph(attributePaths = "role")
    @Query("""
            SELECT account FROM Account account
            WHERE (:role IS NULL OR account.role.name = :role)
                AND (:status IS NULL OR account.status = :status)
                AND (:keyword IS NULL
                OR LOWER(account.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(account.fullName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(account.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(account.phone, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Account> searchForAdmin(@Param("keyword") String keyword, @Param("role") String role,
                                 @Param("status") String status, Pageable pageable);

    @EntityGraph(attributePaths = "role")
    Optional<Account> findWithRoleById(Long id);

    @Query("""
            SELECT COUNT(account) FROM Account account
            WHERE UPPER(account.role.name) = 'ADMIN'
                AND UPPER(COALESCE(account.status, '')) NOT IN ('LOCKED', 'DISABLED')
            """)
    long countUsableAdminAccounts();

    @EntityGraph(attributePaths = "role")
    Optional<Account> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByUsernameAndIdNot(String username, Long id);
    boolean existsByEmail(String email);
    boolean existsByEmailAndIdNot(String email, Long id);
}
