package com.gymconnect.membership_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MomoRequestToPayResponseDTO {
    private String referenceId;
    private String status; // always "PENDING" at creation time
}
