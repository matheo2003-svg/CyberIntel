package com.cyberIntel.backend.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

/**
 * JwtUtil is a utility class responsible for generating and parsing JSON Web Tokens (JWT).
 *
 * JWTs are used to authenticate users after login without requiring server-side sessions.
 * Each token encodes the username as its subject and carries an expiry timestamp.
 * The token is signed with a secret key to prevent tampering.
 */
@Component
public class JwtUtil {

    /**
     * HMAC-SHA256 signing key derived from the secret string.
     *
     * The key must be at least 32 characters long to satisfy the HS256 algorithm
     * requirements. Keys shorter than this will throw a WeakKeyException at runtime.
     * In production this value should be stored in environment variables, not hardcoded.
     */
    private final Key SECRET_KEY = Keys.hmacShaKeyFor(
        "cyberintel-secret-key-must-be-32-chars!!".getBytes()
    );

    /**
     * Generates a signed JWT token for the given username.
     *
     * The token contains:
     * - Subject: the username (used to identify the user on subsequent requests)
     * - IssuedAt: the current timestamp
     * - Expiration: 1 hour from the time of issue (3,600,000 milliseconds)
     *
     * @param username the authenticated user's identifier to embed in the token
     * @return a compact, URL-safe signed JWT string
     */
    public String generateToken(String username) {
        return Jwts.builder()
                .setSubject(username)
                .setIssuedAt(new Date())
                // Token expires after 1 hour (1000ms * 60s * 60min)
                .setExpiration(new Date(System.currentTimeMillis() + 1000 * 60 * 60))
                .signWith(SECRET_KEY)
                .compact();
    }

    /**
     * Extracts the username (subject) from a given JWT token.
     *
     * This method verifies the token's signature against the SECRET_KEY before
     * parsing. If the token has been tampered with or has expired, a JwtException
     * will be thrown and caught by JwtFilter.
     *
     * @param token the raw JWT string from the Authorization header
     * @return the username embedded in the token's subject claim
     */
    public String extractUsername(String token) {
        return Jwts.parser()
                .setSigningKey(SECRET_KEY)
                .parseClaimsJws(token)  // Validates signature and expiry
                .getBody()
                .getSubject();
    }
}