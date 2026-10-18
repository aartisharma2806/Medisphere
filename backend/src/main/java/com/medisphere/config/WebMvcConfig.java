package com.medisphere.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Spring Web MVC Configuration.
 * Reserved for interceptors, resource handlers, and formatters in subsequent phases.
 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {
    // Phase 2 will introduce request logging and audit interceptors here
}
