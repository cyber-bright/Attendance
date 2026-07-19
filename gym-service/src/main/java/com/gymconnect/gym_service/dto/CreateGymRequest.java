package com.gymconnect.gym_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateGymRequest {

    // Matches gym_schema.gyms.name VARCHAR(150)
    @NotBlank(message = "Gym name is required")
    @Size(max = 150, message = "Gym name must be 150 characters or fewer")
    private String name;

    private String description;

    // Matches gym_schema.gyms.location VARCHAR(255)
    @Size(max = 255, message = "Location must be 255 characters or fewer")
    private String location;

    private String facilities;
}