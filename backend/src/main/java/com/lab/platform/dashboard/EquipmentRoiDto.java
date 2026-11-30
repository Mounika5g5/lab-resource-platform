package com.lab.platform.dashboard;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class EquipmentRoiDto {
    private Long equipmentId;
    private String equipmentName;
    private String category;
    private BigDecimal purchaseCost;
    private BigDecimal totalUsageRevenue;
    private BigDecimal totalMaintenanceCost;
    private BigDecimal netReturn;
    private double roiPercentage; // (netReturn / purchaseCost) * 100
    private long totalUsageHours;
    private long totalDowntimeHours;
    private String lifecycleStage; // "NEW", "STABLE", "HIGH_MAINTENANCE", "RETIREMENT_CANDIDATE"
}
