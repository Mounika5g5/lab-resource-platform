package com.lab.platform.billing.dto;

import com.lab.platform.billing.InvoiceStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class InvoiceDto {
    private Long id;
    private String invoiceNumber;
    private Long institutionId;
    private String institutionName;
    private Long departmentId;
    private String departmentName;
    private Long recipientUserId;
    private String recipientUserName;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private BigDecimal totalAmount;
    private InvoiceStatus status;
    private String notes;
    private int lineItemsCount;
    private List<UsageChargeDto> lineItems;
    private LocalDateTime createdAt;
    private LocalDateTime issuedAt;
    private LocalDateTime paidAt;
    private LocalDateTime updatedAt;
}
