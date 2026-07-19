package com.gymconnect.membership_service.momo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// MTN's GET /collection/v1_0/requesttopay/{referenceId} response shape.
// status is "PENDING" | "SUCCESSFUL" | "FAILED"; reason is only present (an
// MTN error code, e.g. "NOT_ENOUGH_FUNDS", "APPROVAL_REJECTED", "EXPIRED")
// when status is FAILED.
@JsonIgnoreProperties(ignoreUnknown = true)
public record MomoRequestToPayStatus(String amount, String currency, String status, String reason) {
}
