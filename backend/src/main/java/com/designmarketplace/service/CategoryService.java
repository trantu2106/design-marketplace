package com.designmarketplace.service;

import org.springframework.stereotype.Service;
import com.designmarketplace.entity.Category;
import com.designmarketplace.repository.CategoryRepository;
import com.designmarketplace.dto.category.CategoryResponse;
import com.designmarketplace.dto.category.CategoryRequest;
import com.designmarketplace.exception.ResourceNotFoundException;
import com.designmarketplace.exception.DuplicateResourceException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.designmarketplace.enums.CategoryStatus;


@Service
public class CategoryService {
    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public Page<CategoryResponse> getAllCategories(Pageable pageable) {
        return categoryRepository.findAll(pageable).map(this::mapToCategoryResponse);
    }

    public CategoryResponse getCategoryById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy danh mục với id: " + id));
        return mapToCategoryResponse(category);
    }

    public CategoryResponse createCategory(CategoryRequest request) {
        Category category = mapToCategory(request);
        if(categoryRepository.existsByName(category.getName())) {
            throw new DuplicateResourceException("Danh mục với tên '" + category.getName() + "' đã tồn tại.");
        }
        return mapToCategoryResponse(categoryRepository.save(category));
    }

    public CategoryResponse updateCategory(Long id, CategoryRequest updatedRequest) {
        Category existingCategory = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy danh mục với id: " + id));

        existingCategory.setName(updatedRequest.getName());
        existingCategory.setDescription(updatedRequest.getDescription());

        return mapToCategoryResponse(categoryRepository.save(existingCategory));
    }

    public void deleteCategory(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy danh mục với id: " + id);
        }
        categoryRepository.deleteById(id);
    }

    private CategoryResponse mapToCategoryResponse(Category category) {
        CategoryResponse response = new CategoryResponse();
        response.setId(category.getId());
        response.setName(category.getName());
        response.setDescription(category.getDescription());
        response.setStatus(category.getStatus());
        response.setCreatedAt(category.getCreatedAt());
        response.setUpdatedAt(category.getUpdatedAt());
        return response;
    }

    private Category mapToCategory(CategoryRequest request) {
        Category category = new Category();
        category.setName(request.getName());
        category.setDescription(request.getDescription());
        return category;
    }

    public Page<CategoryResponse> searchCategories(String keyword, CategoryStatus status, Pageable pageable) {
        String normalizedKeyword = (keyword == null || keyword.isEmpty()) ? null : keyword.toLowerCase().trim();
        return categoryRepository.searchCategories(normalizedKeyword, status, pageable)
                .map(this::mapToCategoryResponse);
    }
}
