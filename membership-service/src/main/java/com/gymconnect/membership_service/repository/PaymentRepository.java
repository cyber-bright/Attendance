package com.gymconnect.membership_service.repository;

import com.gymconnect.membership_service.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    List<Payment> findByMemberId(UUID memberId);
    List<Payment> findByGymId(UUID gymId);
    // transactionRef doubles as MTN's X-Reference-Id for MoMo payments — we
    // generate it ourselves as a fresh UUID per attempt, so it's effectively
    // unique in practice even though the DB column has no UNIQUE constraint.
    Optional<Payment> findByTransactionRef(String transactionRef);
}