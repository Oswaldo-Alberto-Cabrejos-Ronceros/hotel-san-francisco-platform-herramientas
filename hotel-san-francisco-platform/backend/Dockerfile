# ==============================================================================
# Stage 1: Build con Maven + Eclipse Temurin 21 JDK
# ==============================================================================
FROM maven:3.9.7-eclipse-temurin-21-alpine AS builder
WORKDIR /app

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B clean package -DskipTests

# ==============================================================================
# Stage 2: Runtime ligero con Eclipse Temurin 21 JRE para Cloud Run
# ==============================================================================
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/target/*.jar app.jar

USER appuser

# Cloud Run inyecta la variable de entorno PORT dinámicamente
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Dserver.port=${PORT} -jar app.jar"]
