package com.gymconnect.membership_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "subscriptions", schema = "membership_schema")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Subscription {

    @Id
    @GeneratedValue
    private UUID id;

    private UUID memberId;

    // Denormalized from the JWT at subscribe time so the owner's subscribers
    // list can render a name without a cross-service call back to auth-service
    // for every row.
    private String memberName;

    private UUID planId;

    private UUID gymId;

    @Enumerated(EnumType.STRING)
    private SubscriptionStatus status;

    private LocalDate startDate;

    private LocalDate endDate;

    // Set while this row is ACTIVE, by the member choosing "queue for later"
    // over paying immediately. Stays put as the row flips ACTIVE -> EXPIRED —
    // that transition is exactly how the app detects a queued plan is now due
    // (see SubscriptionServiceImpl.getSubscriptionsByMember's expiry sweep).
    private UUID queuedPlanId;

    private LocalDateTime createdAt;
}