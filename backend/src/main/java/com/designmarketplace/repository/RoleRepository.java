package com.designmarketplace.repository;
import com.designmarketplace.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;


public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(String name);

    List<Role> findByNameContaining(String keyword);

    List<Role> findByNameContainingIgnoreCase(String keyword);

    boolean existsByName(String name);

    long countByNameContaining(String keyword);

    List<Role> findByNameIn(List<String> names);

}
