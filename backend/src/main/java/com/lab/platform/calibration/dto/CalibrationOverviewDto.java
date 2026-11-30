package com.lab.platform.calibration.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class CalibrationOverviewDto {
    private int totalTracked;
    private int validCount;
    private int dueSoonCount;
    private int expiredCount;
    private List<CalibrationRecordDto> upcomingExpirations;
}
