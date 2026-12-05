package com.medisphere;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

/**
 * MediSphere — Hospital Management System
 * Main Spring Boot Application Entry Point.
 */
@SpringBootApplication
public class MediSphereApplication {

    public static void main(String[] args) {
        loadLocalEnvFileIfPresent();
        SpringApplication.run(MediSphereApplication.class, args);
    }

    /**
     * Loads key=value pairs from local .env files (when launching Spring Boot outside Docker/shell scripts)
     * without overriding already-defined OS environment variables or JVM system properties.
     */
    private static void loadLocalEnvFileIfPresent() {
        List<Path> candidates = List.of(
                Paths.get(".env"),
                Paths.get("backend", ".env")
        );
        for (Path candidate : candidates) {
            if (!Files.isRegularFile(candidate)) {
                continue;
            }
            try {
                for (String rawLine : Files.readAllLines(candidate, StandardCharsets.UTF_8)) {
                    String line = rawLine.trim();
                    if (line.isEmpty() || line.startsWith("#")) {
                        continue;
                    }
                    if (line.startsWith("export ")) {
                        line = line.substring("export ".length()).trim();
                    }
                    int eqIndex = line.indexOf('=');
                    if (eqIndex <= 0) {
                        continue;
                    }
                    String key = line.substring(0, eqIndex).trim();
                    String value = line.substring(eqIndex + 1).trim();
                    if ((value.startsWith("\"") && value.endsWith("\"") && value.length() >= 2)
                            || (value.startsWith("'") && value.endsWith("'") && value.length() >= 2)) {
                        value = value.substring(1, value.length() - 1);
                    }
                    if (!key.isEmpty() && System.getenv(key) == null && System.getProperty(key) == null) {
                        System.setProperty(key, value);
                    }
                }
                break;
            } catch (IOException ex) {
                System.err.println("[MediSphere] Warning: Could not read local env file " + candidate + ": " + ex.getMessage());
            }
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        System.out.println("\n" +
            "==========================================================\n" +
            "  MediSphere Backend API is ONLINE and Ready!\n" +
            "  --------------------------------------------------------\n" +
            "  Backend API Root:   http://localhost:8080/\n" +
            "  API Health Status:  http://localhost:8080/api/public/status\n" +
            "  Frontend Client:    http://localhost:5173/\n" +
            "==========================================================\n");
    }
}
