package com.gymconnect.membership_service.controller;

import com.gymconnect.membership_service.dto.PlanRequestDTO;
import com.gymconnect.membership_service.dto.PlanResponseDTO;
import com.gymconnect.membership_service.service.PlanService;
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
public class PlanController {

    private final PlanService planService;

    @PostMapping("/api/gyms/{gymId}/plans")
    public ResponseEntity<PlanResponseDTO> createPlan(
            @PathVariable UUID gymId,
            @Valid @RequestBody PlanRequestDTO request,
            Authentication authentication
    ) {
        UUID requesterId = UUID.fromString(authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(planService.createPlan(gymId, request, requesterId));
    }

    @GetMapping("/api/gyms/{gymId}/plans")
    public List<PlanResponseDTO> getPlans(@PathVariable UUID gymId) {
        return planService.getPlansByGym(gymId);
    }

    @GetMapping("/api/plans/{planId}")
    public PlanResponseDTO getPlan(@PathVariable UUID planId) {
        return planService.getPlanById(planId);
    }

    @PutMapping("/api/plans/{planId}")
    public PlanResponseDTO updatePlan(
            @PathVariable UUID planId,
            @Valid @RequestBody PlanRequestDTO request,
            Authentication authentication
    ) {
        UUID requesterId = UUID.fromString(authentication.getName());
        return planService.updatePlan(planId, request, requesterId);
    }

    @DeleteMapping("/api/plans/{planId}")
    public ResponseEntity<Void> deletePlan(@PathVariable UUID planId, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        planService.deletePlan(planId, requesterId);
        return ResponseEntity.noContent().build();
    }
}
