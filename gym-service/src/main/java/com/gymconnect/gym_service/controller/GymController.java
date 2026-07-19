package com.gymconnect.gym_service.controller;

import com.gymconnect.gym_service.dto.CreateGymRequest;
import com.gymconnect.gym_service.dto.GymResponse;
import com.gymconnect.gym_service.dto.UpdateGymRequest;
import com.gymconnect.gym_service.service.GymService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/gyms")
public class GymController {

    private final GymService gymService;

    public GymController(GymService gymService) {
        this.gymService = gymService;
    }

    @PostMapping
    public ResponseEntity<?> createGym(@Valid @RequestBody CreateGymRequest request, Authentication authentication) {
        UUID ownerId = UUID.fromString(authentication.getName());
        GymResponse response = gymService.createGym(request, ownerId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<GymResponse>> getAllGyms(@RequestParam(name = "q", required = false) String q) {
        return ResponseEntity.ok(gymService.searchGyms(q));
    }

    // Owner's own gyms (active or not) — must be declared/matched ahead of the
    // permitAll GET /api/gyms/** rule in SecurityConfig, and read the caller's id
    // from the JWT rather than a path/query param.
    @GetMapping("/mine")
    public ResponseEntity<List<GymResponse>> getMyGyms(Authentication authentication) {
        UUID ownerId = UUID.fromString(authentication.getName());
        return ResponseEntity.ok(gymService.getMyGyms(ownerId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getGymById(@PathVariable UUID id) {
        try {
            GymResponse response = gymService.getGymById(id);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateGym(@PathVariable UUID id, @RequestBody UpdateGymRequest request, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        try {
            GymResponse response = gymService.updateGym(id, request, requesterId);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse(e.getMessage()));
        }
    }

    // Soft-delete (deactivate) — see GymService.deleteGym for why this doesn't
    // hard-delete the row.
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGym(@PathVariable UUID id, Authentication authentication) {
        UUID requesterId = UUID.fromString(authentication.getName());
        try {
            gymService.deleteGym(id, requesterId);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse(e.getMessage()));
        }
    }

    static class ErrorResponse {
        public String error;
        public ErrorResponse(String error) { this.error = error; }
    }
}