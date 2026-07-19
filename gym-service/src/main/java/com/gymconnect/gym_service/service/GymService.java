package com.gymconnect.gym_service.service;

import com.gymconnect.gym_service.dto.CreateGymRequest;
import com.gymconnect.gym_service.dto.GymResponse;
import com.gymconnect.gym_service.dto.UpdateGymRequest;
import com.gymconnect.gym_service.entity.Gym;
import com.gymconnect.gym_service.repository.GymRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class GymService {

    private final GymRepository gymRepository;

    public GymService(GymRepository gymRepository) {
        this.gymRepository = gymRepository;
    }

    public GymResponse createGym(CreateGymRequest request, UUID ownerId) {
        Gym gym = new Gym();
        gym.setOwnerId(ownerId);
        gym.setName(request.getName());
        gym.setDescription(request.getDescription());
        gym.setLocation(request.getLocation());
        gym.setFacilities(request.getFacilities());

        Gym savedGym = gymRepository.save(gym);
        return toResponse(savedGym);
    }

    // Public/discover listing — a deactivated gym shouldn't show up for members
    // browsing, even though its owner still needs to see and manage it (see getMyGyms).
    public List<GymResponse> getAllGyms() {
        return gymRepository.findAll()
                .stream()
                .filter(Gym::isActive)
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    // Powers the discover screen's search bar (?q=), which was previously sent
    // to the backend and silently ignored — findAll() never filtered on it.
    public List<GymResponse> searchGyms(String query) {
        if (query == null || query.isBlank()) {
            return getAllGyms();
        }
        return gymRepository
                .findByNameContainingIgnoreCaseOrLocationContainingIgnoreCaseOrFacilitiesContainingIgnoreCase(
                        query, query, query)
                .stream()
                .filter(Gym::isActive)
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    // Owner's own gyms, active or not — used by hooks/useMyGym.ts on the frontend
    // instead of scanning the public list, so a deactivated gym is still manageable.
    public List<GymResponse> getMyGyms(UUID ownerId) {
        return gymRepository.findByOwnerId(ownerId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public GymResponse getGymById(UUID gymId) {
        Gym gym = gymRepository.findById(gymId)
                .orElseThrow(() -> new IllegalArgumentException("Gym not found"));
        return toResponse(gym);
    }

    public GymResponse updateGym(UUID gymId, UpdateGymRequest request, UUID requesterId) {
        Gym gym = gymRepository.findById(gymId)
                .orElseThrow(() -> new IllegalArgumentException("Gym not found"));

        if (!gym.getOwnerId().equals(requesterId)) {
            throw new SecurityException("You do not own this gym");
        }

        if (request.getName() != null) gym.setName(request.getName());
        if (request.getDescription() != null) gym.setDescription(request.getDescription());
        if (request.getLocation() != null) gym.setLocation(request.getLocation());
        if (request.getFacilities() != null) gym.setFacilities(request.getFacilities());
        if (request.getIsActive() != null) gym.setActive(request.getIsActive());

        Gym updatedGym = gymRepository.save(gym);
        return toResponse(updatedGym);
    }

    // Soft delete: plans/subscriptions/payments in membership-service reference
    // gymId with no DB-level foreign key (separate schema, separate service), so
    // a hard delete here would leave those rows pointing at nothing. Deactivating
    // keeps referential sanity across services and matches getAllGyms/searchGyms
    // already hiding inactive gyms from discovery.
    public void deleteGym(UUID gymId, UUID requesterId) {
        Gym gym = gymRepository.findById(gymId)
                .orElseThrow(() -> new IllegalArgumentException("Gym not found"));

        if (!gym.getOwnerId().equals(requesterId)) {
            throw new SecurityException("You do not own this gym");
        }

        gym.setActive(false);
        gymRepository.save(gym);
    }

    private GymResponse toResponse(Gym gym) {
        return new GymResponse(
                gym.getId(),
                gym.getOwnerId(),
                gym.getName(),
                gym.getDescription(),
                gym.getLocation(),
                gym.getFacilities(),
                gym.isActive(),
                gym.getCreatedAt()
        );
    }
}