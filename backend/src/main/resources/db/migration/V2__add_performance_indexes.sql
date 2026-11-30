-- ==============================================================================
-- Flyway Database Migration: V2__add_performance_indexes.sql
-- Intelligent Laboratory Equipment Sharing & Resource Optimization Platform
-- Production Composite Indexes for High-Concurrency Query Optimization
-- ==============================================================================

-- 1. BOOKINGS: Accelerate slot collision detection and calendar views
CREATE INDEX IF NOT EXISTS idx_bookings_collision 
    ON bookings (equipment_id, status, start_time, end_time);

CREATE INDEX IF NOT EXISTS idx_bookings_user_start 
    ON bookings (user_id, start_time DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_equipment_window 
    ON bookings (equipment_id, start_time, end_time);

-- 2. EQUIPMENT: Accelerate catalog search and status filtering
CREATE INDEX IF NOT EXISTS idx_equipment_filter 
    ON equipment (institution_id, department_id, status);

CREATE INDEX IF NOT EXISTS idx_equipment_category 
    ON equipment (category, status);

-- 3. WAITLIST: Accelerate FIFO queue ordering and active offer lookups
CREATE INDEX IF NOT EXISTS idx_waitlist_queue 
    ON waitlist_entries (equipment_id, status, created_at);

-- 4. MAINTENANCE & WORK ORDERS: Accelerate queue triage and technician workbenches
CREATE INDEX IF NOT EXISTS idx_maintenance_equipment 
    ON maintenance_requests (equipment_id, status);

CREATE INDEX IF NOT EXISTS idx_maintenance_user 
    ON maintenance_requests (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_work_orders_tech 
    ON work_orders (assigned_technician_id, status);

CREATE INDEX IF NOT EXISTS idx_work_orders_equipment 
    ON work_orders (equipment_id, status);

-- 5. BILLING & FINANCIALS: Accelerate unbilled charges aggregation and invoices
CREATE INDEX IF NOT EXISTS idx_usage_charges_user_billed 
    ON usage_charges (user_id, billed);

CREATE INDEX IF NOT EXISTS idx_usage_charges_dept_billed 
    ON usage_charges (department_id, billed);

CREATE INDEX IF NOT EXISTS idx_invoices_dept 
    ON invoices (department_id, status);

-- 6. NOTIFICATIONS: Accelerate live unread badge counts and recent alerts
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
    ON notifications (user_id, is_read, created_at DESC);
