package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.client.GymClient;
import com.gymconnect.membership_service.dto.SubscriptionRequestDTO;
import com.gymconnect.membership_service.dto.SubscriptionResponseDTO;
import com.gymconnect.membership_service.entity.Plan;
import com.gymconnect.membership_service.entity.Subscription;
import com.gymconnect.membership_service.entity.SubscriptionStatus;
import com.gymconnect.membership_service.exception.ResourceNotFoundException;
import com.gymconnect.membership_service.repository.PlanRepository;
import com.gymconnect.membership_service.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static java.util.stream.Collectors.toList;

@Service
@RequiredArgsConstructor
public class SubscriptionServiceImpl implements SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final PlanRepository planRepository;
    private final GymClient gymClient;
    private final PaymentService paymentService;

    @Override
    public SubscriptionResponseDTO createSubscription(UUID memberId, String memberName, SubscriptionRequestDTO request) {

        if (request.getPlanId() == null) {
            throw new IllegalArgumentException("planId is required");
        }

        Plan plan = planRepository.findById(request.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        if (!Boolean.TRUE.equals(plan.getIsActive())) {
            throw new IllegalArgumentException("This plan is no longer available");
        }

        // The client's gymId is advisory only, never trusted for persistence — a
        // caller could previously send a real planId alongside a *different*
        // gymId and the subscription would silently record the wrong gym. If a
        // gymId was sent, it's checked for consistency and rejected on mismatch;
        // either way, the gymId actually stored always comes from the plan itself.
        if (request.getGymId() != null && !request.getGymId().equals(plan.getGymId())) {
            throw new IllegalArgumentException("Plan does not belong to the specified gym");
        }
        UUID gymId = plan.getGymId();

        // Confirms the gym behind this plan still exists and is active — a plan
        // can't be orphaned from a deleted/deactivated gym and still be subscribed to.
        var gym = gymClient.getGym(gymId);
        if (!gym.isActive()) {
            throw new IllegalArgumentException("This gym is no longer accepting subscriptions");
        }

        LocalDate startDate = LocalDate.now();
        Integer durationDays = plan.getDurationDays() != null ? plan.getDurationDays() : 30;
        LocalDate endDate = startDate.plusDays(durationDays);

        // No payment-approval step exists in the app yet — subscribing activates
        // immediately, matching the "Subscribed ✓" feedback the UI gives right away.
        Subscription subscription = Subscription.builder()
                .memberId(memberId)
                .memberName(memberName)
                .planId(plan.getId())
                .gymId(gymId)
                .status(SubscriptionStatus.ACTIVE)
                .startDate(startDate)
                .endDate(endDate)
                .createdAt(LocalDateTime.now())
                .build();

        Subscription saved = subscriptionRepository.save(subscription);

        // Instant-approve path (no real gateway) — kept alongside the MoMo flow
        // (see MomoPaymentService) for callers that don't go through MoMo.
        paymentService.recordPayment(memberId, plan.getId(), gymId, saved.getId(), plan.getPrice());

        return mapToDTO(saved);
    }

    @Override
    public List<SubscriptionResponseDTO> getSubscriptionsByMember(UUID memberId) {
        List<Subscription> subs = subscriptionRepository.findByMemberId(memberId);

        // Lazy expiry sweep: nothing flips ACTIVE -> EXPIRED on its own (no
        // scheduled job in this app), so it happens here instead, on read.
        // Anything with a queuedPlanId survives the flip unchanged, which is
        // exactly what the frontend uses to detect "a queued plan is now due."
        LocalDate today = LocalDate.now();
        for (Subscription sub : subs) {
            if (sub.getStatus() == SubscriptionStatus.ACTIVE && sub.getEndDate().isBefore(today)) {
                sub.setStatus(SubscriptionStatus.EXPIRED);
            }
        }
        subscriptionRepository.saveAll(subs);

        return subs.stream()
                .map(this::mapToDTO)
                .collect(toList());
    }

    @Override
    public List<SubscriptionResponseDTO> getSubscriptionsByGym(UUID gymId, UUID requesterId) {
        gymClient.verifyOwnership(gymId, requesterId);
        return subscriptionRepository.findByGymId(gymId)
                .stream()
                .map(this::mapToDTO)
                .collect(toList());
    }

    @Override
    public void queuePlan(UUID memberId, UUID gymId, UUID planId) {
        Plan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));
        if (!plan.getGymId().equals(gymId)) {
            throw new IllegalArgumentException("Plan does not belong to the specified gym");
        }

        List<Subscription> active = subscriptionRepository.findByMemberIdAndGymIdAndStatus(
                memberId, gymId, SubscriptionStatus.ACTIVE);
        if (active.isEmpty()) {
            throw new IllegalArgumentException("You don't have an active plan at this gym to queue behind");
        }

        // If more than one ACTIVE row somehow exists (shouldn't, given the
        // cancel-on-switch logic), queue behind all of them rather than
        // guessing which is "the" current one.
        for (Subscription sub : active) {
            sub.setQueuedPlanId(planId);
        }
        subscriptionRepository.saveAll(active);
    }

    // The app's Subscription.status union is 'active' | 'pending' | 'cancelled' —
    // EXPIRED isn't a concept the UI has yet, so it folds into 'cancelled' rather
    // than crashing a status-keyed lookup (e.g. the Badge tone map) on an unknown value.
    private String toUiStatus(SubscriptionStatus status) {
        return switch (status) {
            case ACTIVE -> "active";
            case PENDING -> "pending";
            case CANCELLED, EXPIRED -> "cancelled";
        };
    }

    private SubscriptionResponseDTO mapToDTO(Subscription s) {
        return SubscriptionResponseDTO.builder()
                .id(s.getId())
                .userId(s.getMemberId())
                .userName(s.getMemberName())
                .planId(s.getPlanId())
                .gymId(s.getGymId())
                .status(toUiStatus(s.getStatus()))
                .startedOn(s.getStartDate())
                .endDate(s.getEndDate())
                .queuedPlanId(s.getQueuedPlanId())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
