package com.gymconnect.membership_service.controller;

import com.gymconnect.membership_service.dto.PaymentResponseDTO;
import com.gymconnect.membership_service.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

// The old POST /api/payments endpoint (trusted a client-supplied memberId with
// no identity check, and duplicated subscription-creation logic that bypassed
// SubscriptionServiceImpl entirely) is gone. Payments are now recorded
// automatically and server-side inside SubscriptionServiceImpl.createSubscription
// — see PaymentService.recordPayment. What's left here is read-only, JWT-scoped
// access to payment history.
@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping("/api/payments/me")
    public List<PaymentResponseDTO> getMyPayments(Authentication authentication) {
        UUID memberId = UUID.fromString(authentication.getName());
        return paymentService.getPaymentsByMember(memberId);
    }

    @GetMapping("/api/gyms/{gymId}/payments")
    public List<PaymentResponseDTO> getGymPayments(@PathVariable UUID gymId, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        return paymentService.getPaymentsByGym(gymId, requesterId);
    }
}
