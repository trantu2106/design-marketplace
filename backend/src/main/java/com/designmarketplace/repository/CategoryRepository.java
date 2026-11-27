package com.designmarketplace.repository;
import java.util.Optional;
import java.util.List;
import com.designmarketplace.enums.CategoryStatus;

import com.designmarketplace.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository 
public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findByName(String name);

    boolean existsByName(String name);

    List<Category> findByStatus(CategoryStatus status);

    List<Category> findByNameContainingIgnoreCase(String keyword);

    @Query("""
        SELECT c FROM Category c
        WHERE (:keyword IS NULL
               OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
        AND (:status IS NULL OR c.status = :status)
        """)
    Page<Category> searchCategories(@Param("keyword") String keyword, @Param("status") CategoryStatus status, Pageable pageable);
}
