package com.gymconnect.membership_service.dto;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class PlanResponseDTO {
    private UUID id;
    private UUID gymId;
    private String name;
    private String description;
    private BigDecimal price;
    private Integer durationDays;
    private String period;
    private List<String> perks;
    private Boolean isActive;
    private LocalDateTime createdAt;
}