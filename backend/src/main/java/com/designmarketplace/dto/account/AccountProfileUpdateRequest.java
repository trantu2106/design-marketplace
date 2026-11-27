package com.designmarketplace.dto.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AccountProfileUpdateRequest(
        @NotBlank(message = "Tên đăng nhập không được để trống")
        @Size(min = 3, max = 50, message = "Tên đăng nhập phải từ 3 đến 50 ký tự")
        String username,

        @Email(message = "Email không hợp lệ")
        String email,

        @Size(max = 20, message = "Số điện thoại không được vượt quá 20 ký tự")
        String phone,

        @Size(max = 100, message = "Họ tên không được vượt quá 100 ký tự")
        String fullName,

        @Pattern(regexp = "MALE|FEMALE|OTHER", message = "Giới tính không hợp lệ")
        String gender,

        @PastOrPresent(message = "Ngày sinh không thể ở tương lai")
        LocalDate dateOfBirth
) {
}
