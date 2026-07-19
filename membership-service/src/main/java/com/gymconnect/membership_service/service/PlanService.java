package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.dto.PlanRequestDTO;
import com.gymconnect.membership_service.dto.PlanResponseDTO;

import java.util.List;
import java.util.UUID;

public interface PlanService {
    // requesterId is the caller's own id from the JWT — every mutating call
    // verifies it against the gym's real owner (via GymClient) rather than
    // trusting the OWNER role claim alone.
    PlanResponseDTO createPlan(UUID gymId, PlanRequestDTO request, UUID requesterId);
    List<PlanResponseDTO> getPlansByGym(UUID gymId);
    PlanResponseDTO getPlanById(UUID planId);
    PlanResponseDTO updatePlan(UUID planId, PlanRequestDTO request, UUID requesterId);
    void deletePlan(UUID planId, UUID requesterId);
}
