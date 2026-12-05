# ==============================================================================
# MediSphere Multi-Stage Production Container Build
# ==============================================================================

# Stage 1: Build the React + Vite frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./

# Production environment variables for Vite bundle build
ENV VITE_SUPABASE_URL=https://yvdibdxbkjzydzdcbddh.supabase.co
ENV VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl2ZGliZHhia2p6eWR6ZGNiZGRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMzk1MDgsImV4cCI6MjEwNzkxNTUwOH0.hIkJoo-NLI15LCnrfir4GWxZ6oIJ7oJ57Hyn4lVQ658
ENV VITE_API_BASE_URL=/api

RUN npm run build

# Stage 2: Build the Spring Boot backend
FROM maven:3.9-eclipse-temurin-17-alpine AS backend-builder
WORKDIR /app/backend

COPY backend/pom.xml ./
COPY backend/src ./src

# Integrate frontend static bundle into Spring Boot classpath static assets
COPY --from=frontend-builder /app/frontend/dist ./src/main/resources/static

RUN mvn clean package -DskipTests

# Stage 3: Minimal secure JRE runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

COPY --from=backend-builder /app/backend/target/medisphere-backend-0.0.1-SNAPSHOT.jar app.jar

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]
