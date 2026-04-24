package com.cyberIntel.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * JwtFilter intercepts every incoming HTTP request and validates the JWT token
 * present in the Authorization header.
 *
 * Extends OncePerRequestFilter to guarantee this filter runs exactly once
 * per request, even in chains that forward requests internally.
 *
 * If a valid token is found, the user's authentication is set in the
 * SecurityContext so that Spring Security treats the request as authenticated.
 * If no token or an invalid token is provided, the request continues without
 * authentication — and will be rejected by the authorisation rules in SecurityConfig
 * if the endpoint requires authentication.
 */
@Component
public class JwtFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    /**
     * Core filter logic executed on every request.
     *
     * Flow:
     * 1. Skip JWT validation entirely for public /auth/ endpoints
     * 2. Extract the Bearer token from the Authorization header
     * 3. Validate the token and extract the username
     * 4. If valid and not already authenticated, set the authentication
     *    in the SecurityContext so downstream filters and controllers
     *    know the request is authenticated
     * 5. Always pass the request along the filter chain regardless of outcome
     */
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();

        // Public auth endpoints do not carry a token — skip JWT validation entirely
        // to avoid unnecessary processing and prevent false 401 responses
        if (path.startsWith("/auth/")) {
            filterChain.doFilter(request, response);
            return;
        }

        // Extract the Authorization header from the incoming request
        String authHeader = request.getHeader("Authorization");

        // Only process if the header exists and follows the "Bearer <token>" format
        if (authHeader != null && authHeader.startsWith("Bearer ")) {

            // Strip the "Bearer " prefix to get the raw token string
            String token = authHeader.substring(7);

            try {
                String username = jwtUtil.extractUsername(token);

                // Only set authentication if the token is valid and the context
                // is not already authenticated (prevents overwriting existing auth)
                if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                    // Create an authentication token with no credentials (password not needed
                    // post-authentication) and an empty authorities list
                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(username, null, List.of());

                    // Attach request details (IP address, session ID) for audit purposes
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    // Register the authentication in the SecurityContext so Spring Security
                    // treats this request as authenticated for the rest of its lifecycle
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }

            } catch (Exception e) {
                // Token is invalid, expired, or tampered with
                // Log the error but do not throw — the request continues unauthenticated
                // and will be rejected by the authorisation rules if the endpoint requires auth
                System.out.println("JWT validation error: " + e.getMessage());
            }
        }

        // Always continue the filter chain — authorisation decisions are made downstream
        filterChain.doFilter(request, response);
    }
}