package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.dto.PaymentResponseDTO;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface PaymentService {

    // Called internally by SubscriptionServiceImpl's instant-approve path —
    // used when there's no real payment gateway involved, so the payment
    // record is created already SUCCESSFUL rather than left PENDING forever.
    PaymentResponseDTO recordPayment(UUID memberId, UUID planId, UUID gymId, UUID subscriptionId, BigDecimal amount);

    List<PaymentResponseDTO> getPaymentsByMember(UUID memberId);

    List<PaymentResponseDTO> getPaymentsByGym(UUID gymId, UUID requesterId);
}
