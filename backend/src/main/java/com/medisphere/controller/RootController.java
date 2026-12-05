package com.medisphere.controller;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public Root & Health Check Controller.
 * Serves the built SPA frontend at `/` for browser requests while preserving
 * JSON API status responses at `/`, `/api`, `/api/public/status`, and `/api/health`.
 */
@RestController
public class RootController {

    private static final String STATIC_INDEX_PATH = "static/index.html";

    /**
     * Serves the frontend SPA entrypoint for browser/HTML requests and falls back
     * to the API status payload when JSON is explicitly requested or static assets are absent.
     */
    @GetMapping("/")
    public ResponseEntity<?> landingOrRoot(
            @RequestHeader(value = HttpHeaders.ACCEPT, required = false) String acceptHeader) throws IOException {
        boolean wantsJson = acceptHeader != null
                && acceptHeader.contains(MediaType.APPLICATION_JSON_VALUE)
                && !acceptHeader.contains(MediaType.TEXT_HTML_VALUE);

        if (!wantsJson) {
            ClassPathResource indexHtml = new ClassPathResource(STATIC_INDEX_PATH);
            if (indexHtml.exists() && indexHtml.isReadable()) {
                String html = indexHtml.getContentAsString(StandardCharsets.UTF_8);
                return ResponseEntity.ok()
                        .contentType(MediaType.TEXT_HTML)
                        .body(html);
            }
            if (acceptHeader != null
                    && acceptHeader.contains(MediaType.TEXT_HTML_VALUE)
                    && !acceptHeader.contains(MediaType.ALL_VALUE)) {
                return ResponseEntity.ok()
                        .contentType(MediaType.TEXT_HTML)
                        .body("<!DOCTYPE html><html><body><h1>MediSphere API Online</h1>"
                                + "<p>Status endpoint: <a href=\"/api/public/status\">/api/public/status</a></p>"
                                + "</body></html>");
            }
        }

        return root();
    }

    @GetMapping(value = "/api", produces = MediaType.APPLICATION_JSON_VALUE)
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
