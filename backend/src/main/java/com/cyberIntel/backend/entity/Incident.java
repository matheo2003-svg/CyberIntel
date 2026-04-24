package com.cyberIntel.backend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "incidents")
public class Incident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String type;
    private String description;

    @Enumerated(EnumType.STRING)
    private Status status;

    public enum Status {
        Open,
        Resolved,
        Pending
    }
}