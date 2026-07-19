package com.gymconnect.membership_service.exception;

// Distinct from IllegalArgumentException, which this codebase also throws for
// business-rule violations (e.g. "plan doesn't belong to that gym") that should
// map to 400, not 404. Keeping the two separate lets the exception handler map
// each to the right HTTP status without guessing from the message text.
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
