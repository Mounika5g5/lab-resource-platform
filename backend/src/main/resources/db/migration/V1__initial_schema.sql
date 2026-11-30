-- ==============================================================================
-- Flyway Database Migration: V1__initial_schema.sql
-- Intelligent Laboratory Equipment Sharing & Resource Optimization Platform
-- Full Baseline Schema for PostgreSQL (25 Core Entities)
-- ==============================================================================

-- 1. INSTITUTIONS
CREATE TABLE IF NOT EXISTS institutions (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    address VARCHAR(255),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(20) NOT NULL,
    institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. USERS
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(255),
    role VARCHAR(30) NOT NULL,
    institution_id BIGINT REFERENCES institutions(id) ON DELETE SET NULL,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_url VARCHAR(255),
    reset_password_token VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. EQUIPMENT
CREATE TABLE IF NOT EXISTS equipment (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    asset_tag VARCHAR(100) NOT NULL UNIQUE,
    manufacturer VARCHAR(255),
    model_number VARCHAR(255),
    serial_number VARCHAR(255),
    category VARCHAR(255) NOT NULL,
    tags VARCHAR(255),
    description VARCHAR(2000),
    specifications VARCHAR(2000),
    location_room VARCHAR(255),
    status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
    hourly_rate NUMERIC(10, 2) DEFAULT 0.00,
    purchase_date DATE,
    purchase_cost NUMERIC(12, 2),
    requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
    requires_training BOOLEAN NOT NULL DEFAULT FALSE,
    sharable_inter_institution BOOLEAN NOT NULL DEFAULT FALSE,
    institution_id BIGINT REFERENCES institutions(id) ON DELETE SET NULL,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    qr_code_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    purpose VARCHAR(1000) NOT NULL,
    notes VARCHAR(1000),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
    approved_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    rejection_reason VARCHAR(255),
    cancellation_reason VARCHAR(255),
    recurrence_id VARCHAR(255),
    sharing_agreement_id BIGINT,
    estimated_fee NUMERIC(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. WAITLIST ENTRIES
CREATE TABLE IF NOT EXISTS waitlist_entries (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_start_time TIMESTAMP NOT NULL,
    requested_end_time TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'WAITING',
    offered_at TIMESTAMP,
    offer_expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. SHARING LISTINGS
CREATE TABLE IF NOT EXISTS sharing_listings (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL UNIQUE REFERENCES equipment(id) ON DELETE CASCADE,
    fee_per_hour NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    external_share_percentage INTEGER NOT NULL DEFAULT 20,
    min_notice_hours INTEGER NOT NULL DEFAULT 24,
    max_booking_hours INTEGER NOT NULL DEFAULT 4,
    terms_and_conditions VARCHAR(2000),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. SHARING AGREEMENTS
CREATE TABLE IF NOT EXISTS sharing_agreements (
    id BIGSERIAL PRIMARY KEY,
    agreement_number VARCHAR(64) NOT NULL UNIQUE,
    provider_institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    consumer_institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    fee_per_hour NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    billing_terms VARCHAR(1000),
    revocation_reason VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. ACCESS REQUESTS
CREATE TABLE IF NOT EXISTS access_requests (
    id BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES sharing_listings(id) ON DELETE CASCADE,
    requester_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requester_institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    purpose VARCHAR(1000) NOT NULL,
    estimated_usage_hours INTEGER NOT NULL DEFAULT 10,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_HOME_APPROVAL',
    home_admin_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    home_decision_notes VARCHAR(1000),
    host_admin_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    host_decision_notes VARCHAR(1000),
    valid_from DATE,
    valid_to DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. ACCESS GRANTS
CREATE TABLE IF NOT EXISTS access_grants (
    id BIGSERIAL PRIMARY KEY,
    agreement_id BIGINT NOT NULL REFERENCES sharing_agreements(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. USAGE LOGS
CREATE TABLE IF NOT EXISTS usage_logs (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    actual_start_time TIMESTAMP NOT NULL,
    actual_end_time TIMESTAMP,
    usage_type VARCHAR(20) NOT NULL DEFAULT 'INTERNAL',
    fee_charged NUMERIC(10, 2),
    remarks VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. DAILY UTILIZATION SNAPSHOTS
CREATE TABLE IF NOT EXISTS daily_utilization_snapshots (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL,
    department_id BIGINT,
    institution_id BIGINT,
    snapshot_date DATE NOT NULL,
    available_minutes BIGINT NOT NULL DEFAULT 0,
    used_minutes BIGINT NOT NULL DEFAULT 0,
    utilization_rate NUMERIC(6, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_snapshot_equipment_date UNIQUE (equipment_id, snapshot_date)
);

-- 13. EQUIPMENT OPERATING HOURS
CREATE TABLE IF NOT EXISTS equipment_operating_hours (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL,
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_equipment_operating_day UNIQUE (equipment_id, day_of_week)
);

-- 14. MAINTENANCE REQUESTS
CREATE TABLE IF NOT EXISTS maintenance_requests (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    priority VARCHAR(30) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    resolution_notes VARCHAR(2000),
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. PREVENTIVE MAINTENANCE SCHEDULES
CREATE TABLE IF NOT EXISTS preventive_maintenance_schedules (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(2000),
    repeat_period_days INTEGER NOT NULL DEFAULT 90,
    last_completed_date DATE,
    next_due_date DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 16. WORK ORDERS
CREATE TABLE IF NOT EXISTS work_orders (
    id BIGSERIAL PRIMARY KEY,
    work_order_number VARCHAR(50) NOT NULL UNIQUE,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
    type VARCHAR(30) NOT NULL DEFAULT 'CORRECTIVE',
    title VARCHAR(255),
    description VARCHAR(2000),
    priority VARCHAR(30) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    assigned_technician_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    maintenance_request_id BIGINT REFERENCES maintenance_requests(id) ON DELETE SET NULL,
    preventive_schedule_id BIGINT REFERENCES preventive_maintenance_schedules(id) ON DELETE SET NULL,
    scheduled_date TIMESTAMP,
    expected_end_date TIMESTAMP,
    actual_start_date TIMESTAMP,
    actual_end_date TIMESTAMP,
    downtime_minutes BIGINT,
    cost NUMERIC(12, 2) DEFAULT 0.00,
    resolution_notes VARCHAR(2000),
    cancellation_reason VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 17. WORK ORDER SERVICE LOGS
CREATE TABLE IF NOT EXISTS work_order_service_logs (
    id BIGSERIAL PRIMARY KEY,
    work_order_id BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    author_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    note VARCHAR(2000) NOT NULL,
    previous_status VARCHAR(30),
    new_status VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 18. CALIBRATION RECORDS
CREATE TABLE IF NOT EXISTS calibration_records (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    calibration_date DATE NOT NULL,
    next_due_date DATE NOT NULL,
    performed_by VARCHAR(255),
    certificate_url VARCHAR(255),
    notes VARCHAR(2000),
    work_order_id BIGINT REFERENCES work_orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 19. DEPARTMENT BUDGETS
CREATE TABLE IF NOT EXISTS department_budgets (
    id BIGSERIAL PRIMARY KEY,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    fiscal_year INTEGER NOT NULL,
    allocated_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    spent_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_dept_budget_year UNIQUE (department_id, fiscal_year)
);

-- 20. INVOICES
CREATE TABLE IF NOT EXISTS invoices (
    id BIGSERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    recipient_institution_id BIGINT REFERENCES institutions(id) ON DELETE SET NULL,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    recipient_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    period_start DATE,
    period_end DATE,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    notes VARCHAR(2000),
    issued_at TIMESTAMP,
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 21. USAGE CHARGES
CREATE TABLE IF NOT EXISTS usage_charges (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    invoice_id BIGINT REFERENCES invoices(id) ON DELETE SET NULL,
    duration_minutes BIGINT NOT NULL,
    hourly_rate NUMERIC(10, 2) NOT NULL,
    total_cost NUMERIC(10, 2) NOT NULL,
    charge_type VARCHAR(30) NOT NULL DEFAULT 'INTERNAL',
    billed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 22. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    type VARCHAR(50) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    link_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 23. NOTIFICATION PREFERENCES
CREATE TABLE IF NOT EXISTS notification_preferences (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    push_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    booking_reminders BOOLEAN NOT NULL DEFAULT TRUE,
    maintenance_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    billing_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 24. PUSH DEVICE TOKENS
CREATE TABLE IF NOT EXISTS push_device_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL,
    device_type VARCHAR(50),
    last_used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 25. NOTIFICATION DELIVERIES
CREATE TABLE IF NOT EXISTS notification_deliveries (
    id BIGSERIAL PRIMARY KEY,
    notification_id BIGINT NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    delivered_at TIMESTAMP,
    error_message VARCHAR(1000)
);
