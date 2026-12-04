# Build Stage
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /workspace

# Copy maven wrapper and pom.xml first for layer caching
COPY pom.xml .
COPY .mvn .mvn
COPY mvnw .
COPY mvnw.cmd .

# Ensure mvnw has executable permission
RUN chmod +x mvnw

# Copy source code and package application fat JAR
COPY src src
RUN ./mvnw clean package -DskipTests

# Runtime Stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Add unprivileged user and prepare writable directories
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
  && mkdir -p /app/uploads /app/data \
  && chown -R appuser:appgroup /app
USER appuser

# Copy built JAR from builder stage
COPY --from=builder /workspace/target/*.jar app.jar

# Expose Spring Boot HTTP port
EXPOSE 8080

# Configure JVM memory limits suitable for container runtime
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

# Cloud readiness / liveness healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
