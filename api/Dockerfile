# 使用 Maven 构建 Spring Boot 服务，并将可执行包放入 Java 运行镜像。
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/xunwu-api.jar app.jar
USER 10001
ENTRYPOINT ["java", "-jar", "app.jar"]
