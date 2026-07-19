package com.gymconnect.membership_service.config;

import com.gymconnect.membership_service.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

// Mirrors gym-service's SecurityConfig: plan browsing is public, everything
// that mutates or lists someone's private data requires the caller's JWT.
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/api/gyms/*/plans").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/plans/*").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/gyms/*/plans").hasRole("OWNER")
                        .requestMatchers(HttpMethod.PUT, "/api/plans/*").hasRole("OWNER")
                        .requestMatchers(HttpMethod.DELETE, "/api/plans/*").hasRole("OWNER")
                        .requestMatchers(HttpMethod.GET, "/api/gyms/*/subscribers").hasRole("OWNER")
                        .requestMatchers(HttpMethod.GET, "/api/gyms/*/payments").hasRole("OWNER")
                        .requestMatchers(HttpMethod.POST, "/api/subscriptions").hasRole("MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/gyms/*/subscriptions/queue-plan").hasRole("MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/momo/request-to-pay").hasRole("MEMBER")
                        .requestMatchers(HttpMethod.GET, "/api/momo/status/*").hasRole("MEMBER")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
