package com.gymconnect.membership_service.service;

import com.gymconnect.membership_service.client.GymClient;
import com.gymconnect.membership_service.dto.PlanRequestDTO;
import com.gymconnect.membership_service.dto.PlanResponseDTO;
import com.gymconnect.membership_service.entity.Plan;
import com.gymconnect.membership_service.exception.ResourceNotFoundException;
import com.gymconnect.membership_service.repository.PlanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static java.util.stream.Collectors.toList;

@Service
@RequiredArgsConstructor
public class PlanServiceImpl implements PlanService {

    private final PlanRepository planRepository;
    private final GymClient gymClient;

    @Override
    public PlanResponseDTO createPlan(UUID gymId, PlanRequestDTO request, UUID requesterId) {
        // Confirms the gym actually exists AND that the caller owns it — closes
        // the previously-acknowledged gap where any OWNER-role JWT could create
        // a plan under any gymId with no cross-check against gym-service.
        gymClient.verifyOwnership(gymId, requesterId);

        String period = normalizePeriod(request.getPeriod());

        Plan plan = Plan.builder()
                .gymId(gymId)
                .name(request.getName())
                .description(request.getDescription())
                .price(request.getPrice())
                .period(period)
                .perks(joinPerks(request.getPerks()))
                .durationDays(durationDaysFor(period))
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .createdAt(LocalDateTime.now())
                .build();

        Plan saved = planRepository.save(plan);

        return mapToDTO(saved);
    }

    @Override
    public List<PlanResponseDTO> getPlansByGym(UUID gymId) {
        return planRepository.findByGymId(gymId)
                .stream()
                .map(this::mapToDTO)
                .collect(toList());
    }

    @Override
    public PlanResponseDTO getPlanById(UUID planId) {
        Plan plan = findPlanOrThrow(planId);
        return mapToDTO(plan);
    }

    @Override
    public PlanResponseDTO updatePlan(UUID planId, PlanRequestDTO request, UUID requesterId) {
        Plan plan = findPlanOrThrow(planId);
        gymClient.verifyOwnership(plan.getGymId(), requesterId);

        if (request.getName() != null) plan.setName(request.getName());
        if (request.getDescription() != null) plan.setDescription(request.getDescription());
        if (request.getPrice() != null) plan.setPrice(request.getPrice());
        if (request.getPeriod() != null) {
            String period = normalizePeriod(request.getPeriod());
            plan.setPeriod(period);
            plan.setDurationDays(durationDaysFor(period));
        }
        if (request.getPerks() != null) plan.setPerks(joinPerks(request.getPerks()));
        if (request.getIsActive() != null) plan.setIsActive(request.getIsActive());

        Plan saved = planRepository.save(plan);
        return mapToDTO(saved);
    }

    @Override
    public void deletePlan(UUID planId, UUID requesterId) {
        Plan plan = findPlanOrThrow(planId);
        gymClient.verifyOwnership(plan.getGymId(), requesterId);
        planRepository.deleteById(planId);
    }

    private Plan findPlanOrThrow(UUID planId) {
        return planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));
    }

    private String normalizePeriod(String period) {
        return "year".equalsIgnoreCase(period) ? "year" : "month";
    }

    private Integer durationDaysFor(String period) {
        return "year".equals(period) ? 365 : 30;
    }

    private String joinPerks(List<String> perks) {
        return perks == null ? "" : String.join(",", perks);
    }

    private List<String> splitPerks(String perks) {
        if (perks == null || perks.isBlank()) return List.of();
        return Arrays.stream(perks.split(","))
                .map(String::trim)
                .filter(p -> !p.isEmpty())
                .collect(toList());
    }

    private PlanResponseDTO mapToDTO(Plan plan) {
        return PlanResponseDTO.builder()
                .id(plan.getId())
                .gymId(plan.getGymId())
                .name(plan.getName())
                .description(plan.getDescription())
                .price(plan.getPrice())
                .durationDays(plan.getDurationDays())
                .period(plan.getPeriod())
                .perks(splitPerks(plan.getPerks()))
                .isActive(plan.getIsActive())
                .createdAt(plan.getCreatedAt())
                .build();
    }
}
