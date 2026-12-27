# Builds the Spring Boot app. The tests run separately, with ./mvnw test.
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
# Download the libraries in their own layer, so a code change doesn't download them again.
COPY pom.xml .
RUN mvn --batch-mode dependency:go-offline
COPY src src
RUN mvn --batch-mode package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/todo-app-*.jar app.jar
USER nobody
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
