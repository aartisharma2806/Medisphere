# MediSphere — Hospital Management System

MediSphere is a modern, modular, full-stack Hospital Management System designed to streamline operations across hospital administrative staff, doctors, patients, and laboratory personnel. 

Built with an enterprise-grade, clean architecture:
- **Frontend:** React 18 + Vite (SPA)
- **Backend:** Java 17/21 + Spring Boot 3 (REST API)
- **Identity & Authentication:** Supabase Auth (Email/Password & Google OAuth)
- **Database:** Supabase Managed PostgreSQL

---

## Architecture Overview

```
       +-------------------------------------------------------------+
       |                  React Frontend (Vite)                      |
       |  - React Router, Axios, Supabase Client, Role Guards        |
       +------------------------------+------------------------------+
                                      |
                 +--------------------+--------------------+
                 |                                         |
     (1) Authenticate / Get JWT                (2) REST API Calls with
                 |                             Bearer Token (Supabase JWT)
                 v                                         v
       +-------------------+                     +-------------------+
       |   Supabase Auth   |                     |    Spring Boot    |
       | - Email/Password  |                     |  - Spring Web     |
       | - Google OAuth    |                     |  - Spring Security|
       | - Issues JWT      |                     |  - JWT Validator  |
       +-------------------+                     |  - Business Logic |
                                                 +---------+---------+
                                                           |
                                                           | (3) JPA / Hibernate
                                                           |     HikariCP Connection
                                                           v
                                                 +-------------------+
                                                 |    PostgreSQL     |
                                                 | (Supabase Hosted) |
                                                 +-------------------+
```

### Key Principles
1. **Single Source of Truth for Identity:** Supabase Auth securely handles user authentication, password hashing, and OAuth tokens.
2. **Stateless Spring Boot Backend:** Spring Boot acts as a protected REST API layer, validating Supabase JWTs before processing business logic and accessing application tables.
3. **Role-Based Access Control (RBAC):** Users are assigned one of four distinct roles (`ADMIN`, `DOCTOR`, `PATIENT`, `LAB_STAFF`) determining dashboard views and API endpoint authorizations.
4. **Clean Separation of Concerns:** Authentication identity (`auth.users`) is decoupled from hospital domain data (`public.profiles`, `public.doctors`, `public.patients`, etc.).

---

## User Roles

| Role | Responsibilities | Target Dashboard |
| :--- | :--- | :--- |
| **Admin / Receptionist** | Patient admissions, appointment scheduling, billing, staff onboarding | `/admin/dashboard` |
| **Doctor** | Patient consultations, medical history review, digital prescription issuance | `/doctor/dashboard` |
| **Patient** | Appointment booking, personal health records, prescription & lab result downloads | `/patient/dashboard` |
| **Laboratory Staff** | Test sample intake, diagnostic test execution, result reports upload | `/laboratory/dashboard` |

---

## Project Structure

```
MediSphere/
├── frontend/                  # React + Vite application
│   ├── public/                # Static assets (favicons, manifest)
│   ├── src/                   # React source code
│   │   ├── assets/            # CSS, icons, static images
│   │   ├── components/        # Reusable UI components (common, layout, forms)
│   │   ├── config/            # Supabase client and API base URL configurations
│   │   ├── context/           # React Context (AuthContext)
│   │   ├── hooks/             # Custom hooks (useAuth)
│   │   ├── pages/             # Route pages for Auth, Admin, Doctor, Patient, Lab
│   │   ├── routes/            # React Router definitions & Role guards
│   │   ├── services/          # Axios HTTP clients and Auth services
│   │   ├── styles/            # Vanilla CSS design system & global styles
│   │   ├── utils/             # Helper constants and token utilities
│   │   ├── App.jsx            # Top-level application component
│   │   └── main.jsx           # React DOM root entry point
│   ├── .env.example           # Frontend environment variable template
│   ├── index.html             # Single-page application HTML entry
│   ├── package.json           # Frontend dependencies and npm scripts
│   ├── vite.config.js         # Vite bundler configuration
│   └── README.md              # Frontend guide
│
├── backend/                   # Spring Boot 3 Maven application
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/medisphere/
│   │   │   │   ├── config/        # CORS & Web MVC configuration
│   │   │   │   ├── controller/    # REST API endpoints (Auth, Admin, Doctor, etc.)
│   │   │   │   ├── dto/           # Data Transfer Objects & Request/Response bodies
│   │   │   │   ├── entity/        # JPA Entities (User, Doctor, Patient, etc.)
│   │   │   │   ├── exception/     # Global exception handling & custom exceptions
│   │   │   │   ├── repository/    # Spring Data JPA repositories
│   │   │   │   ├── security/      # Spring Security & Supabase JWT decoder/filter
│   │   │   │   ├── service/       # Business logic interfaces & implementations
│   │   │   │   ├── validation/    # Custom request validators
│   │   │   │   └── MediSphereApplication.java  # Main Application Runner
│   │   │   └── resources/
│   │   │       └── application.properties       # Spring application properties
│   │   └── test/java/com/medisphere/            # Unit & Integration tests
│   ├── .env.example           # Backend environment variable template
│   ├── pom.xml                # Maven project object model & dependencies
│   └── README.md              # Backend guide
│
├── docs/                      # Architectural & Engineering Documentation
│   ├── database-design.md     # Relational database schema, entities & ER details
│   └── architecture.md        # Authentication flows & system interactions
│
├── .gitignore                 # Master gitignore for Node, Maven, and credentials
└── README.md                  # This file
```

---

## Prerequisites

Ensure the following tools are installed on your workstation:

1. **Node.js** (v18.x or later recommended; v20+ supported) and **npm** (v9+).
2. **Java Development Kit (JDK)** (JDK 17 or JDK 21 LTS).
3. **Apache Maven** (v3.8+). *If Maven is not installed globally, you can use the Maven wrapper.*
4. **Supabase Account**: A free Supabase project for PostgreSQL and Authentication.

---

## Quick Start (Initial Setup)

### 1. Frontend Setup

```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# Copy environment variables template
copy .env.example .env

# Start Vite development server
npm run dev
```
*Frontend runs by default at `http://localhost:5173`.*

### 2. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Copy environment variables template
copy .env.example .env

# Build and run the Spring Boot application using Maven
mvn clean spring-boot:run
```
*Backend runs by default at `http://localhost:8080`.*

---

## Development Roadmap & Planned Phases

- [x] **Phase 1: Project Architecture & Scaffolding (Current Phase)**
  - Clean directory structure for Frontend and Backend
  - Environment templates (`.env.example`)
  - Supabase client and Spring Security configuration placeholders
  - Database entity specifications and documentation
- [ ] **Phase 2: Authentication & Role Authorization Integration**
  - Supabase Auth integration (Email/Password & Google OAuth)
  - Synchronizing Supabase `auth.users` with `public.profiles`
  - Spring Security Supabase JWT validation filter & SecurityFilterChain
  - Role-based protected routes in React
- [ ] **Phase 3: Core Hospital Entities & Patient Management**
  - Department, Doctor, and Patient profile CRUD operations
  - Spring Data JPA repositories & REST controllers
  - Dynamic registration forms and patient intake workflows
- [ ] **Phase 4: Appointment Scheduling & Doctor Workflows**
  - Appointment booking calendar and status lifecycle
  - Doctor consultation interface and digital prescription generation
- [ ] **Phase 5: Laboratory Management & Diagnostic Workflows**
  - Lab test catalog, sample status tracking, and report upload/download
- [ ] **Phase 6: Billing, Analytics & Administrative Oversight**
  - Admin dashboards, system reporting, and audit logs
- [ ] **Phase 7: End-to-End Testing, Security Hardening & Deployment**
