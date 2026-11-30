package com.lab.platform.report;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.billing.UsageCharge;
import com.lab.platform.billing.UsageChargeRepository;
import com.lab.platform.booking.Booking;
import com.lab.platform.booking.BookingRepository;
import com.lab.platform.calibration.CalibrationRecord;
import com.lab.platform.calibration.CalibrationRecordRepository;
import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.maintenance.WorkOrder;
import com.lab.platform.maintenance.WorkOrderRepository;
import com.lab.platform.sharing.SharingAgreement;
import com.lab.platform.sharing.SharingAgreementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class ReportService {

    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;
    private final WorkOrderRepository workOrderRepository;
    private final UsageChargeRepository chargeRepository;
    private final CalibrationRecordRepository calibrationRepository;
    private final SharingAgreementRepository agreementRepository;
    private final UserRepository userRepository;

    public ReportService(EquipmentRepository equipmentRepository,
                         BookingRepository bookingRepository,
                         WorkOrderRepository workOrderRepository,
                         UsageChargeRepository chargeRepository,
                         CalibrationRecordRepository calibrationRepository,
                         SharingAgreementRepository agreementRepository,
                         UserRepository userRepository) {
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
        this.workOrderRepository = workOrderRepository;
        this.chargeRepository = chargeRepository;
        this.calibrationRepository = calibrationRepository;
        this.agreementRepository = agreementRepository;
        this.userRepository = userRepository;
    }

    public List<Map<String, String>> getRegistry() {
        return List.of(
                Map.of("id", "EQUIPMENT_UTILIZATION", "name", "Equipment Utilization Report", "description", "Summarizes booking hours, rates, revenue, and active status for all instruments."),
                Map.of("id", "MAINTENANCE_DOWNTIME", "name", "Maintenance & Downtime Analytics", "description", "Tracks service logs, incident counts, corrective actions, downtime minutes, and repair costs."),
                Map.of("id", "FINANCIAL_BILLING", "name", "Billing & Usage Charges Ledger", "description", "Audit trail of all equipment usage charges, department allocations, and invoice status."),
                Map.of("id", "CALIBRATION_STATUS", "name", "Instrument Calibration & Compliance", "description", "Records calibration history, expiration timelines, compliance status, and service technicians."),
                Map.of("id", "INTER_INSTITUTIONAL_SHARING", "name", "Inter-Institutional Sharing Report", "description", "Cross-institutional bilateral agreements, external bookings, and inter-institution revenue.")
        );
    }

    @Transactional(readOnly = true)
    public ReportDataDto generateReportData(String reportType, LocalDate from, LocalDate to, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        LocalDateTime start = from != null ? from.atStartOfDay() : LocalDate.now().minusMonths(6).atStartOfDay();
        LocalDateTime end = to != null ? to.atTime(23, 59, 59) : LocalDateTime.now();

        return switch (reportType.toUpperCase()) {
            case "EQUIPMENT_UTILIZATION" -> buildEquipmentUtilization(institutionId, start, end);
            case "MAINTENANCE_DOWNTIME" -> buildMaintenanceDowntime(institutionId, start, end);
            case "FINANCIAL_BILLING" -> buildFinancialBilling(institutionId, start, end);
            case "CALIBRATION_STATUS" -> buildCalibrationStatus(institutionId);
            case "INTER_INSTITUTIONAL_SHARING" -> buildInterInstitutionalSharing(institutionId);
            default -> throw new BadRequestException("Unknown report type: " + reportType);
        };
    }

    private ReportDataDto buildEquipmentUtilization(Long institutionId, LocalDateTime start, LocalDateTime end) {
        List<Equipment> equipmentList = institutionId != null ? equipmentRepository.findByInstitutionId(institutionId) : equipmentRepository.findAll();
        List<String> headers = List.of("Equipment Name", "Asset Tag", "Category", "Room", "Total Bookings", "Hours Logged", "Rate ($/hr)", "Revenue ($)", "Status");
        List<List<String>> rows = new ArrayList<>();

        for (Equipment eq : equipmentList) {
            List<Booking> bookings = bookingRepository.findByEquipmentIdOrderByStartTimeAsc(eq.getId()).stream()
                    .filter(b -> !b.getStartTime().isBefore(start) && !b.getStartTime().isAfter(end))
                    .toList();

            long totalMinutes = 0L;
            for (Booking b : bookings) {
                totalMinutes += java.time.Duration.between(b.getStartTime(), b.getEndTime()).toMinutes();
            }

            BigDecimal rate = eq.getHourlyRate() != null ? eq.getHourlyRate() : BigDecimal.ZERO;
            BigDecimal revenue = rate.multiply(BigDecimal.valueOf(totalMinutes)).divide(BigDecimal.valueOf(60), 2, java.math.RoundingMode.HALF_UP);

            rows.add(List.of(
                    eq.getName(),
                    eq.getAssetTag(),
                    eq.getCategory(),
                    eq.getLocationRoom() != null ? eq.getLocationRoom() : "-",
                    String.valueOf(bookings.size()),
                    String.format("%.1f", totalMinutes / 60.0),
                    String.format("$%.2f", rate),
                    String.format("$%.2f", revenue),
                    eq.getStatus().name()
            ));
        }

        return ReportDataDto.builder()
                .reportType("EQUIPMENT_UTILIZATION")
                .title("Equipment Utilization and Activity Report")
                .headers(headers)
                .rows(rows)
                .totalRecords(rows.size())
                .build();
    }

    private ReportDataDto buildMaintenanceDowntime(Long institutionId, LocalDateTime start, LocalDateTime end) {
        List<WorkOrder> workOrders = institutionId != null
                ? workOrderRepository.findCompletedByInstitutionInPeriod(institutionId, start, end)
                : workOrderRepository.findAll().stream()
                .filter(w -> w.getActualEndDate() != null && !w.getActualEndDate().isBefore(start) && !w.getActualEndDate().isAfter(end))
                .toList();

        List<String> headers = List.of("Work Order #", "Equipment", "Type", "Priority", "Status", "Technician", "Downtime (Min)", "Cost ($)", "Completed Date");
        List<List<String>> rows = new ArrayList<>();

        for (WorkOrder wo : workOrders) {
            rows.add(List.of(
                    wo.getWorkOrderNumber(),
                    wo.getEquipment().getName(),
                    wo.getType().name(),
                    wo.getPriority().name(),
                    wo.getStatus().name(),
                    wo.getAssignedTechnician() != null ? wo.getAssignedTechnician().getFullName() : "-",
                    String.valueOf(wo.getDowntimeMinutes() != null ? wo.getDowntimeMinutes() : 0L),
                    String.format("$%.2f", wo.getCost() != null ? wo.getCost() : BigDecimal.ZERO),
                    wo.getActualEndDate() != null ? wo.getActualEndDate().toLocalDate().toString() : "-"
            ));
        }

        return ReportDataDto.builder()
                .reportType("MAINTENANCE_DOWNTIME")
                .title("Maintenance and Equipment Downtime Report")
                .headers(headers)
                .rows(rows)
                .totalRecords(rows.size())
                .build();
    }

    private ReportDataDto buildFinancialBilling(Long institutionId, LocalDateTime start, LocalDateTime end) {
        List<UsageCharge> charges = institutionId != null
                ? chargeRepository.findByInstitutionInPeriod(institutionId, start, end)
                : chargeRepository.findAll().stream()
                .filter(c -> !c.getCreatedAt().isBefore(start) && !c.getCreatedAt().isAfter(end))
                .toList();

        List<String> headers = List.of("Charge ID", "User", "Department", "Equipment", "Duration (Min)", "Rate ($/hr)", "Total Cost ($)", "Billed", "Date");
        List<List<String>> rows = new ArrayList<>();

        for (UsageCharge c : charges) {
            rows.add(List.of(
                    "CHG-" + c.getId(),
                    c.getUser() != null ? c.getUser().getFullName() : "-",
                    c.getDepartment() != null ? c.getDepartment().getName() : "-",
                    c.getEquipment().getName(),
                    String.valueOf(c.getDurationMinutes()),
                    String.format("$%.2f", c.getHourlyRate()),
                    String.format("$%.2f", c.getTotalCost()),
                    c.isBilled() ? "YES" : "NO",
                    c.getCreatedAt().toLocalDate().toString()
            ));
        }

        return ReportDataDto.builder()
                .reportType("FINANCIAL_BILLING")
                .title("Financial Billing & Usage Charges Ledger")
                .headers(headers)
                .rows(rows)
                .totalRecords(rows.size())
                .build();
    }

    private ReportDataDto buildCalibrationStatus(Long institutionId) {
        List<Equipment> equipmentList = institutionId != null ? equipmentRepository.findByInstitutionId(institutionId) : equipmentRepository.findAll();
        List<String> headers = List.of("Equipment Name", "Asset Tag", "Room", "Last Calibrated", "Next Due", "Status", "Manufacturer");
        List<List<String>> rows = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (Equipment eq : equipmentList) {
            String state = "NONE";
            if (eq.getNextCalibrationDue() != null) {
                if (eq.getNextCalibrationDue().isBefore(today)) state = "EXPIRED";
                else if (!eq.getNextCalibrationDue().isAfter(today.plusDays(30))) state = "DUE_SOON";
                else state = "VALID";
            }

            rows.add(List.of(
                    eq.getName(),
                    eq.getAssetTag(),
                    eq.getLocationRoom() != null ? eq.getLocationRoom() : "-",
                    eq.getLastCalibratedAt() != null ? eq.getLastCalibratedAt().toString() : "-",
                    eq.getNextCalibrationDue() != null ? eq.getNextCalibrationDue().toString() : "-",
                    state,
                    eq.getManufacturer() != null ? eq.getManufacturer() : "-"
            ));
        }

        return ReportDataDto.builder()
                .reportType("CALIBRATION_STATUS")
                .title("Instrument Calibration & Compliance Status")
                .headers(headers)
                .rows(rows)
                .totalRecords(rows.size())
                .build();
    }

    private ReportDataDto buildInterInstitutionalSharing(Long institutionId) {
        List<SharingAgreement> agreements = institutionId != null ? agreementRepository.findByInstitutionId(institutionId) : agreementRepository.findAll();
        List<String> headers = List.of("Agreement Number", "Consumer Institution", "Provider Institution", "Fee/Hour ($)", "Status", "Billing Terms");
        List<List<String>> rows = new ArrayList<>();

        for (SharingAgreement a : agreements) {
            rows.add(List.of(
                    a.getAgreementNumber() != null ? a.getAgreementNumber() : "AGR-" + a.getId(),
                    a.getConsumerInstitution() != null ? a.getConsumerInstitution().getName() : "-",
                    a.getProviderInstitution() != null ? a.getProviderInstitution().getName() : "-",
                    String.format("$%.2f", a.getFeePerHour()),
                    a.getStatus().name(),
                    a.getBillingTerms() != null ? a.getBillingTerms() : "Standard Terms"
            ));
        }

        return ReportDataDto.builder()
                .reportType("INTER_INSTITUTIONAL_SHARING")
                .title("Inter-Institutional Equipment Sharing Agreements")
                .headers(headers)
                .rows(rows)
                .totalRecords(rows.size())
                .build();
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private void verifyManagerOrAdmin(User user) {
        if (user.getRole() != Role.LAB_MANAGER
                && user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.DEPARTMENT_HEAD
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Managers or Administrators can access reports.");
        }
    }
}
