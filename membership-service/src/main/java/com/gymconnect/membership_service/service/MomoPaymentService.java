package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.client.GymClient;
import com.gymconnect.membership_service.dto.MomoRequestToPayRequestDTO;
import com.gymconnect.membership_service.dto.MomoRequestToPayResponseDTO;
import com.gymconnect.membership_service.dto.MomoStatusResponseDTO;
import com.gymconnect.membership_service.entity.Payment;
import com.gymconnect.membership_service.entity.PaymentStatus;
import com.gymconnect.membership_service.entity.Plan;
import com.gymconnect.membership_service.entity.Subscription;
import com.gymconnect.membership_service.entity.SubscriptionStatus;
import com.gymconnect.membership_service.exception.ResourceNotFoundException;
import com.gymconnect.membership_service.momo.MomoClient;
import com.gymconnect.membership_service.momo.MomoPhoneUtil;
import com.gymconnect.membership_service.momo.MomoRequestToPayStatus;
import com.gymconnect.membership_service.repository.PaymentRepository;
import com.gymconnect.membership_service.repository.PlanRepository;
import com.gymconnect.membership_service.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

// Orchestrates the MoMo-backed subscribe flow: initiate() creates a PENDING
// subscription + PENDING payment and kicks off a Request to Pay; checkStatus()
// is what the app polls, which only talks to MTN again while still PENDING —
// once a payment resolves to SUCCESS/FAILED that's cached and never re-queried.
@Service
@RequiredArgsConstructor
public class MomoPaymentService {

    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final GymClient gymClient;
    private final MomoClient momoClient;

    public MomoRequestToPayResponseDTO initiate(UUID memberId, String memberName, MomoRequestToPayRequestDTO request) {
        Plan plan = planRepository.findById(request.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        if (!Boolean.TRUE.equals(plan.getIsActive())) {
            throw new IllegalArgumentException("This plan is no longer available");
        }

        var gym = gymClient.getGym(plan.getGymId());
        if (!gym.isActive()) {
            throw new IllegalArgumentException("This gym is no longer accepting subscriptions");
        }

        // Throws IllegalArgumentException (-> clean 400) on an invalid format,
        // same validation MTN itself would eventually reject anyway, but
        // caught here with a readable message instead of a raw MoMo error.
        String msisdn = MomoPhoneUtil.normalize(request.getPhone());

        // If this is the member acting on a "queued plan is now due" prompt,
        // clear the queue flag now rather than waiting for payment to succeed —
        // once they've started a fresh attempt, the old queue marker has
        // served its purpose either way (a failed attempt just means they
        // subscribe again manually, same as any other failed payment).
        clearQueuedPlanIfMatching(memberId, plan.getGymId(), plan.getId());

        LocalDate startDate = LocalDate.now();
        int durationDays = plan.getDurationDays() != null ? plan.getDurationDays() : 30;

        // Both start PENDING — unlike the instant-approve flow, nothing here
        // is ACTIVE/SUCCESS until checkStatus() sees MTN confirm it.
        Subscription subscription = Subscription.builder()
                .memberId(memberId)
                .memberName(memberName)
                .planId(plan.getId())
                .gymId(plan.getGymId())
                .status(SubscriptionStatus.PENDING)
                .startDate(startDate)
                .endDate(startDate.plusDays(durationDays))
                .createdAt(LocalDateTime.now())
                .build();
        Subscription savedSubscription = subscriptionRepository.save(subscription);

        String referenceId = MomoClient.newReferenceId();
        Payment payment = Payment.builder()
                .memberId(memberId)
                .planId(plan.getId())
                .gymId(plan.getGymId())
                .subscriptionId(savedSubscription.getId())
                .amount(plan.getPrice())
                .status(PaymentStatus.PENDING)
                .transactionRef(referenceId)
                .createdAt(LocalDateTime.now())
                .build();
        paymentRepository.save(payment);

        momoClient.requestToPay(
                referenceId,
                plan.getPrice(),
                msisdn,
                "gymconnect-" + savedSubscription.getId(),
                "GymConnect: " + plan.getName(),
                "Subscription payment"
        );

        return new MomoRequestToPayResponseDTO(referenceId, "PENDING");
    }

    public MomoStatusResponseDTO checkStatus(String referenceId, UUID requesterId) {
        Payment payment = paymentRepository.findByTransactionRef(referenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));

        // Never trust the path param alone — confirm this transaction actually
        // belongs to whoever's asking, same principle as every other
        // ownership check added this session.
        if (!payment.getMemberId().equals(requesterId)) {
            throw new SecurityException("This isn't your transaction");
        }

        String reason = null;

        if (payment.getStatus() == PaymentStatus.PENDING) {
            MomoRequestToPayStatus momoStatus = momoClient.getStatus(referenceId);

            switch (momoStatus.status()) {
                case "SUCCESSFUL" -> {
                    payment.setStatus(PaymentStatus.SUCCESS);
                    paymentRepository.save(payment);
                    activateSubscription(payment.getSubscriptionId());
                    // "Only one active plan per gym" is enforced here rather
                    // than trusted from the client: whether this was a plain
                    // resubscribe (no other ACTIVE row exists — no-op) or a
                    // "cancel and switch" (exactly one other ACTIVE row exists
                    // for this member+gym), the same cleanup handles both.
                    endOtherActiveSubscriptions(payment.getMemberId(), payment.getGymId(), payment.getSubscriptionId());
                }
                case "FAILED" -> {
                    payment.setStatus(PaymentStatus.FAILED);
                    paymentRepository.save(payment);
                    cancelSubscription(payment.getSubscriptionId());
                    reason = momoStatus.reason();
                }
                default -> {
                    // Still PENDING on MTN's side — nothing to update, the app
                    // will poll again shortly.
                }
            }
        }

        return new MomoStatusResponseDTO(
                referenceId,
                payment.getStatus().name(),
                payment.getSubscriptionId(),
                reason
        );
    }

    private void activateSubscription(UUID subscriptionId) {
        if (subscriptionId == null) return;
        subscriptionRepository.findById(subscriptionId).ifPresent(sub -> {
            sub.setStatus(SubscriptionStatus.ACTIVE);
            subscriptionRepository.save(sub);
        });
    }

    private void cancelSubscription(UUID subscriptionId) {
        if (subscriptionId == null) return;
        subscriptionRepository.findById(subscriptionId).ifPresent(sub -> {
            sub.setStatus(SubscriptionStatus.CANCELLED);
            subscriptionRepository.save(sub);
        });
    }

    private void clearQueuedPlanIfMatching(UUID memberId, UUID gymId, UUID planId) {
        for (Subscription sub : subscriptionRepository.findByMemberIdAndGymId(memberId, gymId)) {
            if (planId.equals(sub.getQueuedPlanId())) {
                sub.setQueuedPlanId(null);
                subscriptionRepository.save(sub);
            }
        }
    }

    private void endOtherActiveSubscriptions(UUID memberId, UUID gymId, UUID keepSubscriptionId) {
        for (Subscription sub : subscriptionRepository.findByMemberIdAndGymIdAndStatus(memberId, gymId, SubscriptionStatus.ACTIVE)) {
            if (!sub.getId().equals(keepSubscriptionId)) {
                sub.setStatus(SubscriptionStatus.CANCELLED);
                // A deliberate "cancel and switch" supersedes whatever was
                // queued behind this plan too — otherwise this now-cancelled
                // row would keep surfacing a stale "queued plan is due" prompt
                // for a plan the member already moved past.
                sub.setQueuedPlanId(null);
                subscriptionRepository.save(sub);
            }
        }
    }
}
