package com.medisphere;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

/**
 * MediSphere — Hospital Management System
 * Main Spring Boot Application Entry Point.
 */
@SpringBootApplication
public class MediSphereApplication {

    public static void main(String[] args) {
        SpringApplication.run(MediSphereApplication.class, args);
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
