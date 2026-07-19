package com.gymconnect.gym_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class GymResponse {

    private UUID id;
    private UUID ownerId;
    private String name;
    private String description;
    private String location;
    private String facilities;

    // Without @JsonProperty, Jackson's bean introspection sees Lombok's
    // generated getter isActive() on a boolean field and strips the "is" prefix,
    // serializing this as "active" instead of "isActive" — silently breaking the
    // frontend's BackendGym.isActive parsing. Force the wire name explicitly.
    @JsonProperty("isActive")
    private boolean isActive;

    private LocalDateTime createdAt;
}