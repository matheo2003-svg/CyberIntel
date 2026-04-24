package com.cyberIntel.backend.service;

import com.cyberIntel.backend.entity.Incident;
import com.cyberIntel.backend.repository.IncidentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class IncidentService {

    @Autowired
    private IncidentRepository repo;

    public List<Incident> getAll() {
        return repo.findAll();
    }

    public Incident create(Incident incident) {
        return repo.save(incident);
    }

    public Incident update(Long id, Incident updated) {
        Incident existing = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Incident not found"));
        existing.setType(updated.getType());
        existing.setDescription(updated.getDescription());
        existing.setStatus(updated.getStatus());
        return repo.save(existing);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new RuntimeException("Incident not found");
        }
        repo.deleteById(id);
    }
}