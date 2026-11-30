@echo off
echo ===================================================================
echo Starting Lab Resource Platform - Spring Boot Backend (PostgreSQL)
echo ===================================================================
echo Profile: postgres
echo Make sure your PostgreSQL database or Cloud instance (Neon/Supabase) is reachable.
echo You can set SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME, and
echo SPRING_DATASOURCE_PASSWORD before running this script if connecting to cloud.
echo ===================================================================
cd /d "%~dp0backend"
call .\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=postgres
pause
