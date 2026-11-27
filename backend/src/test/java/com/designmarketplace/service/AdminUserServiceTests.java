package com.designmarketplace.service;

import com.designmarketplace.entity.Account;
import com.designmarketplace.entity.Role;
import com.designmarketplace.repository.AccountRepository;
import com.designmarketplace.repository.RoleRepository;
import com.designmarketplace.dto.account.AdminUserUpdateRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@Transactional
class AdminUserServiceTests {
    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private AdminUserService adminUserService;

    @Test
    void searchesByPhoneAndIncludesRoleName() {
        Account account = new Account();
        account.setUsername("admin-user-search-test");
        account.setPassword("not-used-by-this-test");
        account.setFullName("Marketplace User");
        account.setEmail("admin-user-search@example.com");
        account.setPhone("0912345678");
        account.setStatus("ACTIVE");
        account.setRole(getOrCreateRole("CUSTOMER"));
        accountRepository.saveAndFlush(account);

        var users = adminUserService.getUsers(
                "0912345678",
                PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        assertEquals(1, users.getTotalElements());
        assertEquals("0912345678", users.getContent().get(0).phone());
        assertEquals("Marketplace User", users.getContent().get(0).fullName());
        assertEquals("CUSTOMER", users.getContent().get(0).roleName());
    }

    @Test
    void editsProfileAndLocksAndUnlocksAccount() {
        Account account = createAccount("admin-user-management-test", "CUSTOMER");

        var updated = adminUserService.updateUser(
                account.getId(),
                new AdminUserUpdateRequest(
                        "Updated Name",
                        "updated-admin-user@example.com",
                        "0987654321",
                        "New address",
                        "female",
                        null
                )
        );

        assertEquals("Updated Name", updated.fullName());
        assertEquals("FEMALE", updated.gender());
        assertEquals("CUSTOMER", updated.roleName());

        var locked = adminUserService.lockUser(account.getId(), -1L);
        assertEquals("LOCKED", locked.status());
        var unlocked = adminUserService.unlockUser(account.getId());
        assertEquals("ACTIVE", unlocked.status());
    }

    @Test
    void preventsLockingCurrentAndLastAdminAccounts() {
        Account admin = createAccount("admin-user-last-admin-test", "ADMIN");

        assertThrows(IllegalStateException.class,
                () -> adminUserService.lockUser(admin.getId(), admin.getId()));
        assertThrows(IllegalStateException.class,
                () -> adminUserService.lockUser(admin.getId(), -1L));
    }

    private Account createAccount(String username, String roleName) {
        Account account = new Account();
        account.setUsername(username);
        account.setPassword("not-used-by-this-test");
        account.setStatus("ACTIVE");
        account.setRole(getOrCreateRole(roleName));
        return accountRepository.saveAndFlush(account);
    }

    private Role getOrCreateRole(String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.saveAndFlush(role);
        });
    }
}
