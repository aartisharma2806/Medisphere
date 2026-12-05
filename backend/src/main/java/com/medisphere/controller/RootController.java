package com.medisphere.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public Root & Health Check Controller.
 * Provides a welcome response when visiting http://localhost:8080 in a browser.
 */
@RestController
public class RootController {

    @GetMapping(value = {"/", "/api"}, produces = "application/json")
    public ResponseEntity<Map<String, Object>> root() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", "ONLINE");
        response.put("application", "MediSphere — Hospital Management System REST API");
        response.put("version", "1.0.0");
        response.put("environment", "Development");

        Map<String, String> links = new LinkedHashMap<>();
        links.put("Frontend App", "http://localhost:5173");
        links.put("API Root", "http://localhost:8080/");
        links.put("Admin API", "http://localhost:8080/api/admin/dashboard");
        links.put("Doctor API", "http://localhost:8080/api/doctor/dashboard");
        links.put("Patient API", "http://localhost:8080/api/patient/dashboard");
        links.put("Laboratory API", "http://localhost:8080/api/laboratory/dashboard");

        response.put("links", links);
        response.put("timestamp", OffsetDateTime.now());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/public/status")
    public ResponseEntity<Map<String, Object>> status() {
        return root();
    }

    @GetMapping("/api/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", "UP");
        response.put("application", "MediSphere — Hospital Management System REST API");
        response.put("environment", "Development");
        response.put("timestamp", OffsetDateTime.now());
        return ResponseEntity.ok(response);
    }
}
