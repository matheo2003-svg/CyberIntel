package com.cyberIntel.backend.service;

import com.cyberIntel.backend.entity.User;
import com.cyberIntel.backend.repository.UserRepository;
import com.cyberIntel.backend.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * AuthService handles the business logic for user registration and login.
 *
 * Responsibilities:
 * - Encoding passwords securely before saving to the database
 * - Verifying credentials against the stored BCrypt hash on login
 * - Generating and returning a JWT token on successful authentication
 */
@Service
public class AuthService {

    @Autowired
    private UserRepository repo;

    // BCrypt encoder injected from SecurityConfig — used to hash and verify passwords
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    /**
     * Registers a new user by encoding their plain-text password before persisting.
     *
     * The raw password is never stored in the database — only the BCrypt hash.
     * BCrypt automatically generates and embeds a salt, making each hash unique
     * even for identical passwords.
     *
     * @param user the User object received from the registration request
     * @return the saved User entity with the hashed password
     */
    public User register(User user) {
        // Replace the plain-text password with a BCrypt hash before saving
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return repo.save(user);
    }

    /**
     * Authenticates a user by email and password and returns a JWT token.
     *
     * The login flow:
     * 1. Look up the user by email — throw if not found
     * 2. Use BCrypt to compare the submitted password against the stored hash
     *    (BCrypt comparison is timing-safe and handles the salt automatically)
     * 3. On success, generate and return a signed JWT token
     *
     * RuntimeExceptions here are caught by AuthController and returned
     * as 401 Unauthorized responses to the client.
     *
     * @param username the email address submitted in the login request
     * @param password the plain-text password submitted in the login request
     * @return a signed JWT token string valid for 1 hour
     */
    public String login(String username, String password) {

        // Look up user by email — the Angular login form sends email as the identifier
        User user = repo.findByEmail(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Verify the submitted password against the BCrypt hash stored in the database
        // passwordEncoder.matches() is timing-safe and cannot be brute-forced via timing attacks
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        // Credentials verified — generate a JWT token with the user's email as subject
        return jwtUtil.generateToken(user.getEmail());
    }
}