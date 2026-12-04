package com.lab.platform.maintenance.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DowntimeSummaryDto {
    private long totalDowntimeMinutes;
    private double totalDowntimeHours;
    private long totalOpenHoursMinutes;
    private double openHoursDowntimeHours;
    private double openHoursLostPercentage;
    private double percentOpenHoursLost;
    private int totalIncidents;
    private List<EquipmentDowntimeDto> equipmentBreakdown;

    @Data
    @Builder
    public static class EquipmentDowntimeDto {
        private Long equipmentId;
        private String equipmentName;
        private String equipmentCode;
        private String equipmentModel;
        private String departmentName;
        private long downtimeMinutes;
        private double totalDowntimeHours;
        private double openHoursLost;
        private int incidentCount;
        private String currentStatus;
    }
}
