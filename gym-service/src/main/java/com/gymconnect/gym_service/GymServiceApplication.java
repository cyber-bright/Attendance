package com.gymconnect.gym_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

// See AuthServiceApplication for why this is excluded — this service is also
// pure JWT (JwtAuthFilter sets the SecurityContext directly), so the
// autoconfigured InMemoryUserDetailsManager + generated password was always
// unused dead weight, not an actual auth path.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class GymServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(GymServiceApplication.class, args);
	}

}
