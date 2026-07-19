package com.gymconnect.membership_service.momo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

// MTN's POST /collection/token/ response shape. MTN's JSON uses snake_case;
// mapped explicitly here rather than naming the Java fields to match, so the
// rest of this codebase's camelCase convention stays consistent.
@JsonIgnoreProperties(ignoreUnknown = true)
public record MomoTokenResponse(
        @JsonProperty("access_token") String accessToken,
        @JsonProperty("token_type") String tokenType,
        @JsonProperty("expires_in") long expiresInSeconds
) {
}
