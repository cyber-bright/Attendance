package com.gymconnect.auth_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

// Excluded because this service authenticates purely via JWT (JwtAuthFilter sets
// the SecurityContext directly) — it never looks anything up through a
// UserDetailsService. Without this exclusion, Spring Boot still auto-configures
// an InMemoryUserDetailsManager with one generated user and logs a random
// password at boot ("Using generated security password: ..."), even though a
// custom SecurityFilterChain bean already exists — that bean only wires
// authorization rules, it doesn't stop this separate autoconfiguration from
// also running. The generated account was always unused dead weight, never a
// real way in, but excluding it removes the noise and the (harmless but
// confusing) extra attack surface.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class AuthServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(AuthServiceApplication.class, args);
	}

}

