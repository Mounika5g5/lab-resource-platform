package com.lab.platform.dashboard;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProcurementRecommendationDto {
    private String category;
    private String recommendationType; // "ACQUIRE_ADDITIONAL_UNIT", "REPLACE_AGING_UNIT", "DOWNSIZE_OR_SHARE"
    private String equipmentReferenceName;
    private double contentionRate; // booking rejections / waitlist demand
    private double downtimeRatio; // downtime vs uptime
    private String rationale;
    private String priority; // "HIGH", "MEDIUM", "LOW"
}
