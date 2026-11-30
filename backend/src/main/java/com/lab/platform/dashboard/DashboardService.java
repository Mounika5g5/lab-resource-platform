package com.lab.platform.dashboard;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.billing.BillingService;
import com.lab.platform.billing.ChargeType;
import com.lab.platform.billing.UsageCharge;
import com.lab.platform.billing.UsageChargeRepository;
import com.lab.platform.booking.Booking;
import com.lab.platform.booking.BookingRepository;
import com.lab.platform.booking.BookingStatus;
import com.lab.platform.calibration.CalibrationRecordRepository;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.equipment.EquipmentStatus;
import com.lab.platform.maintenance.*;
import com.lab.platform.notification.NotificationService;
import com.lab.platform.sharing.SharingAgreement;
import com.lab.platform.sharing.SharingAgreementRepository;
import com.lab.platform.sharing.SharingAgreementStatus;
import com.lab.platform.technician.TechnicianTaskService;
import com.lab.platform.technician.TechnicianWorkloadDto;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;
    private final WorkOrderRepository workOrderRepository;
    private final MaintenanceRequestRepository maintenanceRequestRepository;
    private final UsageChargeRepository chargeRepository;
    private final SharingAgreementRepository agreementRepository;
    private final NotificationService notificationService;
    private final TechnicianTaskService technicianTaskService;
    private final BillingService billingService;

    public DashboardService(UserRepository userRepository,
                            EquipmentRepository equipmentRepository,
                            BookingRepository bookingRepository,
                            WorkOrderRepository workOrderRepository,
                            MaintenanceRequestRepository maintenanceRequestRepository,
                            UsageChargeRepository chargeRepository,
                            SharingAgreementRepository agreementRepository,
                            NotificationService notificationService,
                            TechnicianTaskService technicianTaskService,
                            BillingService billingService) {
        this.userRepository = userRepository;
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
        this.workOrderRepository = workOrderRepository;
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.chargeRepository = chargeRepository;
        this.agreementRepository = agreementRepository;
        this.notificationService = notificationService;
        this.technicianTaskService = technicianTaskService;
        this.billingService = billingService;
    }

    @Transactional(readOnly = true)
    public ResearcherDashboardDto getResearcherDashboard(String userEmail) {
        User user = getUserByEmail(userEmail);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        List<Booking> userBookings = bookingRepository.findByUserIdOrderByStartTimeDesc(user.getId());

        int activeCount = (int) userBookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.IN_USE)
                .count();

        List<UsageCharge> userCharges = chargeRepository.findByUserIdOrderByCreatedAtDesc(user.getId());

        long minutesThisMonth = 0L;
        BigDecimal spendThisMonth = BigDecimal.ZERO;
        for (UsageCharge c : userCharges) {
            if (!c.getCreatedAt().isBefore(monthStart)) {
                minutesThisMonth += (c.getDurationMinutes() != null ? c.getDurationMinutes() : 0L);
                if (c.getTotalCost() != null) {
                    spendThisMonth = spendThisMonth.add(c.getTotalCost());
                }
            }
        }

        long unreadCount = notificationService.getUnreadCount(userEmail);

        LocalDateTime weekEnd = now.plusDays(7);
        List<ResearcherDashboardDto.UpcomingBookingItem> upcoming = userBookings.stream()
                .filter(b -> (b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.PENDING_APPROVAL)
                        && b.getStartTime().isAfter(now) && !b.getStartTime().isAfter(weekEnd))
                .sorted(Comparator.comparing(Booking::getStartTime))
                .map(b -> ResearcherDashboardDto.UpcomingBookingItem.builder()
                        .bookingId(b.getId())
                        .equipmentId(b.getEquipment().getId())
                        .equipmentName(b.getEquipment().getName())
                        .locationRoom(b.getEquipment().getLocationRoom())
                        .startTime(b.getStartTime().toString())
                        .endTime(b.getEndTime().toString())
                        .status(b.getStatus().name())
                        .build())
                .collect(Collectors.toList());

        // Equipment Recommendations
        Set<String> favoredCategories = userBookings.stream()
                .map(b -> b.getEquipment().getCategory())
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<Equipment> allEquipment = (user.getInstitution() != null)
                ? equipmentRepository.findByInstitutionId(user.getInstitution().getId())
                : equipmentRepository.findAll();

        List<EquipmentRecommendationDto> recommendations = new ArrayList<>();
        for (Equipment eq : allEquipment) {
            if (eq.getStatus() == EquipmentStatus.AVAILABLE) {
                String reason = "High-availability instrument in your institution";
                if (favoredCategories.contains(eq.getCategory())) {
                    reason = "Matches your research in " + eq.getCategory();
                }
                recommendations.add(EquipmentRecommendationDto.builder()
                        .equipmentId(eq.getId())
                        .name(eq.getName())
                        .category(eq.getCategory())
                        .modelNumber(eq.getModelNumber())
                        .locationRoom(eq.getLocationRoom())
                        .hourlyRate(eq.getHourlyRate())
                        .recommendationReason(reason)
                        .build());
            }
            if (recommendations.size() >= 5) break;
        }

        return ResearcherDashboardDto.builder()
                .activeReservationsCount(activeCount)
                .totalHoursLoggedThisMonth(minutesThisMonth / 60)
                .spendThisMonth(spendThisMonth)
                .unreadNotificationsCount(unreadCount)
                .upcomingBookings(upcoming)
                .recommendedEquipment(recommendations)
                .build();
    }

    @Transactional(readOnly = true)
    public ManagerDashboardDto getManagerDashboard(String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        List<Equipment> equipmentList = (institutionId != null && user.getRole() != Role.SYSTEM_ADMIN)
                ? equipmentRepository.findByInstitutionId(institutionId)
                : equipmentRepository.findAll();

        int total = equipmentList.size();
        int available = 0;
        int booked = 0;
        int underMaint = 0;
        int outOfService = 0;

        for (Equipment eq : equipmentList) {
            if (eq.getStatus() == EquipmentStatus.AVAILABLE) available++;
            else if (eq.getStatus() == EquipmentStatus.BOOKED) booked++;
            else if (eq.getStatus() == EquipmentStatus.UNDER_MAINTENANCE) underMaint++;
            else if (eq.getStatus() == EquipmentStatus.OUT_OF_SERVICE) outOfService++;
        }

        double utilRate = total > 0 ? ((double) booked / (double) total) * 100.0 : 0.0;

        // Pending booking approvals
        int pendingBookings = (institutionId != null)
                ? bookingRepository.findByInstitutionAndStatus(institutionId, BookingStatus.PENDING_APPROVAL).size()
                : bookingRepository.findByStatusOrderByCreatedAtDesc(BookingStatus.PENDING_APPROVAL).size();

        // Pending maintenance requests
        int pendingMaint = (int) maintenanceRequestRepository.findQueue(institutionId, MaintenanceRequestStatus.PENDING, null, null, Pageable.unpaged()).getTotalElements();

        // Active & overdue work orders
        LocalDateTime now = LocalDateTime.now();
        List<WorkOrder> allWo = (institutionId != null)
                ? workOrderRepository.findFiltered(institutionId, null, null, null, null, null, Pageable.unpaged()).getContent()
                : workOrderRepository.findAll();

        int activeWo = 0;
        int overdueWo = 0;
        for (WorkOrder wo : allWo) {
            if (wo.getStatus() == WorkOrderStatus.OPEN || wo.getStatus() == WorkOrderStatus.ASSIGNED || wo.getStatus() == WorkOrderStatus.IN_PROGRESS) {
                activeWo++;
                LocalDateTime end = wo.getExpectedEndDate() != null ? wo.getExpectedEndDate() : wo.getScheduledDate();
                if (end != null && end.isBefore(now)) {
                    overdueWo++;
                }
            }
        }

        // Equipment requiring attention
        LocalDate today = LocalDate.now();
        LocalDate calThreshold = today.plusDays(14);
        List<ManagerDashboardDto.AttentionItem> attentionItems = new ArrayList<>();
        int calibrationDue = 0;

        for (Equipment eq : equipmentList) {
            if (eq.getNextCalibrationDue() != null && !eq.getNextCalibrationDue().isAfter(calThreshold)) {
                calibrationDue++;
                boolean expired = eq.getNextCalibrationDue().isBefore(today);
                attentionItems.add(ManagerDashboardDto.AttentionItem.builder()
                        .equipmentId(eq.getId())
                        .equipmentName(eq.getName())
                        .assetTag(eq.getAssetTag())
                        .issueType("CALIBRATION_DUE")
                        .details(expired ? "Calibration expired on " + eq.getNextCalibrationDue() : "Calibration due in " + java.time.temporal.ChronoUnit.DAYS.between(today, eq.getNextCalibrationDue()) + " days")
                        .urgency(expired ? "HIGH" : "MEDIUM")
                        .build());
            }
            if (eq.getStatus() == EquipmentStatus.UNDER_MAINTENANCE) {
                attentionItems.add(ManagerDashboardDto.AttentionItem.builder()
                        .equipmentId(eq.getId())
                        .equipmentName(eq.getName())
                        .assetTag(eq.getAssetTag())
                        .issueType("UNDER_MAINTENANCE")
                        .details("Currently offline for maintenance/service")
                        .urgency("MEDIUM")
                        .build());
            }
        }

        List<TechnicianWorkloadDto> workload = technicianTaskService.getWorkload(userEmail);

        return ManagerDashboardDto.builder()
                .totalEquipment(total)
                .availableCount(available)
                .bookedCount(booked)
                .underMaintenanceCount(underMaint)
                .outOfServiceCount(outOfService)
                .currentUtilizationRate(Math.round(utilRate * 10.0) / 10.0)
                .pendingBookingApprovals(pendingBookings)
                .pendingMaintenanceRequests(pendingMaint)
                .activeWorkOrders(activeWo)
                .overdueWorkOrders(overdueWo)
                .calibrationDueCount(calibrationDue)
                .equipmentRequiringAttention(attentionItems)
                .technicianWorkload(workload)
                .build();
    }

    @Transactional(readOnly = true)
    public InstitutionDashboardDto getInstitutionDashboard(String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        List<Equipment> equipmentList = (institutionId != null && user.getRole() != Role.SYSTEM_ADMIN)
                ? equipmentRepository.findByInstitutionId(institutionId)
                : equipmentRepository.findAll();

        BigDecimal assetValue = equipmentList.stream()
                .map(Equipment::getPurchaseCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<UsageCharge> charges = (institutionId != null)
                ? chargeRepository.findByInstitutionInPeriod(institutionId, LocalDateTime.MIN, LocalDateTime.MAX)
                : chargeRepository.findAll();

        BigDecimal totalRevenue = charges.stream()
                .map(UsageCharge::getTotalCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal interInstRevenue = charges.stream()
                .filter(c -> c.getChargeType() == ChargeType.EXTERNAL)
                .map(UsageCharge::getTotalCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<WorkOrder> completedWo = (institutionId != null)
                ? workOrderRepository.findCompletedByInstitutionInPeriod(institutionId, LocalDateTime.MIN, LocalDateTime.MAX)
                : workOrderRepository.findAll().stream().filter(w -> w.getStatus() == WorkOrderStatus.COMPLETED).toList();

        BigDecimal totalMaintCost = completedWo.stream()
                .map(WorkOrder::getCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netOutcome = totalRevenue.subtract(totalMaintCost);

        // Sharing agreements
        List<SharingAgreement> agreements = (institutionId != null)
                ? agreementRepository.findByInstitutionId(institutionId)
                : agreementRepository.findAll();
        int activeAgreements = (int) agreements.stream()
                .filter(a -> a.getStatus() == SharingAgreementStatus.ACTIVE)
                .count();

        // Department Budget health
        int year = Year.now().getValue();
        var budgetHealth = billingService.getBudgets(userEmail, year);

        // ROI & Lifecycle Analysis
        Map<Long, BigDecimal> eqRevMap = new HashMap<>();
        Map<Long, Long> eqHoursMap = new HashMap<>();
        for (UsageCharge c : charges) {
            Long id = c.getEquipment().getId();
            eqRevMap.put(id, eqRevMap.getOrDefault(id, BigDecimal.ZERO).add(c.getTotalCost()));
            eqHoursMap.put(id, eqHoursMap.getOrDefault(id, 0L) + (c.getDurationMinutes() != null ? c.getDurationMinutes() / 60 : 0L));
        }

        Map<Long, BigDecimal> eqMaintMap = new HashMap<>();
        Map<Long, Long> eqDowntimeMap = new HashMap<>();
        for (WorkOrder wo : completedWo) {
            Long id = wo.getEquipment().getId();
            eqMaintMap.put(id, eqMaintMap.getOrDefault(id, BigDecimal.ZERO).add(wo.getCost() != null ? wo.getCost() : BigDecimal.ZERO));
            eqDowntimeMap.put(id, eqDowntimeMap.getOrDefault(id, 0L) + (wo.getDowntimeMinutes() != null ? wo.getDowntimeMinutes() / 60 : 0L));
        }

        List<EquipmentRoiDto> roiList = new ArrayList<>();
        List<ProcurementRecommendationDto> procurementRecommendations = new ArrayList<>();

        for (Equipment eq : equipmentList) {
            BigDecimal pCost = eq.getPurchaseCost() != null ? eq.getPurchaseCost() : BigDecimal.ZERO;
            BigDecimal rev = eqRevMap.getOrDefault(eq.getId(), BigDecimal.ZERO);
            BigDecimal maint = eqMaintMap.getOrDefault(eq.getId(), BigDecimal.ZERO);
            BigDecimal net = rev.subtract(maint);

            double roi = pCost.compareTo(BigDecimal.ZERO) > 0
                    ? net.divide(pCost, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                    : 0.0;

            long usageHrs = eqHoursMap.getOrDefault(eq.getId(), 0L);
            long downtimeHrs = eqDowntimeMap.getOrDefault(eq.getId(), 0L);

            // Lifecycle classification
            String stage = "STABLE";
            LocalDate pDate = eq.getPurchaseDate();
            if (pDate != null && pDate.isAfter(LocalDate.now().minusYears(2))) {
                stage = "NEW";
            } else if (pCost.compareTo(BigDecimal.ZERO) > 0 && maint.compareTo(pCost.multiply(new BigDecimal("0.50"))) > 0) {
                stage = "HIGH_MAINTENANCE";
            } else if (pDate != null && pDate.isBefore(LocalDate.now().minusYears(7))) {
                stage = "RETIREMENT_CANDIDATE";
            }

            roiList.add(EquipmentRoiDto.builder()
                    .equipmentId(eq.getId())
                    .equipmentName(eq.getName())
                    .category(eq.getCategory())
                    .purchaseCost(pCost)
                    .totalUsageRevenue(rev)
                    .totalMaintenanceCost(maint)
                    .netReturn(net)
                    .roiPercentage(Math.round(roi * 10.0) / 10.0)
                    .totalUsageHours(usageHrs)
                    .totalDowntimeHours(downtimeHrs)
                    .lifecycleStage(stage)
                    .build());

            // Procurement insights
            if ("RETIREMENT_CANDIDATE".equals(stage) || "HIGH_MAINTENANCE".equals(stage)) {
                procurementRecommendations.add(ProcurementRecommendationDto.builder()
                        .category(eq.getCategory())
                        .equipmentReferenceName(eq.getName())
                        .recommendationType("REPLACE_AGING_UNIT")
                        .contentionRate(0.8)
                        .downtimeRatio(usageHrs > 0 ? (double) downtimeHrs / (double) usageHrs : 0.5)
                        .rationale("High maintenance expenditures ($" + maint + ") and significant downtime indicate replacement is economically advantageous.")
                        .priority("HIGH")
                        .build());
            } else if (usageHrs > 500) {
                procurementRecommendations.add(ProcurementRecommendationDto.builder()
                        .category(eq.getCategory())
                        .equipmentReferenceName(eq.getName())
                        .recommendationType("ACQUIRE_ADDITIONAL_UNIT")
                        .contentionRate(0.9)
                        .downtimeRatio(0.05)
                        .rationale("Sustained high utilization (" + usageHrs + " hours logged) indicates heavy researcher demand.")
                        .priority("MEDIUM")
                        .build());
            }
        }

        roiList.sort((a, b) -> Double.compare(b.getRoiPercentage(), a.getRoiPercentage()));

        return InstitutionDashboardDto.builder()
                .totalEquipment(equipmentList.size())
                .totalAssetValue(assetValue)
                .totalRevenueGenerated(totalRevenue)
                .totalMaintenanceExpenditure(totalMaintCost)
                .netFinancialOutcome(netOutcome)
                .activeSharingAgreements(activeAgreements)
                .interInstitutionRevenue(interInstRevenue)
                .budgetHealth(budgetHealth)
                .topRoiEquipment(roiList)
                .procurementRecommendations(procurementRecommendations)
                .build();
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private void verifyManagerOrAdmin(User user) {
        if (user.getRole() != Role.LAB_MANAGER
                && user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Lab Managers or Administrators can access this dashboard.");
        }
    }

    private void verifyAdmin(User user) {
        if (user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Institution Administrators can access this dashboard.");
        }
    }
}
