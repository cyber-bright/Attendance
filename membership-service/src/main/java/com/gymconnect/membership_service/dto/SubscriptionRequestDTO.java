package com.gymconnect.membership_service.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

// Matches what the app actually sends: apiSubscribe(gymId, planId) posts
// { gymId, planId }. memberId is never trusted from the client — it's read
// off the caller's JWT in the controller instead. gymId is accepted for
// backward compatibility with the existing frontend call shape but is only
// used as a consistency check against the plan's real gym — see
// SubscriptionServiceImpl.createSubscription.
@Data
public class SubscriptionRequestDTO {
    @NotNull(message = "planId is required")
    private UUID planId;
    private UUID gymId;
}