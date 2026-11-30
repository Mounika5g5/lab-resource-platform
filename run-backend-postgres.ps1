Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Starting Lab Resource Platform - Spring Boot Backend (PostgreSQL)" -ForegroundColor Cyan
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Active Profile: postgres" -ForegroundColor Green
Write-Host "Make sure your PostgreSQL database or Cloud instance (Neon/Supabase) is reachable." -ForegroundColor Yellow
Write-Host "Environment variables: SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME, SPRING_DATASOURCE_PASSWORD" -ForegroundColor Gray
Write-Host "===================================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\backend"
& .\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=postgres
