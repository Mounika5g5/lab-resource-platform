package com.lab.platform.notification;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.booking.Booking;
import com.lab.platform.booking.BookingRepository;
import com.lab.platform.booking.BookingStatus;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.equipment.EquipmentStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Component
public class NotificationScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationScheduler.class);

    private final BookingRepository bookingRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // Track bookings already reminded in memory to avoid duplicate alerts
    private final Set<Long> remindedBookingIds = Collections.synchronizedSet(new HashSet<>());

    public NotificationScheduler(BookingRepository bookingRepository,
                                 EquipmentRepository equipmentRepository,
                                 UserRepository userRepository,
                                 NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /**
     * Booking 60-minute reminder:
     * Runs every 5 minutes.
     * Finds confirmed bookings starting within 60 minutes.
     */
    @Scheduled(fixedRate = 300000)
    @Transactional
    public void sendBookingReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowEnd = now.plusMinutes(60);

        List<Booking> upcoming = bookingRepository.findAll().stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
                .filter(b -> b.getStartTime().isAfter(now) && !b.getStartTime().isAfter(windowEnd))
                .filter(b -> !remindedBookingIds.contains(b.getId()))
                .toList();

        for (Booking b : upcoming) {
            User researcher = b.getUser();
            if (researcher != null) {
                String title = "Upcoming Session Reminder";
                String message = String.format("Your reservation for '%s' starts in less than an hour at %s.",
                        b.getEquipment().getName(), b.getStartTime().toLocalTime());
                notificationService.sendNotification(researcher, title, message, "BOOKING_REMINDER", "/bookings");
                remindedBookingIds.add(b.getId());
                log.info("Sent 60-minute reminder to {} for booking #{}", researcher.getEmail(), b.getId());
            }
        }
    }

    /**
     * Calibration expiry alert:
     * Runs daily at 6:00 AM.
     * Scans equipment with calibration due within 7 days.
     */
    @Scheduled(cron = "0 0 6 * * ?")
    @Transactional
    public void sendCalibrationExpiryAlerts() {
        log.info("Running daily 6:00 AM calibration expiry alerts...");
        LocalDate threshold = LocalDate.now().plusDays(7);
        List<Equipment> expiring = equipmentRepository.findAll().stream()
                .filter(eq -> eq.getNextCalibrationDue() != null && !eq.getNextCalibrationDue().isAfter(threshold))
                .toList();

        for (Equipment eq : expiring) {
            Long instId = eq.getInstitution().getId();
            List<User> managers = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == Role.LAB_MANAGER || u.getRole() == Role.INSTITUTION_ADMIN)
                    .filter(u -> u.getInstitution() != null && u.getInstitution().getId().equals(instId))
                    .toList();

            for (User mgr : managers) {
                String title = "Equipment Calibration Due Soon";
                String message = String.format("Equipment '%s' (Tag: %s) calibration is due on %s. Please review or schedule calibration.",
                        eq.getName(), eq.getAssetTag(), eq.getNextCalibrationDue());
                notificationService.sendNotification(mgr, title, message, "CALIBRATION_DUE", "/calibration");
            }
        }
    }

    /**
     * Idle equipment alert:
     * Runs daily at 6:30 AM.
     * Scans available equipment that has had zero bookings in the last 14 days.
     */
    @Scheduled(cron = "0 30 6 * * ?")
    @Transactional
    public void sendIdleEquipmentAlerts() {
        log.info("Running daily 6:30 AM idle equipment alerts...");
        LocalDateTime twoWeeksAgo = LocalDateTime.now().minusDays(14);
        List<Equipment> availableEquipment = equipmentRepository.findByStatus(EquipmentStatus.AVAILABLE);

        for (Equipment eq : availableEquipment) {
            List<Booking> recentBookings = bookingRepository.findByEquipmentIdOrderByStartTimeAsc(eq.getId()).stream()
                    .filter(b -> b.getEndTime().isAfter(twoWeeksAgo))
                    .toList();

            if (recentBookings.isEmpty()) {
                Long instId = eq.getInstitution().getId();
                List<User> managers = userRepository.findAll().stream()
                        .filter(u -> u.getRole() == Role.LAB_MANAGER || u.getRole() == Role.INSTITUTION_ADMIN)
                        .filter(u -> u.getInstitution() != null && u.getInstitution().getId().equals(instId))
                        .toList();

                for (User mgr : managers) {
                    String title = "Underutilized Equipment Alert";
                    String message = String.format("Equipment '%s' (Room: %s) has had no reservations for over 14 days. Consider sharing or promoting availability.",
                            eq.getName(), eq.getLocationRoom());
                    notificationService.sendNotification(mgr, title, message, "IDLE_EQUIPMENT", "/equipment/" + eq.getId());
                }
            }
        }
    }
}
