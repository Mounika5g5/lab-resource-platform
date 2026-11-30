package com.lab.platform.dashboard;

import com.lab.platform.booking.Booking;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ResearcherDashboardDto {
    private int activeReservationsCount;
    private long totalHoursLoggedThisMonth;
    private BigDecimal spendThisMonth;
    private long unreadNotificationsCount;
    private List<UpcomingBookingItem> upcomingBookings;
    private List<EquipmentRecommendationDto> recommendedEquipment;

    @Data
    @Builder
    public static class UpcomingBookingItem {
        private Long bookingId;
        private Long equipmentId;
        private String equipmentName;
        private String locationRoom;
        private String startTime;
        private String endTime;
        private String status;
    }
}
