package com.lab.platform.maintenance.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DowntimeSummaryDto {
    private long totalDowntimeMinutes;
    private long totalOpenHoursMinutes;
    private double openHoursLostPercentage;
    private int totalIncidents;
    private List<EquipmentDowntimeDto> equipmentBreakdown;

    @Data
    @Builder
    public static class EquipmentDowntimeDto {
        private Long equipmentId;
        private String equipmentName;
        private String equipmentModel;
        private long downtimeMinutes;
        private int incidentCount;
        private String currentStatus;
    }
}
