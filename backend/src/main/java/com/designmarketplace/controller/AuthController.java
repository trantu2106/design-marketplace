package com.designmarketplace.controller;

import com.designmarketplace.dto.account.AccountResponse;
import com.designmarketplace.dto.account.AccountProfileUpdateRequest;
import com.designmarketplace.dto.auth.AuthResponse;
import com.designmarketplace.dto.auth.LoginRequest;
import com.designmarketplace.dto.auth.RegisterRequest;
import com.designmarketplace.security.AccountPrincipal;
import com.designmarketplace.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {
        "${app.frontend-url:http://localhost:5173}",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174"
})
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<AccountResponse> getCurrentAccount(
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        return ResponseEntity.ok(authService.getCurrentAccount(principal.getUsername()));
    }

    @PutMapping("/me")
    public ResponseEntity<AuthResponse> updateCurrentAccount(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody AccountProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(authService.updateCurrentAccount(principal.getUsername(), request));
    }
}
