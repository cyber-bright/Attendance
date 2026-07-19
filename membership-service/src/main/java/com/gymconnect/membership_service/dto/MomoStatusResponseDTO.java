package com.gymconnect.membership_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.UUID;

@Data
@AllArgsConstructor
public class MomoStatusResponseDTO {
    private String referenceId;
    private String status; // "PENDING" | "SUCCESS" | "FAILED" (mapped from MTN's PaymentStatus enum)
    private UUID subscriptionId;
    private String reason; // MTN's raw error code, only set when status is FAILED — the RN app maps this to a human-readable message
}
