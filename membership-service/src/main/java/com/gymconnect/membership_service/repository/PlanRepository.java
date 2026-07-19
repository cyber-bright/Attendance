package com.gymconnect.membership_service.repository;

import com.gymconnect.membership_service.entity.Plan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PlanRepository extends JpaRepository<Plan, UUID> {
    List<Plan> findByGymId(UUID gymId);
}