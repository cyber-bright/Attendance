package com.gymconnect.membership_service.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

// Field names here match the app's Subscription type exactly (userId/userName/
// startedOn, not memberId/memberName/startDate) since that's what the JSON
// response actually needs to look like on the wire.
@Data
@Builder
public class SubscriptionResponseDTO {

    private UUID id;
    private UUID userId;
    private String userName;
    private UUID planId;
    private UUID gymId;
    private String status;
    private LocalDate startedOn;
    private LocalDate endDate;
    // Non-null only once a member has chosen "queue for later" against this
    // row. The RN app treats a non-null value here on a 'cancelled' (i.e.
    // expired) row as "this queued plan is now due — prompt to pay."
    private UUID queuedPlanId;
    private LocalDateTime createdAt;
}