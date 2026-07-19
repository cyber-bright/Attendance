package com.gymconnect.auth_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    // Matches auth_schema.users.full_name VARCHAR(100) — ddl-auto=validate won't
    // catch an oversized value at the DB layer with a clean error, so it's enforced here.
    @NotBlank(message = "Full name is required")
    @Size(max = 100, message = "Full name must be 100 characters or fewer")
    private String fullName;

    // Matches auth_schema.users.email VARCHAR(150)
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 150, message = "Email must be 150 characters or fewer")
    private String email;

    // BCrypt silently truncates/ignores input past 72 bytes, so cap here rather
    // than let a long password quietly lose its tail.
    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
    private String password;

    @NotBlank(message = "Role is required")
    @Pattern(regexp = "(?i)owner|member", message = "Role must be OWNER or MEMBER")
    private String role;
}