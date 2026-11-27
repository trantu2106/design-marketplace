package com.designmarketplace.config;

import com.designmarketplace.entity.Role;
import com.designmarketplace.repository.RoleRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements ApplicationRunner {
    private final RoleRepository roleRepository;

    public DataInitializer(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        createRoleIfMissing("CUSTOMER", "Khách hàng");
        createRoleIfMissing("EMPLOYEE", "Nhân viên");
        createRoleIfMissing("ADMIN", "Quản trị viên");
    }

    private void createRoleIfMissing(String name, String description) {
        if (roleRepository.existsByName(name)) {
            return;
        }
        Role role = new Role();
        role.setName(name);
        role.setDescription(description);
        roleRepository.save(role);
    }
}
