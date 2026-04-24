package com.cyberIntel.backend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity

@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String username;

    private String email;
    private String password;

    @Enumerated(EnumType.STRING)
    private Role role;

    public enum Role {
        ADMIN,
        ANALYST
    }
    
    // getters and setters
}