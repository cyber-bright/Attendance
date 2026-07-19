package com.gymconnect.membership_service.client;

import com.gymconnect.membership_service.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.util.UUID;

// Server-to-server call into gym-service. Ownership of a gym is data that only
// gym-service's DB has — a JWT only proves *who the caller is*, not which gyms
// they own — so any endpoint here that needs to check "does this owner actually
// own this specific gym" has to ask gym-service directly rather than trusting
// the caller's role claim alone (that was the acknowledged gap from the last pass).
@Component
public class GymClient {

    private final RestClient gymServiceRestClient;

    public GymClient(@Qualifier("gymServiceRestClient") RestClient gymServiceRestClient) {
        this.gymServiceRestClient = gymServiceRestClient;
    }

    public GymSummary getGym(UUID gymId) {
        try {
            GymSummary gym = gymServiceRestClient.get()
                    .uri("/api/gyms/{id}", gymId)
                    .retrieve()
                    .body(GymSummary.class);
            if (gym == null) {
                throw new ResourceNotFoundException("Gym not found");
            }
            return gym;
        } catch (HttpClientErrorException.NotFound e) {
            throw new ResourceNotFoundException("Gym not found");
        } catch (HttpClientErrorException | ResourceAccessException e) {
            // gym-service unreachable or returned an unexpected error — fail the
            // request rather than silently letting an unverifiable ownership
            // claim through.
            throw new IllegalStateException("Unable to verify gym ownership right now — gym-service may be unavailable", e);
        }
    }

    // Throws ResourceNotFoundException if the gym doesn't exist, SecurityException
    // if it exists but isn't owned by requesterId. Centralizes the check every
    // owner-scoped endpoint (plans, subscribers, payments) needs.
    public void verifyOwnership(UUID gymId, UUID requesterId) {
        GymSummary gym = getGym(gymId);
        if (!gym.ownerId().equals(requesterId)) {
            throw new SecurityException("You do not own this gym");
        }
    }
}
