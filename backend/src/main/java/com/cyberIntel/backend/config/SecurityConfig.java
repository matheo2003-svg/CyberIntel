package com.cyberIntel.backend.config;

import com.cyberIntel.backend.security.JwtFilter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * SecurityConfig configures the application's security filter chain.
 *
 * Responsibilities:
 * - Disables CSRF protection (not needed for stateless JWT APIs)
 * - Configures CORS to allow requests from the Angular frontend
 * - Defines which endpoints are public and which require authentication
 * - Registers the JWT filter before Spring's default auth filter
 * - Provides the BCrypt password encoder used across the application
 */
@Configuration
public class SecurityConfig {

    // Injected JWT filter that intercepts and validates Bearer tokens on each request
    @Autowired
    private JwtFilter jwtFilter;

    /**
     * Defines the main security filter chain applied to all incoming HTTP requests.
     *
     * Key decisions:
     * - CSRF is disabled because the API is stateless (JWT, no cookies or sessions)
     * - Sessions are set to STATELESS so Spring never creates an HttpSession
     * - Form login and HTTP Basic auth are disabled since we use JWT exclusively
     * - The JwtFilter runs before UsernamePasswordAuthenticationFilter to
     *   authenticate requests via token before Spring's default mechanism kicks in
     */
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // Wire the CORS config bean explicitly so Spring Security respects it
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // Disable CSRF — not needed for stateless REST APIs using JWT
            .csrf(AbstractHttpConfigurer::disable)

            // Enforce stateless session — no server-side session is created or used
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            // Define access rules:
            // - Auth endpoints and /error are publicly accessible
            // - All other endpoints require a valid JWT token
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/auth/login",
                    "/auth/register",
                    "/error"        // Spring's internal error endpoint must be accessible
                ).permitAll()
                .anyRequest().authenticated()
            )

            // Disable Spring's built-in login mechanisms — JWT handles all auth
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)

            // Register our custom JWT filter to run before the default auth filter
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * Provides the BCrypt password encoder bean used for hashing and verifying passwords.
     * BCrypt is a one-way hashing algorithm with a built-in salt — it is not reversible.
     * Used in AuthService to encode passwords on register and verify them on login.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Configures CORS (Cross-Origin Resource Sharing) to allow the Angular frontend
     * running on localhost:4200 to communicate with this Spring Boot API.
     *
     * Without this, the browser blocks all cross-origin requests for security reasons.
     * allowCredentials(true) is required because the frontend sends the JWT token
     * via the Authorization header on every request.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // Only allow requests from the Angular dev server
        config.setAllowedOrigins(List.of("http://localhost:4200"));

        // Allow standard REST methods plus OPTIONS (required for preflight requests)
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));

        // Allow all headers — needed to pass the Authorization: Bearer token header
        config.setAllowedHeaders(List.of("*"));

        // Required to allow the Authorization header to be sent with credentials
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        // Apply this CORS config to all routes
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}