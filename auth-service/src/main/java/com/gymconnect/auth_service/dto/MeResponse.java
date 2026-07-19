package com.gymconnect.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

// Same shape as AuthResponse minus the token — returned by GET /api/auth/me,
// which authenticates via the existing Authorization header rather than
// issuing a fresh one.
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeResponse {

    private UUID id;
    private String fullName;
    private String email;
    private String role;
}
