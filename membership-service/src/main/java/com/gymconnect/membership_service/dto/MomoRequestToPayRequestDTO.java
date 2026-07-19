package com.gymconnect.membership_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

// No amount field on purpose — the amount is always derived server-side from
// the plan's real price (see MomoPaymentService), never trusted from the
// client, for the same reason gymId isn't trusted on the plain subscribe flow.
@Data
public class MomoRequestToPayRequestDTO {
    @NotNull(message = "planId is required")
    private UUID planId;

    @NotBlank(message = "A MoMo phone number is required")
    private String phone;
}
