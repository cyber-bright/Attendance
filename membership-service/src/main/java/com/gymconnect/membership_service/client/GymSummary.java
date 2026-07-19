package com.gymconnect.membership_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.UUID;

// Mirrors only the fields of gym-service's GymResponse that membership-service
// actually needs (id/ownerId/isActive). GymResponse has more fields
// (name/description/location/facilities/createdAt) — @JsonIgnoreProperties keeps
// Jackson from throwing on those instead of silently needing every field mirrored.
@JsonIgnoreProperties(ignoreUnknown = true)
public record GymSummary(UUID id, UUID ownerId, boolean isActive) {
}
