package com.gymconnect.gym_service.repository;

import com.gymconnect.gym_service.entity.Gym;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface GymRepository extends JpaRepository<Gym, UUID> {

    List<Gym> findByOwnerId(UUID ownerId);

    List<Gym> findByNameContainingIgnoreCaseOrLocationContainingIgnoreCaseOrFacilitiesContainingIgnoreCase(
            String name, String location, String facilities);
}