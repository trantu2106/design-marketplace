package com.designmarketplace.service;

import com.designmarketplace.dto.account.AccountResponse;
import com.designmarketplace.dto.account.AccountProfileUpdateRequest;
import com.designmarketplace.dto.auth.AuthResponse;
import com.designmarketplace.dto.auth.LoginRequest;
import com.designmarketplace.dto.auth.RegisterRequest;
import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Role;
import com.designmarketplace.exception.DuplicateResourceException;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.RoleRepository;
import com.designmarketplace.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final AccountRepository accountRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(AccountRepository accountRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService) {
        this.accountRepository = accountRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (accountRepository.existsByUsername(request.username().trim())) {
            throw new DuplicateResourceException("Tên đăng nhập đã tồn tại");
        }
        if (request.email() != null
                && !request.email().isBlank()
                && accountRepository.existsByEmail(request.email().trim())) {
            throw new DuplicateResourceException("Email đã tồn tại");
        }

        Role customerRole = roleRepository.findByName("CUSTOMER")
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vai trò CUSTOMER"));

        Account account = new Account();
        account.setUsername(request.username().trim());
        account.setPassword(passwordEncoder.encode(request.password()));
        account.setEmail(normalizeOptional(request.email()));
        account.setPhone(normalizeOptional(request.phone()));
        account.setFullName(normalizeOptional(request.fullName()));
        account.setStatus("ACTIVE");
        account.setRole(customerRole);

        Account saved = accountRepository.save(account);
        String token = jwtService.generateToken(saved.getUsername());
        return new AuthResponse(token, "Bearer", mapAccount(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.username().trim(),
                        request.password()
                )
        );

        Account account = accountRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        String token = jwtService.generateToken(account.getUsername());
        return new AuthResponse(token, "Bearer", mapAccount(account));
    }

    @Transactional(readOnly = true)
    public AccountResponse getCurrentAccount(String username) {
        Account account = accountRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        return mapAccount(account);
    }

    @Transactional
    public AuthResponse updateCurrentAccount(String currentUsername, AccountProfileUpdateRequest request) {
        Account account = accountRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        String requestedUsername = request.username().trim();

        if (!requestedUsername.equals(account.getUsername())) {
            if (account.isUsernameChanged()) {
                throw new IllegalStateException("Tên đăng nhập chỉ được thay đổi một lần");
            }
            if (accountRepository.existsByUsernameAndIdNot(requestedUsername, account.getId())) {
                throw new DuplicateResourceException("Tên đăng nhập đã tồn tại");
            }
            account.setUsername(requestedUsername);
            account.setUsernameChanged(true);
        }

        String email = normalizeOptional(request.email());
        if (email != null
                && accountRepository.existsByEmailAndIdNot(email, account.getId())) {
            throw new DuplicateResourceException("Email đã tồn tại");
        }

        account.setEmail(email);
        account.setPhone(normalizeOptional(request.phone()));
        account.setFullName(normalizeOptional(request.fullName()));
        account.setGender(normalizeOptional(request.gender()));
        account.setDateOfBirth(request.dateOfBirth());

        Account saved = accountRepository.save(account);
        String token = jwtService.generateToken(saved.getUsername());
        return new AuthResponse(token, "Bearer", mapAccount(saved));
    }

    private AccountResponse mapAccount(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getUsername(),
                account.getEmail(),
                account.getPhone(),
                account.getFullName(),
                account.getAvatarUrl(),
                account.getAddress(),
                account.getDateOfBirth(),
                account.getGender(),
                !account.isUsernameChanged(),
                account.getRole() == null ? null : account.getRole().getId(),
                account.getRole() == null ? null : account.getRole().getName(),
                account.getStatus(),
                account.getCreatedAt(),
                account.getUpdatedAt()
        );
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
