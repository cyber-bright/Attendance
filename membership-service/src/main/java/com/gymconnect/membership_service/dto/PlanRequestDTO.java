package com.gymconnect.membership_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

// Matches what the app's PlanInput actually sends: { name, price, period, perks }.
// There's no durationDays or description field on the frontend form — durationDays
// is derived server-side from period, and description isn't collected yet.
@Data
public class PlanRequestDTO {

    // Matches membership_schema.plans.name VARCHAR(100)
    @NotBlank(message = "Plan name is required")
    @Size(max = 100, message = "Plan name must be 100 characters or fewer")
    private String name;

    private String description;

    @DecimalMin(value = "0.0", inclusive = false, message = "Price must be greater than 0")
    private BigDecimal price;

    // "month" | "year" — validated here too (not just normalized silently) so a
    // typo'd value surfaces as a clean 400 instead of quietly becoming "month".
    @Pattern(regexp = "(?i)month|year", message = "Period must be 'month' or 'year'")
    private String period;

    private List<String> perks;
    private Boolean isActive;
}