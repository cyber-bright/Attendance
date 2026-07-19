package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.dto.SubscriptionRequestDTO;
import com.gymconnect.membership_service.dto.SubscriptionResponseDTO;

import java.util.List;
import java.util.UUID;

public interface SubscriptionService {

    SubscriptionResponseDTO createSubscription(UUID memberId, String memberName, SubscriptionRequestDTO request);

    List<SubscriptionResponseDTO> getSubscriptionsByMember(UUID memberId);

    // requesterId: the caller's own id, checked against the gym's real owner
    // before the subscriber list for that gym is handed back.
    List<SubscriptionResponseDTO> getSubscriptionsByGym(UUID gymId, UUID requesterId);

    // Records "pay for this plan once my current one at this gym expires."
    // Requires the member to actually have an ACTIVE subscription at gymId —
    // queuing only makes sense as an alternative to paying immediately, which
    // the app only offers when there's a current plan to defer past.
    void queuePlan(UUID memberId, UUID gymId, UUID planId);
}
