package com.gymconnect.membership_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "plans", schema = "membership_schema")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Plan {

    @Id
    @GeneratedValue
    private UUID id;

    private UUID gymId;

    private String name;

    private String description;

    private BigDecimal price;

    private Integer durationDays;

    // 'month' or 'year' — the billing unit the app's UI actually collects from
    // owners. durationDays is still stored (derived from this) so subscription
    // end-date math stays a simple date add.
    private String period;

    // comma-separated perks, mirrors the gym-service facilities free-text convention
    private String perks;

    private Boolean isActive;

    private LocalDateTime createdAt;
}