package com.lab.platform.maintenance.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class WorkOrderCompleteDto {
    private String resolutionNotes;
    private BigDecimal cost;
    private String certificateUrl;
}
