package com.lab.platform.billing;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.booking.Booking;
import com.lab.platform.billing.dto.*;
import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.institution.Department;
import com.lab.platform.institution.DepartmentRepository;
import com.lab.platform.institution.Institution;
import com.lab.platform.maintenance.WorkOrder;
import com.lab.platform.maintenance.WorkOrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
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
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);

    private final UsageChargeRepository chargeRepository;
    private final DepartmentBudgetRepository budgetRepository;
    private final InvoiceRepository invoiceRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final WorkOrderRepository workOrderRepository;

    public BillingService(UsageChargeRepository chargeRepository,
                          DepartmentBudgetRepository budgetRepository,
                          InvoiceRepository invoiceRepository,
                          UserRepository userRepository,
                          DepartmentRepository departmentRepository,
                          WorkOrderRepository workOrderRepository) {
        this.chargeRepository = chargeRepository;
        this.budgetRepository = budgetRepository;
        this.invoiceRepository = invoiceRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.workOrderRepository = workOrderRepository;
    }

    @Transactional
    public UsageCharge recordUsageCharge(Booking booking, long durationMinutes) {
        Optional<UsageCharge> existing = chargeRepository.findByBookingId(booking.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        Equipment equipment = booking.getEquipment();
        User user = booking.getUser();
        Department department = user != null ? user.getDepartment() : null;
        Institution institution = equipment.getInstitution();

        BigDecimal hourlyRate = equipment.getHourlyRate() != null ? equipment.getHourlyRate() : BigDecimal.ZERO;
        BigDecimal minutesDecimal = BigDecimal.valueOf(Math.max(1, durationMinutes));
        BigDecimal cost = hourlyRate.multiply(minutesDecimal)
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);

        ChargeType type = ChargeType.INTERNAL;
        if (booking.getSharingAgreementId() != null) {
            type = ChargeType.EXTERNAL;
        } else if (user != null && user.getInstitution() != null && !user.getInstitution().getId().equals(institution.getId())) {
            type = ChargeType.EXTERNAL;
        }

        UsageCharge charge = UsageCharge.builder()
                .booking(booking)
                .equipment(equipment)
                .user(user)
                .department(department)
                .institution(institution)
                .durationMinutes(durationMinutes)
                .hourlyRate(hourlyRate)
                .totalCost(cost)
                .chargeType(type)
                .billed(false)
                .createdAt(LocalDateTime.now())
                .build();

        UsageCharge saved = chargeRepository.save(charge);
        log.info("Recorded usage charge #{} for booking #{}: {} min, cost: ${}", saved.getId(), booking.getId(), durationMinutes, cost);

        // Update department budget spent amount if applicable
        if (department != null && cost.compareTo(BigDecimal.ZERO) > 0) {
            int currentYear = Year.now().getValue();
            budgetRepository.findByDepartmentIdAndFiscalYear(department.getId(), currentYear).ifPresent(budget -> {
                BigDecimal currentSpent = budget.getSpentAmount() != null ? budget.getSpentAmount() : BigDecimal.ZERO;
                budget.setSpentAmount(currentSpent.add(cost));
                budget.setUpdatedAt(LocalDateTime.now());
                budgetRepository.save(budget);
                log.info("Updated Department #{}-{} spent amount to ${}", department.getId(), department.getName(), budget.getSpentAmount());
            });
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public Page<UsageChargeDto> getMyCharges(String userEmail, Pageable pageable) {
        User user = getUserByEmail(userEmail);
        return chargeRepository.findByUserId(user.getId(), pageable).map(this::toChargeDto);
    }

    @Transactional(readOnly = true)
    public Page<UsageChargeDto> getCharges(String userEmail,
                                           Long departmentId,
                                           Long userId,
                                           Boolean billed,
                                           LocalDate from,
                                           LocalDate to,
                                           Pageable pageable) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        LocalDateTime start = from != null ? from.atStartOfDay() : null;
        LocalDateTime end = to != null ? to.atTime(23, 59, 59) : null;

        return chargeRepository.findFiltered(institutionId, departmentId, userId, billed, start, end, pageable)
                .map(this::toChargeDto);
    }

    @Transactional(readOnly = true)
    public CostOverviewDto getCostOverview(String userEmail, LocalDate from, LocalDate to) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }
        LocalDateTime start = from != null ? from.atStartOfDay() : LocalDate.now().minusDays(30).atStartOfDay();
        LocalDateTime end = to != null ? to.atTime(23, 59, 59) : LocalDateTime.now();

        List<UsageCharge> charges = (institutionId != null)
                ? chargeRepository.findByInstitutionInPeriod(institutionId, start, end)
                : chargeRepository.findAll().stream()
                .filter(c -> c.getCreatedAt() == null || (!c.getCreatedAt().isBefore(start) && !c.getCreatedAt().isAfter(end)))
                .toList();

        List<WorkOrder> completedWo = (institutionId != null)
                ? workOrderRepository.findCompletedByInstitutionInPeriod(institutionId, start, end)
                : workOrderRepository.findAllCompletedInPeriod(start, end);

        BigDecimal totalUsageRevenue = charges.stream()
                .map(UsageCharge::getTotalCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalMaintenanceCost = completedWo.stream()
                .map(WorkOrder::getCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netBalance = totalUsageRevenue.subtract(totalMaintenanceCost);

        // Department allocation
        Map<Long, BigDecimal> departmentSpend = new HashMap<>();
        Map<Long, Long> departmentMinutes = new HashMap<>();
        Map<Long, String> departmentNames = new HashMap<>();

        for (UsageCharge c : charges) {
            if (c.getDepartment() != null) {
                Long deptId = c.getDepartment().getId();
                BigDecimal cost = c.getTotalCost() != null ? c.getTotalCost() : BigDecimal.ZERO;
                long mins = c.getDurationMinutes() != null ? c.getDurationMinutes() : 0L;
                departmentSpend.put(deptId, departmentSpend.getOrDefault(deptId, BigDecimal.ZERO).add(cost));
                departmentMinutes.put(deptId, departmentMinutes.getOrDefault(deptId, 0L) + mins);
                departmentNames.put(deptId, c.getDepartment().getName());
            }
        }

        List<CostOverviewDto.DepartmentAllocationDto> allocations = new ArrayList<>();
        for (Map.Entry<Long, BigDecimal> entry : departmentSpend.entrySet()) {
            double pct = totalUsageRevenue.compareTo(BigDecimal.ZERO) > 0
                    ? entry.getValue().divide(totalUsageRevenue, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                    : 0.0;
            double roundedPct = Math.round(pct * 10.0) / 10.0;
            double hours = Math.round((departmentMinutes.getOrDefault(entry.getKey(), 0L) / 60.0) * 10.0) / 10.0;
            allocations.add(CostOverviewDto.DepartmentAllocationDto.builder()
                    .departmentId(entry.getKey())
                    .departmentName(departmentNames.get(entry.getKey()))
                    .hoursLogged(hours)
                    .totalSpend(entry.getValue())
                    .percentageOfTotal(roundedPct)
                    .percentOfTotal(roundedPct)
                    .build());
        }

        // Equipment costs
        Map<Long, BigDecimal> eqRevenue = new HashMap<>();
        Map<Long, BigDecimal> eqMaint = new HashMap<>();
        Map<Long, String> eqNames = new HashMap<>();
        Map<Long, String> eqCodes = new HashMap<>();

        for (UsageCharge c : charges) {
            if (c.getEquipment() == null) continue;
            Long eqId = c.getEquipment().getId();
            BigDecimal cost = c.getTotalCost() != null ? c.getTotalCost() : BigDecimal.ZERO;
            eqRevenue.put(eqId, eqRevenue.getOrDefault(eqId, BigDecimal.ZERO).add(cost));
            eqNames.put(eqId, c.getEquipment().getName());
            eqCodes.put(eqId, c.getEquipment().getAssetTag());
        }

        for (WorkOrder wo : completedWo) {
            if (wo.getEquipment() == null) continue;
            Long eqId = wo.getEquipment().getId();
            BigDecimal cost = wo.getCost() != null ? wo.getCost() : BigDecimal.ZERO;
            eqMaint.put(eqId, eqMaint.getOrDefault(eqId, BigDecimal.ZERO).add(cost));
            eqNames.put(eqId, wo.getEquipment().getName());
            eqCodes.put(eqId, wo.getEquipment().getAssetTag());
        }

        Set<Long> allEqIds = new HashSet<>(eqRevenue.keySet());
        allEqIds.addAll(eqMaint.keySet());

        List<CostOverviewDto.EquipmentCostDto> equipmentCosts = new ArrayList<>();
        for (Long eqId : allEqIds) {
            BigDecimal rev = eqRevenue.getOrDefault(eqId, BigDecimal.ZERO);
            BigDecimal maint = eqMaint.getOrDefault(eqId, BigDecimal.ZERO);
            BigDecimal net = rev.subtract(maint);
            equipmentCosts.add(CostOverviewDto.EquipmentCostDto.builder()
                    .equipmentId(eqId)
                    .equipmentName(eqNames.get(eqId))
                    .equipmentCode(eqCodes.get(eqId))
                    .usageRevenue(rev)
                    .maintenanceCost(maint)
                    .netReturn(net)
                    .netProfit(net)
                    .build());
        }

        return CostOverviewDto.builder()
                .totalUsageRevenue(totalUsageRevenue)
                .totalMaintenanceCost(totalMaintenanceCost)
                .netBalance(netBalance)
                .departmentAllocations(allocations)
                .departmentBreakdown(allocations)
                .equipmentCosts(equipmentCosts)
                .equipmentRoi(equipmentCosts)
                .build();
    }

    @Transactional(readOnly = true)
    public List<DepartmentBudgetDto> getBudgets(String userEmail, Integer fiscalYear) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;

        int year = (fiscalYear != null) ? fiscalYear : Year.now().getValue();
        List<DepartmentBudget> budgets = budgetRepository.findByInstitutionAndFiscalYearFiltered(institutionId, year);

        return budgets.stream().map(this::toBudgetDto).collect(Collectors.toList());
    }

    @Transactional
    public DepartmentBudgetDto saveBudget(BudgetCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Department dept = departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with ID: " + dto.getDepartmentId()));

        DepartmentBudget budget = budgetRepository.findByDepartmentIdAndFiscalYear(dept.getId(), dto.getFiscalYear())
                .orElse(DepartmentBudget.builder()
                        .department(dept)
                        .institution(dept.getInstitution())
                        .fiscalYear(dto.getFiscalYear())
                        .spentAmount(BigDecimal.ZERO)
                        .build());

        budget.setAllocatedAmount(dto.getAllocatedAmount());
        budget.setNotes(dto.getNotes());
        budget.setUpdatedAt(LocalDateTime.now());

        DepartmentBudget saved = budgetRepository.save(budget);
        log.info("Saved budget for Department {} FY {}: ${}", dept.getName(), saved.getFiscalYear(), saved.getAllocatedAmount());
        return toBudgetDto(saved);
    }

    @Transactional
    public InvoiceDto generateDraftInvoice(GenerateInvoiceDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        LocalDateTime start = dto.getPeriodStart().atStartOfDay();
        LocalDateTime end = dto.getPeriodEnd().atTime(23, 59, 59);

        List<UsageCharge> unbilled = chargeRepository.findUnbilledCharges(institutionId, dto.getDepartmentId(), dto.getEquipmentId(), start, end);
        if (unbilled.isEmpty()) {
            throw new BadRequestException("No unbilled usage charges found for the specified period.");
        }

        Department dept = null;
        if (dto.getDepartmentId() != null) {
            dept = departmentRepository.findById(dto.getDepartmentId()).orElse(null);
        }

        Institution invoiceInstitution = user.getInstitution();
        if (invoiceInstitution == null && dept != null) {
            invoiceInstitution = dept.getInstitution();
        }
        if (invoiceInstitution == null && !unbilled.isEmpty()) {
            invoiceInstitution = unbilled.get(0).getInstitution();
        }

        BigDecimal total = unbilled.stream()
                .map(UsageCharge::getTotalCost)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Invoice invoice = Invoice.builder()
                .invoiceNumber(generateInvoiceNumber())
                .institution(invoiceInstitution)
                .department(dept)
                .periodStart(dto.getPeriodStart())
                .periodEnd(dto.getPeriodEnd())
                .totalAmount(total)
                .status(InvoiceStatus.DRAFT)
                .notes(dto.getNotes())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Invoice savedInvoice = invoiceRepository.save(invoice);

        for (UsageCharge c : unbilled) {
            c.setInvoice(savedInvoice);
            c.setBilled(true);
            chargeRepository.save(c);
        }

        savedInvoice.setCharges(unbilled);
        log.info("Generated draft invoice {} with {} charges, total: ${}", savedInvoice.getInvoiceNumber(), unbilled.size(), total);
        return toInvoiceDto(savedInvoice);
    }

    @Transactional(readOnly = true)
    public Page<InvoiceDto> getInvoices(String userEmail, InvoiceStatus status, Long departmentId, Pageable pageable) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        Page<Invoice> page = (institutionId != null)
                ? invoiceRepository.findFiltered(institutionId, status, departmentId, pageable)
                : invoiceRepository.findAllFiltered(status, departmentId, pageable);

        return page.map(this::toInvoiceDto);
    }

    @Transactional(readOnly = true)
    public InvoiceDto getInvoiceById(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with ID: " + id));

        return toInvoiceDto(invoice);
    }

    @Transactional
    public InvoiceDto issueInvoice(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with ID: " + id));

        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT invoices can be issued. Current status: " + invoice.getStatus());
        }

        invoice.setStatus(InvoiceStatus.ISSUED);
        invoice.setIssuedAt(LocalDateTime.now());
        invoice.setUpdatedAt(LocalDateTime.now());

        Invoice saved = invoiceRepository.save(invoice);
        log.info("Issued invoice {}", saved.getInvoiceNumber());
        return toInvoiceDto(saved);
    }

    @Transactional
    public InvoiceDto payInvoice(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with ID: " + id));

        if (invoice.getStatus() != InvoiceStatus.ISSUED) {
            throw new BadRequestException("Only ISSUED invoices can be marked as paid.");
        }

        invoice.setStatus(InvoiceStatus.PAID);
        invoice.setPaidAt(LocalDateTime.now());
        invoice.setUpdatedAt(LocalDateTime.now());

        Invoice saved = invoiceRepository.save(invoice);
        log.info("Paid invoice {}", saved.getInvoiceNumber());
        return toInvoiceDto(saved);
    }

    @Transactional
    public InvoiceDto cancelInvoice(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with ID: " + id));

        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new BadRequestException("Cannot cancel an invoice that has already been paid.");
        }

        invoice.setStatus(InvoiceStatus.CANCELLED);
        invoice.setUpdatedAt(LocalDateTime.now());

        // Unlink charges
        List<UsageCharge> charges = chargeRepository.findByInvoiceId(id);
        for (UsageCharge c : charges) {
            c.setInvoice(null);
            c.setBilled(false);
            chargeRepository.save(c);
        }

        Invoice saved = invoiceRepository.save(invoice);
        log.info("Cancelled invoice {}, released {} line items.", saved.getInvoiceNumber(), charges.size());
        return toInvoiceDto(saved);
    }

    private synchronized String generateInvoiceNumber() {
        int year = Year.now().getValue();
        String prefix = "INV-" + year + "-";
        long count = invoiceRepository.countByInvoiceNumberStartingWith(prefix) + 1;
        String candidate;
        do {
            candidate = String.format("%s%06d", prefix, count++);
        } while (invoiceRepository.findByInvoiceNumber(candidate).isPresent());
        return candidate;
    }

    public UsageChargeDto toChargeDto(UsageCharge c) {
        Equipment eq = c.getEquipment();
        User u = c.getUser();
        Department d = c.getDepartment();
        Institution inst = c.getInstitution();
        Invoice inv = c.getInvoice();

        return UsageChargeDto.builder()
                .id(c.getId())
                .bookingId(c.getBooking() != null ? c.getBooking().getId() : null)
                .equipmentId(eq != null ? eq.getId() : null)
                .equipmentName(eq != null ? eq.getName() : null)
                .equipmentModel(eq != null ? eq.getModelNumber() : null)
                .userId(u != null ? u.getId() : null)
                .userName(u != null ? u.getFullName() : null)
                .userEmail(u != null ? u.getEmail() : null)
                .departmentId(d != null ? d.getId() : null)
                .departmentName(d != null ? d.getName() : null)
                .institutionId(inst != null ? inst.getId() : null)
                .institutionName(inst != null ? inst.getName() : null)
                .durationMinutes(c.getDurationMinutes())
                .hourlyRate(c.getHourlyRate())
                .totalCost(c.getTotalCost())
                .chargeType(c.getChargeType())
                .billed(c.isBilled())
                .invoiceId(inv != null ? inv.getId() : null)
                .invoiceNumber(inv != null ? inv.getInvoiceNumber() : null)
                .createdAt(c.getCreatedAt())
                .build();
    }

    public DepartmentBudgetDto toBudgetDto(DepartmentBudget b) {
        BigDecimal allocated = b.getAllocatedAmount() != null ? b.getAllocatedAmount() : BigDecimal.ZERO;
        BigDecimal spent = b.getSpentAmount() != null ? b.getSpentAmount() : BigDecimal.ZERO;
        BigDecimal remaining = allocated.subtract(spent);

        return DepartmentBudgetDto.builder()
                .id(b.getId())
                .departmentId(b.getDepartment() != null ? b.getDepartment().getId() : null)
                .departmentName(b.getDepartment() != null ? b.getDepartment().getName() : null)
                .institutionId(b.getInstitution() != null ? b.getInstitution().getId() : null)
                .fiscalYear(b.getFiscalYear())
                .allocatedAmount(allocated)
                .spentAmount(spent)
                .remainingAmount(remaining)
                .status(b.calculateStatus())
                .notes(b.getNotes())
                .updatedAt(b.getUpdatedAt())
                .build();
    }

    public InvoiceDto toInvoiceDto(Invoice inv) {
        List<UsageCharge> charges = inv.getCharges() != null ? inv.getCharges() : chargeRepository.findByInvoiceId(inv.getId());
        List<UsageChargeDto> lineItems = charges.stream().map(this::toChargeDto).collect(Collectors.toList());

        return InvoiceDto.builder()
                .id(inv.getId())
                .invoiceNumber(inv.getInvoiceNumber())
                .institutionId(inv.getInstitution() != null ? inv.getInstitution().getId() : null)
                .institutionName(inv.getInstitution() != null ? inv.getInstitution().getName() : null)
                .departmentId(inv.getDepartment() != null ? inv.getDepartment().getId() : null)
                .departmentName(inv.getDepartment() != null ? inv.getDepartment().getName() : null)
                .recipientUserId(inv.getRecipientUser() != null ? inv.getRecipientUser().getId() : null)
                .recipientUserName(inv.getRecipientUser() != null ? inv.getRecipientUser().getFullName() : null)
                .periodStart(inv.getPeriodStart())
                .periodEnd(inv.getPeriodEnd())
                .totalAmount(inv.getTotalAmount())
                .status(inv.getStatus())
                .notes(inv.getNotes())
                .lineItemsCount(lineItems.size())
                .lineItems(lineItems)
                .createdAt(inv.getCreatedAt())
                .issuedAt(inv.getIssuedAt())
                .paidAt(inv.getPaidAt())
                .updatedAt(inv.getUpdatedAt())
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
            throw new UnauthorizedException("Only Managers or Administrators can perform this action.");
        }
    }
}
