package com.lab.platform.maintenance.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class StartPreviewDto {
    private Long workOrderId;
    private String workOrderNumber;
    private Long equipmentId;
    private String equipmentName;
    private LocalDateTime expectedEndDate;
    private int overlappingBookingsCount;
    private List<AffectedBookingDto> affectedBookings;

    @Data
    @Builder
    public static class AffectedBookingDto {
        private Long bookingId;
        private String bookingReference;
        private Long userId;
        private String userName;
        private String userEmail;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private String status;
    }
}
