package com.lab.platform.billing.dto;

import com.lab.platform.billing.ChargeType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class UsageChargeDto {
    private Long id;
    private Long bookingId;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentModel;
    private Long userId;
    private String userName;
    private String userEmail;
    private Long departmentId;
    private String departmentName;
    private Long institutionId;
    private String institutionName;
    private Long durationMinutes;
    private BigDecimal hourlyRate;
    private BigDecimal totalCost;
    private ChargeType chargeType;
    private boolean billed;
    private Long invoiceId;
    private String invoiceNumber;
    private LocalDateTime createdAt;
}
