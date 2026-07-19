package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.client.GymClient;
import com.gymconnect.membership_service.dto.PaymentResponseDTO;
import com.gymconnect.membership_service.entity.Payment;
import com.gymconnect.membership_service.entity.PaymentStatus;
import com.gymconnect.membership_service.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static java.util.stream.Collectors.toList;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final GymClient gymClient;

    @Override
    public PaymentResponseDTO recordPayment(UUID memberId, UUID planId, UUID gymId, UUID subscriptionId, BigDecimal amount) {
        Payment payment = Payment.builder()
                .memberId(memberId)
                .planId(planId)
                .gymId(gymId)
                .subscriptionId(subscriptionId)
                .amount(amount)
                .status(PaymentStatus.SUCCESS)
                .transactionRef("DEMO-" + UUID.randomUUID())
                .createdAt(LocalDateTime.now())
                .build();

        Payment saved = paymentRepository.save(payment);
        return mapToDTO(saved);
    }

    @Override
    public List<PaymentResponseDTO> getPaymentsByMember(UUID memberId) {
        return paymentRepository.findByMemberId(memberId)
                .stream()
                .map(this::mapToDTO)
                .collect(toList());
    }

    @Override
    public List<PaymentResponseDTO> getPaymentsByGym(UUID gymId, UUID requesterId) {
        gymClient.verifyOwnership(gymId, requesterId);
        return paymentRepository.findByGymId(gymId)
                .stream()
                .map(this::mapToDTO)
                .collect(toList());
    }

    private PaymentResponseDTO mapToDTO(Payment payment) {
        return PaymentResponseDTO.builder()
                .id(payment.getId())
                .memberId(payment.getMemberId())
                .planId(payment.getPlanId())
                .gymId(payment.getGymId())
                .subscriptionId(payment.getSubscriptionId())
                .amount(payment.getAmount())
                .status(payment.getStatus().name())
                .transactionRef(payment.getTransactionRef())
                .createdAt(payment.getCreatedAt())
                .build();
    }
}
