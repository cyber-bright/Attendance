package com.gymconnect.gym_service.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateGymRequest {

    @Size(max = 150, message = "Gym name must be 150 characters or fewer")
    private String name;

    private String description;

    @Size(max = 255, message = "Location must be 255 characters or fewer")
    private String location;

    private String facilities;

    // Lets an owner reactivate a gym they previously deactivated, or deactivate
    // it directly instead of only via DELETE (which also just deactivates).
    private Boolean isActive;
}