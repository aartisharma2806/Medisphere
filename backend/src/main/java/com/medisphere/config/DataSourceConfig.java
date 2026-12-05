package com.medisphere.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;

/**
 * Resilient Dynamic DataSource Configuration.
 * Automatically connects to Supabase PostgreSQL when credentials are provided.
 * Gracefully falls back to in-memory H2 if credentials are not yet configured in production secrets,
 * preventing connection failure cascades and 500 errors on startup.
 */
@Configuration
public class DataSourceConfig {

    private static final Logger log = LoggerFactory.getLogger(DataSourceConfig.class);

    @Value("${spring.datasource.url:}")
    private String url;

    @Value("${spring.datasource.username:}")
    private String username;

    @Value("${spring.datasource.password:}")
    private String password;

    private volatile boolean usingH2Fallback = false;

    public boolean isUsingH2Fallback() {
        return usingH2Fallback;
    }

    @Bean
    @Primary
    public DataSource dataSource() {
        HikariConfig config = new HikariConfig();
        boolean hasPassword = password != null && !password.isBlank() && !password.startsWith("your-");
        boolean isPostgres = url != null && url.startsWith("jdbc:postgresql:");

        if (isPostgres && !hasPassword) {
            log.warn("================================================================================");
            log.warn("PostgreSQL URL configured, but database password is not yet set in environment.");
            log.warn("Safely falling back to in-memory H2 database to preserve application uptime.");
            log.warn("Supply SPRING_DATASOURCE_PASSWORD to connect to live Supabase PostgreSQL.");
            log.warn("================================================================================");
            config.setJdbcUrl("jdbc:h2:mem:medispheredb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL");
            config.setUsername("sa");
            config.setPassword("");
            config.setDriverClassName("org.h2.Driver");
            this.usingH2Fallback = true;
        } else if (url != null && !url.isBlank()) {
            log.info("Connecting to primary database: {}", sanitizeUrl(url));
            config.setJdbcUrl(url);
            config.setUsername(username != null && !username.isBlank() ? username : "postgres");
            config.setPassword(password != null ? password : "");
            this.usingH2Fallback = false;
        } else {
            log.info("No datasource URL supplied. Initializing in-memory H2 PostgreSQL mode.");
            config.setJdbcUrl("jdbc:h2:mem:medispheredb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL");
            config.setUsername("sa");
            config.setPassword("");
            config.setDriverClassName("org.h2.Driver");
            this.usingH2Fallback = true;
        }

        config.setPoolName("MediSphereHikariPool");
        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        config.setIdleTimeout(30000);
        config.setConnectionTimeout(5000);
        config.setInitializationFailTimeout(-1);

        return new HikariDataSource(config);
    }

    private String sanitizeUrl(String jdbcUrl) {
        if (jdbcUrl == null) return "null";
        // Hide password if embedded in query or URL
        return jdbcUrl.replaceAll("password=[^&;]+", "password=***");
    }
}
