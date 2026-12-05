package com.medisphere;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

/**
 * Basic context loads verification test.
 * Uses mock placeholder properties to verify Spring ApplicationContext initialization
 * without requiring an active PostgreSQL or Supabase cloud connection during tests.
 */
@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5432/testdb",
    "spring.datasource.username=postgres",
    "spring.datasource.password=test",
    "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
    "spring.jpa.hibernate.ddl-auto=none",
    "supabase.project.url=https://placeholder.supabase.co",
    "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
    "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json"
})
class MediSphereApplicationTests {

    @Test
    void contextLoads() {
        // Verifies the Spring context structure
    }
}
