package com.gymconnect.membership_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "payments", schema = "membership_schema")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {

    @Id
    @GeneratedValue
    private UUID id;

    private UUID memberId;

    private UUID planId;

    private UUID gymId;

    // Nullable — only set by the MoMo flow, which needs to unambiguously find
    // the exact subscription attempt a given transactionRef/referenceId is
    // paying for (the instant-approve flow never needed this since it never
    // has more than one payment "in flight" per subscription).
    private UUID subscriptionId;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private PaymentStatus status;

    private String transactionRef;

    private LocalDateTime createdAt;
}