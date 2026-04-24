package com.cyberIntel.backend.repository;

import com.cyberIntel.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    // UserRepository.java — add this method
Optional<User> findByEmail(String email);
}