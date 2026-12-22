package com.designmarketplace.service;

import com.designmarketplace.dto.account.AdminUserResponse;
import com.designmarketplace.dto.account.AdminUserDetailResponse;
import com.designmarketplace.dto.account.AdminUserUpdateRequest;
import com.designmarketplace.entity.Account;
import com.designmarketplace.exception.DuplicateResourceException;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

@Service
public class AdminUserService {
    private static final Set<String> ALLOWED_GENDERS = Set.of("MALE", "FEMALE", "OTHER");
    private final AccountRepository accountRepository;

    public AdminUserService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> getUsers(String keyword, Pageable pageable) {
        return getUsers(keyword, null, null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> getUsers(String keyword, String role, String status, Pageable pageable) {
        String normalizedKeyword = keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();
        return accountRepository.searchForAdmin(normalizedKeyword, role, status, pageable)
                .map(account -> new AdminUserResponse(
                        account.getId(),
                        account.getUsername(),
                        account.getFullName(),
                        account.getEmail(),
                        account.getPhone(),
                        account.getRole() == null ? null : account.getRole().getName(),
                        account.getStatus(),
                        account.getCreatedAt()
                ));
    }

    @Transactional(readOnly = true)
    public AdminUserDetailResponse getUser(Long id) {
        return toDetail(findUser(id));
    }

    @Transactional
    public AdminUserDetailResponse updateUser(Long id, AdminUserUpdateRequest request) {
        Account account = findUser(id);
        String email = normalizeOptional(request.email());
        if (email != null && accountRepository.existsByEmailAndIdNot(email, id)) {
            throw new DuplicateResourceException("Email đã tồn tại");
        }

        account.setFullName(normalizeOptional(request.fullName()));
        account.setEmail(email);
        account.setPhone(normalizeOptional(request.phone()));
        account.setAddress(normalizeOptional(request.address()));
        account.setGender(normalizeGender(request.gender()));
        account.setDateOfBirth(request.dateOfBirth());

        return toDetail(accountRepository.saveAndFlush(account));
    }

    @Transactional
    public AdminUserDetailResponse lockUser(Long id, Long currentAccountId) {
        if (id.equals(currentAccountId)) {
            throw new IllegalStateException("Bạn không thể khóa tài khoản đang đăng nhập");
        }

        Account account = findUser(id);
        if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
            return toDetail(account);
        }
        if ("DISABLED".equalsIgnoreCase(account.getStatus())) {
            throw new IllegalStateException("Tài khoản đã bị vô hiệu hóa");
        }
        if (isAdmin(account) && accountRepository.countUsableAdminAccounts() <= 1) {
            throw new IllegalStateException("Không thể khóa quản trị viên cuối cùng đang hoạt động");
        }

        account.setStatus("LOCKED");
        return toDetail(accountRepository.saveAndFlush(account));
    }

    @Transactional
    public AdminUserDetailResponse unlockUser(Long id) {
        Account account = findUser(id);
        if (!"LOCKED".equalsIgnoreCase(account.getStatus())) {
            throw new IllegalStateException("Tài khoản này không ở trạng thái bị khóa");
        }

        account.setStatus("ACTIVE");
        return toDetail(accountRepository.saveAndFlush(account));
    }

    private Account findUser(Long id) {
        return accountRepository.findWithRoleById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
    }

    private AdminUserDetailResponse toDetail(Account account) {
        return new AdminUserDetailResponse(
                account.getId(),
                account.getUsername(),
                account.getFullName(),
                account.getEmail(),
                account.getPhone(),
                account.getAddress(),
                account.getDateOfBirth(),
                account.getGender(),
                account.getRole() == null ? null : account.getRole().getName(),
                account.getStatus(),
                account.getCreatedAt(),
                account.getUpdatedAt()
        );
    }

    private boolean isAdmin(Account account) {
        return account.getRole() != null
                && "ADMIN".equalsIgnoreCase(account.getRole().getName());
    }

    private String normalizeGender(String gender) {
        String normalized = normalizeOptional(gender);
        if (normalized == null) {
            return null;
        }

        normalized = normalized.toUpperCase(Locale.ROOT);
        if (!ALLOWED_GENDERS.contains(normalized)) {
            throw new IllegalArgumentException("Giới tính không hợp lệ");
        }
        return normalized;
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
