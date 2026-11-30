package com.lab.platform.dashboard;

import com.lab.platform.technician.TechnicianWorkloadDto;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ManagerDashboardDto {
    private int totalEquipment;
    private int availableCount;
    private int bookedCount;
    private int underMaintenanceCount;
    private int outOfServiceCount;
    private double currentUtilizationRate; // % booked or in use
    private int pendingBookingApprovals;
    private int pendingMaintenanceRequests;
    private int activeWorkOrders;
    private int overdueWorkOrders;
    private int calibrationDueCount;
    private List<AttentionItem> equipmentRequiringAttention;
    private List<TechnicianWorkloadDto> technicianWorkload;

    @Data
    @Builder
    public static class AttentionItem {
        private Long equipmentId;
        private String equipmentName;
        private String assetTag;
        private String issueType; // "CALIBRATION_DUE", "MAINTENANCE_OVERDUE", "HIGH_FAILURE_RATE"
        private String details;
        private String urgency; // "HIGH", "MEDIUM", "LOW"
    }
}
