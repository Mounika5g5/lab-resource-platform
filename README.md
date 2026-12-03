# Intelligent Laboratory Equipment Sharing & Resource Utilization Optimization Platform

A full-stack, multi-institution laboratory resource management platform built with **Java 21**, **Spring Boot 3.4**, **React 18**, and **PostgreSQL**, enabling conflict-free instrument scheduling, real-time status monitoring, inter-institutional resource sharing, maintenance & ISO calibration tracking, automated usage billing, and multi-format reporting.

---

## Live Deployment

- **Live Web Application (Vercel):** https://lab-resource-platform.vercel.app/
- **Architecture:** React 18 (Vite + Tailwind CSS) on **Vercel** → Dockerized Spring Boot 3 REST & WebSocket API on **Render** → Managed PostgreSQL 16 on **Neon** (with Flyway migrations)

---

## Key Capabilities (Milestones 1–3)

### 1. Authentication & 6-Role Access Control (RBAC)
- **Stateless JWT Authentication** (JJWT HS512) with BCrypt password hashing and strict `@PreAuthorize` backend enforcement + UI role trimming (`Navbar`, `RoleGuard`, `ProtectedRoute`).
- **Single Seeded Administrator (`SYSTEM_ADMIN`):** Provisioned and synchronized from environment variables (`SYSTEM_ADMIN_EMAIL` / `SYSTEM_ADMIN_PASSWORD`, default `admin@lab.edu` / `Admin@123456`) with `SEED_SAMPLE_USERS=false`.
- **Self-Service Role Registration:** Users can register under their Institution and Department for:
  - `RESEARCHER_STUDENT` (Student / Researcher)
  - `LAB_TECHNICIAN` (Lab Technician)
  - `LAB_MANAGER` (Lab Manager)
  - `DEPARTMENT_HEAD` (Department Head — requires department selection)
  - `INSTITUTION_ADMIN` (Institution Administrator)
  - *(Public registration for `SYSTEM_ADMIN` is disabled.)*

### 2. Conflict-Free Reservations, Live Monitoring & Waitlists
- **Dynamic Catalog Filtering:** Search by keyword, category, operational status, institution, and department via Spring Data JPA `Specification` queries.
- **Collision Detection & Pessimistic Locking:** Uses `LockModeType.PESSIMISTIC_WRITE` to prevent concurrent double-bookings (returning `HTTP 409 Conflict`).
- **Approval Queues & Recurring Series:** Manager/admin approval workflows (`PENDING_APPROVAL` → `CONFIRMED` / `REJECTED`) and recurring booking series preview/creation.
- **Check-In / Check-Out & Real-Time WebSockets:** Live session tracking pushes instant status updates (`AVAILABLE` ↔ `BOOKED` ↔ `UNDER_MAINTENANCE`) over **STOMP/SockJS WebSockets** (`/ws-lab-direct`, `/ws-lab`).
- **Automated Smart Waitlist:** Early check-outs and cancellations emit `ReleasedTimeEvent` to notify and offer freed slots to eligible waitlisted users.

### 3. Inter-Institutional Resource Sharing
- Bilateral **Sharing Agreements (MOUs)**, published **Sharing Listings**, and a 2-step **Home & Host Institution Approval** flow generating time-bound **Access Grants**.

### 4. Maintenance, Work Orders & ISO Calibration
- **Maintenance Requests & Work Orders:** Researchers report issues; managers assign work orders (`WO-YYYY-XXXXXX`); technicians transition instruments to `UNDER_MAINTENANCE`, log service notes & repair costs, and restore availability while recording downtime minutes.
- **Preventive Maintenance Schedules:** Recurring PM tracking with due windows.
- **ISO/IEC 17025 Calibration Records:** Tracks calibration dates, next due dates, metrology personnel, and compliance statuses (`VALID`, `EXPIRING_SOON`, `EXPIRED`).

### 5. Automated Usage Billing, Budgets & Reports
- **Automated Usage Charges & Department Budgets:** Check-out automatically logs billable duration into `UsageCharge` records and updates department budget spend.
- **Invoice Lifecycle:** Managers aggregate unbilled usage charges by department, equipment, and date range into Draft Invoices (`INV-YYYY-XXXXXX`), issue them, mark them paid, and export PDF invoices.
- **Analytics & Multi-Format Export:** Role-scoped dashboards (`ResearcherDashboard`, `ManagerDashboard`, `InstitutionDashboard`) and 5 analytical reports (`EQUIPMENT_UTILIZATION`, `MAINTENANCE_DOWNTIME`, `FINANCIAL_BILLING`, `CALIBRATION_STATUS`, `INTER_INSTITUTIONAL_SHARING`) exportable as **PDF** (OpenPDF), **Excel `.xlsx`** (Apache POI), and **CSV**.

---

## Project Structure (Modular Monolith)

```text
SpringBoard_Internship/
├── backend/
│   ├── Dockerfile                     # Multi-stage JDK 21 -> JRE 21 Alpine image
│   ├── pom.xml                        # Spring Boot 3.4.3, JPA, Security, WebSocket, Flyway, OpenPDF, POI
│   └── src/main/
│       ├── java/com/lab/platform/
│       │   ├── auth/                  # JWT auth, 6-role RBAC, User & registration endpoints
│       │   ├── institution/           # Institutions & Departments management
│       │   ├── equipment/             # Equipment inventory, status transitions, Specification search
│       │   ├── booking/               # Reservations, pessimistic locking, approvals, recurring series
│       │   ├── waitlist/              # Automated queue promotion on released time slots
│       │   ├── sharing/               # Inter-institution listings, MOUs, 2-step access requests
│       │   ├── usage/                 # Check-in/check-out logs & WebSocket status publisher
│       │   ├── analytics/             # Utilization metrics, snapshots & operating hours
│       │   ├── dashboard/             # Role-specific KPI aggregations
│       │   ├── maintenance/           # Maintenance requests, PM schedules & work orders
│       │   ├── technician/            # Technician task assignments & workload
│       │   ├── calibration/           # ISO calibration records & compliance alerts
│       │   ├── billing/               # Usage charges, department budgets & PDF invoices
│       │   ├── report/                # Report registry & PDF / Excel / CSV exporters
│       │   ├── notification/          # In-app notification center & preferences
│       │   ├── storage/               # File upload storage service
│       │   ├── common/                # ApiResponse wrapper, custom exceptions & GlobalExceptionHandler
│       │   └── config/                # SecurityConfig, WebSocketConfig, DataInitializer
│       └── resources/
│           ├── application.yml        # Default config (H2 file DB for local dev + env overrides)
│           ├── application-postgres.yml # Production PostgreSQL + HikariCP + Flyway config
│           └── db/migration/          # Flyway SQL scripts (V1__initial_schema.sql, V2__add_performance_indexes.sql)
├── frontend/
│   ├── Dockerfile                     # Node 22 build -> Nginx Alpine SPA + reverse proxy
│   ├── nginx.conf                     # SPA routing + /api and /ws-lab proxy rules
│   ├── vercel.json                    # SPA rewrite rules for Vercel hosting
│   ├── package.json                   # React 18, Vite 5, Tailwind CSS, FullCalendar, Recharts, STOMP
│   └── src/
│       ├── api/                       # Axios client, domain APIs & WebSocket manager
│       ├── context/                   # AuthContext (JWT session & role state)
│       ├── components/                # Navbar, ProtectedRoute, RoleGuard, calendars, modals
│       ├── utils/                     # Role evaluation & permission helpers
│       └── pages/                     # 35+ role-guarded pages across Catalog, Bookings, Maintenance, Billing & Reports
├── docker-compose.yml                 # Full 3-container local/VM stack (postgres + backend + frontend)
├── run-backend.bat / run-backend.ps1  # Quick Windows backend launcher (H2 local DB)
└── run-frontend.bat / run-frontend.ps1 # Quick Windows frontend launcher
```

---

## Running Locally

### Option A: Standard Local Development (H2 Persistent File Database)

1. **Start Backend** (runs on `http://localhost:8080`, H2 console at `/h2-console`):
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
   *(Or run `.\run-backend.bat` from the root directory on Windows.)*

2. **Start Frontend** (runs on `http://localhost:5173`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   *(Or run `.\run-frontend.bat` from the root directory on Windows.)*

### Option B: Full Docker Compose Stack (PostgreSQL + Backend + Frontend)

```bash
docker compose up -d --build
```
Access the app at **`http://localhost:5173`**.

---

## Production Environment Variables

Configure these environment variables when deploying the backend (`SPRING_PROFILES_ACTIVE=postgres`):

| Variable | Purpose |
| :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Set to `postgres` for PostgreSQL + Flyway migrations |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL (e.g., `jdbc:postgresql://<host>:5432/<db>?sslmode=require`) |
| `SPRING_DATASOURCE_USERNAME` | PostgreSQL username |
| `SPRING_DATASOURCE_PASSWORD` | PostgreSQL password |
| `JWT_SECRET` | 256-bit+ secret key for signing JWT tokens |
| `JWT_EXPIRATION_MS` | Token lifetime in milliseconds (default `86400000`) |
| `SYSTEM_ADMIN_EMAIL` | Seeded System Administrator email (default `admin@lab.edu`) |
| `SYSTEM_ADMIN_PASSWORD` | Seeded System Administrator password |
| `SEED_SAMPLE_USERS` | Keep `false` in production so only System Admin is seeded |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin URL (e.g., `https://lab-resource-platform.vercel.app`) |

Frontend (`Vercel` / `.env.production`):
- `VITE_API_URL=https://<your-backend-host>/api`
- `VITE_WS_URL=wss://<your-backend-host>/ws-lab-direct`

---

## Automated Tests & Production Builds

- **Backend Unit Tests (9 tests in `AuthServiceTest` & `BookingServiceTest`):**
  ```powershell
  cd backend
  .\mvnw.cmd test
  ```
- **Frontend Production Build:**
  ```powershell
  cd frontend
  npm run build
  ```
