package com.gymconnect.membership_service.momo;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

// Talks to MTN's MoMo Collections API (sandbox or production, controlled
// entirely by config — see application.properties). Nothing about this class
// is reachable from the frontend; only MomoPaymentService calls it.
@Component
public class MomoClient {

    private final RestClient momoRestClient;
    private final String subscriptionKey;
    private final String apiUser;
    private final String apiKey;
    private final String targetEnvironment;
    private final String currency;

    // Cached in-memory, single-instance only. Fine for one dev/demo instance
    // of membership-service; a real multi-instance deployment would need this
    // in a shared cache (Redis, etc.) instead so every instance isn't fetching
    // its own token independently.
    private volatile String cachedToken;
    private volatile Instant cachedTokenExpiry = Instant.EPOCH;
    private final Object tokenLock = new Object();

    public MomoClient(
            @Qualifier("momoRestClient") RestClient momoRestClient,
            @Value("${momo.subscription-key}") String subscriptionKey,
            @Value("${momo.api-user}") String apiUser,
            @Value("${momo.api-key}") String apiKey,
            @Value("${momo.target-environment}") String targetEnvironment,
            @Value("${momo.currency}") String currency
    ) {
        this.momoRestClient = momoRestClient;
        this.subscriptionKey = subscriptionKey;
        this.apiUser = apiUser;
        this.apiKey = apiKey;
        this.targetEnvironment = targetEnvironment;
        this.currency = currency;
    }

    private String getAccessToken() {
        if (cachedToken != null && Instant.now().isBefore(cachedTokenExpiry)) {
            return cachedToken;
        }
        synchronized (tokenLock) {
            // Re-check inside the lock — another thread may have already
            // refreshed it while this one was waiting.
            if (cachedToken != null && Instant.now().isBefore(cachedTokenExpiry)) {
                return cachedToken;
            }

            String basicAuth = Base64.getEncoder().encodeToString((apiUser + ":" + apiKey).getBytes(StandardCharsets.UTF_8));

            try {
                MomoTokenResponse response = momoRestClient.post()
                        .uri("/collection/token/")
                        .header(HttpHeaders.AUTHORIZATION, "Basic " + basicAuth)
                        .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                        .retrieve()
                        .body(MomoTokenResponse.class);

                if (response == null || response.accessToken() == null) {
                    throw new IllegalStateException("MoMo token endpoint returned an empty response");
                }

                cachedToken = response.accessToken();
                // 30s safety margin so we never use a token that expires mid-request.
                cachedTokenExpiry = Instant.now().plusSeconds(Math.max(response.expiresInSeconds() - 30, 30));
                return cachedToken;
            } catch (HttpClientErrorException | HttpServerErrorException | ResourceAccessException e) {
                throw new IllegalStateException("Could not authenticate with MoMo — check MOMO_API_USER/MOMO_API_KEY/MOMO_SUBSCRIPTION_KEY", e);
            }
        }
    }

    /**
     * Initiates a Request to Pay. MTN responds 202 Accepted with an empty
     * body on success — the actual outcome only shows up later via
     * {@link #getStatus(String)}, which is why this method returns nothing.
     */
    public void requestToPay(String referenceId, BigDecimal amount, String payerMsisdn, String externalId,
                              String payerMessage, String payeeNote) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amount.toPlainString());
        body.put("currency", currency);
        body.put("externalId", externalId);
        body.put("payer", Map.of("partyIdType", "MSISDN", "partyId", payerMsisdn));
        body.put("payerMessage", payerMessage);
        body.put("payeeNote", payeeNote);

        try {
            momoRestClient.post()
                    .uri("/collection/v1_0/requesttopay")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + getAccessToken())
                    .header("X-Reference-Id", referenceId)
                    .header("X-Target-Environment", targetEnvironment)
                    .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException e) {
            // A 4xx here means MTN rejected the request itself (bad phone
            // format, bad currency, etc.) — distinct from a FAILED status,
            // which only comes back later once a real attempt was made.
            throw new IllegalArgumentException("MoMo rejected this payment request: " + e.getStatusCode(), e);
        } catch (HttpServerErrorException | ResourceAccessException e) {
            throw new IllegalStateException("MoMo is unavailable right now — please try again shortly", e);
        }
    }

    public MomoRequestToPayStatus getStatus(String referenceId) {
        try {
            MomoRequestToPayStatus status = momoRestClient.get()
                    .uri("/collection/v1_0/requesttopay/{referenceId}", referenceId)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + getAccessToken())
                    .header("X-Target-Environment", targetEnvironment)
                    .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                    .retrieve()
                    .body(MomoRequestToPayStatus.class);

            if (status == null) {
                throw new IllegalStateException("MoMo status check returned an empty response");
            }
            return status;
        } catch (HttpClientErrorException.NotFound e) {
            throw new IllegalStateException("MoMo has no record of this transaction (referenceId: " + referenceId + ")", e);
        } catch (HttpClientErrorException | HttpServerErrorException | ResourceAccessException e) {
            throw new IllegalStateException("Could not check MoMo transaction status right now — please try again", e);
        }
    }

    public static String newReferenceId() {
        return UUID.randomUUID().toString();
    }
}
