package com.gymconnect.membership_service.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class PaymentResponseDTO {
    private UUID id;
    private UUID memberId;
    private UUID planId;
    private UUID gymId;
    private UUID subscriptionId;
    private BigDecimal amount;
    private String status;
    private String transactionRef;
    private LocalDateTime createdAt;
}