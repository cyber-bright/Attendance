package com.gymconnect.membership_service.controller;

import com.gymconnect.membership_service.dto.MomoRequestToPayRequestDTO;
import com.gymconnect.membership_service.dto.MomoRequestToPayResponseDTO;
import com.gymconnect.membership_service.dto.MomoStatusResponseDTO;
import com.gymconnect.membership_service.security.JwtUtil;
import com.gymconnect.membership_service.service.MomoPaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/momo")
@RequiredArgsConstructor
public class MomoController {

    private final MomoPaymentService momoPaymentService;
    private final JwtUtil jwtUtil;

    // Starts a Request to Pay. Returns 202 (not 201) because nothing has been
    // created that's "done" yet — it's a PENDING subscription/payment plus an
    // async prompt sitting on the member's phone until they approve it.
    @PostMapping("/request-to-pay")
    public ResponseEntity<MomoRequestToPayResponseDTO> requestToPay(
            @Valid @RequestBody MomoRequestToPayRequestDTO request,
            Authentication authentication,
            @RequestHeader("Authorization") String authHeader
    ) {
        UUID memberId = UUID.fromString(authentication.getName());
        String memberName = jwtUtil.extractFullName(authHeader.substring(7));
        MomoRequestToPayResponseDTO response = momoPaymentService.initiate(memberId, memberName, request);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    // Polled by the app every few seconds while a payment is PENDING.
    @GetMapping("/status/{referenceId}")
    public MomoStatusResponseDTO getStatus(@PathVariable String referenceId, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        return momoPaymentService.checkStatus(referenceId, requesterId);
    }
}
