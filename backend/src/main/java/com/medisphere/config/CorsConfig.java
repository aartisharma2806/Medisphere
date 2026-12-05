package com.medisphere.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Global Cross-Origin Resource Sharing (CORS) Configuration.
 * Allows the React Vite frontend and production origins to communicate with Spring Boot endpoints.
 */
@Configuration
public class CorsConfig {

    @Value("${medisphere.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Value("${medisphere.app.url:https://medisphere.antideploy.app}")
    private String appUrl;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        List<String> originPatterns = new ArrayList<>();
        originPatterns.add("http://localhost:*");
        originPatterns.add("https://localhost:*");
        originPatterns.add("http://127.0.0.1:*");
        originPatterns.add("https://*.antideploy.app");
        originPatterns.add("https://antideploy.app");
        
        if (allowedOrigins != null && !allowedOrigins.isBlank()) {
            for (String origin : allowedOrigins.split(",")) {
                String trimmed = origin.trim();
                if (!trimmed.isEmpty() && !originPatterns.contains(trimmed)) {
                    originPatterns.add(trimmed);
                }
            }
        }
        
        if (appUrl != null && !appUrl.isBlank() && !originPatterns.contains(appUrl.trim())) {
            originPatterns.add(appUrl.trim());
        }

        configuration.setAllowedOriginPatterns(originPatterns);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setExposedHeaders(Arrays.asList("Authorization", "Content-Type", "Content-Disposition"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
