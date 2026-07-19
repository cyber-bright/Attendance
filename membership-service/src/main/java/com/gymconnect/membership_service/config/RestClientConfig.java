package com.gymconnect.membership_service.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    // Used for server-to-server calls into gym-service (e.g. verifying that a
    // caller claiming to be a gym's owner actually is one — ownership lives in
    // gym-service's DB, not in the JWT, so membership-service has to ask).
    @Bean
    @Qualifier("gymServiceRestClient")
    public RestClient gymServiceRestClient(@Value("${gym-service.base-url}") String gymServiceBaseUrl) {
        return RestClient.builder()
                .baseUrl(gymServiceBaseUrl)
                .build();
    }

    // Separate RestClient for MTN's MoMo API — different base URL entirely,
    // so it can't share a bean with the one above. @Qualifier on both beans
    // (rather than relying on Spring's fallback-by-parameter-name matching)
    // keeps autowiring unambiguous now that there are two RestClient beans.
    @Bean
    @Qualifier("momoRestClient")
    public RestClient momoRestClient(@Value("${momo.base-url}") String momoBaseUrl) {
        return RestClient.builder()
                .baseUrl(momoBaseUrl)
                .build();
    }
}
