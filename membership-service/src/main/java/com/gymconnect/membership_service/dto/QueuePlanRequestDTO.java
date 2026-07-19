package com.gymconnect.membership_service.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class QueuePlanRequestDTO {
    @NotNull(message = "planId is required")
    private UUID planId;
}
