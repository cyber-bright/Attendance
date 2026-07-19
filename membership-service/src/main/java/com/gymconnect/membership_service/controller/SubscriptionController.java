package com.gymconnect.membership_service.controller;

import com.gymconnect.membership_service.dto.QueuePlanRequestDTO;
import com.gymconnect.membership_service.dto.SubscriptionRequestDTO;
import com.gymconnect.membership_service.dto.SubscriptionResponseDTO;
import com.gymconnect.membership_service.security.JwtUtil;
import com.gymconnect.membership_service.service.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final JwtUtil jwtUtil;

    @PostMapping("/api/subscriptions")
    public ResponseEntity<SubscriptionResponseDTO> createSubscription(
            @Valid @RequestBody SubscriptionRequestDTO request,
            Authentication authentication,
            @RequestHeader("Authorization") String authHeader
    ) {
        UUID memberId = UUID.fromString(authentication.getName());
        String memberName = jwtUtil.extractFullName(authHeader.substring(7));
        SubscriptionResponseDTO response = subscriptionService.createSubscription(memberId, memberName, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // The app's own subscriptions list — resolves "me" from the JWT rather than
    // trusting a memberId path param.
    @GetMapping("/api/subscriptions/me")
    public List<SubscriptionResponseDTO> getMySubscriptions(Authentication authentication) {
        UUID memberId = UUID.fromString(authentication.getName());
        return subscriptionService.getSubscriptionsByMember(memberId);
    }

    // GET /api/subscriptions/member/{memberId} (any authenticated user, any id)
    // used to exist here with no ownership check at all — a plain IDOR letting
    // any logged-in account read anyone else's subscription history. Nothing in
    // the app actually calls it (the frontend only ever uses /me above), so it's
    // removed rather than patched to "only when memberId == caller", which would
    // just be a slower way of expressing the same thing /me already does.

    @GetMapping("/api/gyms/{gymId}/subscribers")
    public List<SubscriptionResponseDTO> getGymSubscribers(@PathVariable UUID gymId, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        return subscriptionService.getSubscriptionsByGym(gymId, requesterId);
    }

    // "Queue for later" — member already has an active plan at this gym and
    // doesn't want to pay again right now; this plan takes over automatically
    // (well, "automatically" meaning the app prompts them to pay — MoMo has no
    // silent auto-charge) once the current one expires.
    @PostMapping("/api/gyms/{gymId}/subscriptions/queue-plan")
    public ResponseEntity<Void> queuePlan(
            @PathVariable UUID gymId,
            @Valid @RequestBody QueuePlanRequestDTO request,
            Authentication authentication
    ) {
        UUID memberId = UUID.fromString(authentication.getName());
        subscriptionService.queuePlan(memberId, gymId, request.getPlanId());
        return ResponseEntity.noContent().build();
    }
}
