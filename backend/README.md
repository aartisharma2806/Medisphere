# MediSphere — Backend (Java & Spring Boot 3)

The backend for MediSphere is built with **Java 17/21**, **Spring Boot 3**, **Spring Security**, and **Spring Data JPA** connecting to **Supabase PostgreSQL**.

---

## Package Hierarchy (`com.medisphere`)

```
backend/src/main/java/com/medisphere/
├── config/             # CORS configuration & Web MVC interceptors
├── controller/         # REST API Controllers (Auth, Admin, Doctor, Patient, Laboratory)
├── dto/                # Data Transfer Objects & Request/Response payloads
├── entity/             # JPA Entities representing domain tables (User, Doctor, Patient, Appointment)
├── exception/          # Global Exception Handler and custom HTTP status exceptions
├── repository/         # Spring Data JPA Repositories
├── security/           # Spring Security filter chain & Supabase JWT authentication converter
├── service/            # Core business logic service interfaces and implementations
├── validation/         # Custom bean validation annotations and validators
└── MediSphereApplication.java   # Spring Boot entry point
```

---

## Prerequisites

1. **Java JDK 17 or JDK 21+** installed on your workstation.
2. **Apache Maven (v3.8+)** installed or available via wrapper.

---

## Configuration & Environment Variables

Copy the environment template:
```bash
# On Windows PowerShell:
Copy-Item .env.example .env
# Or on standard cmd:
copy .env.example .env
```

Ensure the following variables are configured (either in `.env` or in your system environment):
- `SPRING_DATASOURCE_URL`: PostgreSQL JDBC URL from Supabase (`jdbc:postgresql://db.<project-ref>.supabase.co:5432/postgres?sslmode=require`)
- `SPRING_DATASOURCE_USERNAME`: Supabase database username (default `postgres`)
- `SPRING_DATASOURCE_PASSWORD`: Supabase database password
- `SUPABASE_PROJECT_URL`: Your Supabase Project URL (`https://<project-ref>.supabase.co`)
- `SUPABASE_JWT_SECRET`: JWT Secret from Supabase Dashboard

---

## Running the Application

### Using Maven:
```bash
cd backend
mvn clean spring-boot:run
```

The Spring Boot REST API will be available at:
`http://localhost:8080/api`
