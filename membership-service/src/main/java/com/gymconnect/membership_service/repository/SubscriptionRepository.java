package com.gymconnect.membership_service.repository;

import com.gymconnect.membership_service.entity.Subscription;
import com.gymconnect.membership_service.entity.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    List<Subscription> findByMemberId(UUID memberId);
    List<Subscription> findByGymId(UUID gymId);
    // Should be at most one row in practice (one active plan per member per
    // gym is an app-level invariant, not a DB constraint) — returned as a
    // List rather than Optional so a pre-existing duplicate doesn't crash
    // either the queue-plan check or the cancel-on-switch logic.
    List<Subscription> findByMemberIdAndGymIdAndStatus(UUID memberId, UUID gymId, SubscriptionStatus status);
    List<Subscription> findByMemberIdAndGymId(UUID memberId, UUID gymId);
}