package com.lab.platform.dashboard;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class EquipmentRecommendationDto {
    private Long equipmentId;
    private String name;
    private String category;
    private String modelNumber;
    private String locationRoom;
    private BigDecimal hourlyRate;
    private String recommendationReason; // e.g. "Popular in your department", "Matches your recent spectroscopy research"
}
