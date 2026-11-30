package com.lab.platform.technician;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.maintenance.WorkOrder;
import com.lab.platform.maintenance.WorkOrderRepository;
import com.lab.platform.maintenance.WorkOrderService;
import com.lab.platform.maintenance.WorkOrderStatus;
import com.lab.platform.maintenance.dto.WorkOrderResponseDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class TechnicianTaskService {

    private final WorkOrderRepository workOrderRepository;
    private final UserRepository userRepository;
    private final WorkOrderService workOrderService;

    public TechnicianTaskService(WorkOrderRepository workOrderRepository,
                                 UserRepository userRepository,
                                 WorkOrderService workOrderService) {
        this.workOrderRepository = workOrderRepository;
        this.userRepository = userRepository;
        this.workOrderService = workOrderService;
    }

    @Transactional(readOnly = true)
    public TechnicianTaskGroupDto getMyTasks(String userEmail) {
        User user = getUserByEmail(userEmail);
        List<WorkOrder> allAssigned = workOrderRepository.findByAssignedTechnicianId(user.getId());

        List<WorkOrder> active = allAssigned.stream()
                .filter(wo -> wo.getStatus() != WorkOrderStatus.COMPLETED && wo.getStatus() != WorkOrderStatus.CANCELLED)
                .toList();

        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();
        LocalDate weekEnd = today.plusDays(7);

        List<WorkOrderResponseDto> overdue = new ArrayList<>();
        List<WorkOrderResponseDto> todayTasks = new ArrayList<>();
        List<WorkOrderResponseDto> thisWeek = new ArrayList<>();
        List<WorkOrderResponseDto> later = new ArrayList<>();

        for (WorkOrder wo : active) {
            WorkOrderResponseDto dto = workOrderService.toDto(wo);
            LocalDateTime targetDate = wo.getExpectedEndDate() != null ? wo.getExpectedEndDate() : wo.getScheduledDate();

            if (targetDate == null) {
                later.add(dto);
            } else if (targetDate.isBefore(now)) {
                overdue.add(dto);
            } else if (targetDate.toLocalDate().isEqual(today)) {
                todayTasks.add(dto);
            } else if (!targetDate.toLocalDate().isAfter(weekEnd)) {
                thisWeek.add(dto);
            } else {
                later.add(dto);
            }
        }

        return TechnicianTaskGroupDto.builder()
                .overdue(overdue)
                .today(todayTasks)
                .thisWeek(thisWeek)
                .later(later)
                .totalPending(active.size())
                .build();
    }

    @Transactional(readOnly = true)
    public List<TechnicianWorkloadDto> getWorkload(String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        List<User> technicians = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.LAB_TECHNICIAN)
                .filter(u -> user.getRole() == Role.SYSTEM_ADMIN || (institutionId != null && u.getInstitution() != null && u.getInstitution().getId().equals(institutionId)))
                .toList();

        List<TechnicianWorkloadDto> workloadList = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (User tech : technicians) {
            List<WorkOrder> woList = workOrderRepository.findByAssignedTechnicianId(tech.getId());

            int assignedCount = 0;
            int inProgressCount = 0;
            int overdueCount = 0;
            int completedTotal = 0;

            for (WorkOrder wo : woList) {
                if (wo.getStatus() == WorkOrderStatus.COMPLETED) {
                    completedTotal++;
                } else if (wo.getStatus() == WorkOrderStatus.IN_PROGRESS) {
                    inProgressCount++;
                    if (isOverdue(wo, now)) overdueCount++;
                } else if (wo.getStatus() == WorkOrderStatus.ASSIGNED) {
                    assignedCount++;
                    if (isOverdue(wo, now)) overdueCount++;
                }
            }

            workloadList.add(TechnicianWorkloadDto.builder()
                    .technicianId(tech.getId())
                    .name(tech.getFullName())
                    .email(tech.getEmail())
                    .departmentName(tech.getDepartment() != null ? tech.getDepartment().getName() : "General")
                    .assignedCount(assignedCount)
                    .inProgressCount(inProgressCount)
                    .overdueCount(overdueCount)
                    .completedTotal(completedTotal)
                    .build());
        }

        return workloadList;
    }

    private boolean isOverdue(WorkOrder wo, LocalDateTime now) {
        LocalDateTime date = wo.getExpectedEndDate() != null ? wo.getExpectedEndDate() : wo.getScheduledDate();
        return date != null && date.isBefore(now);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private void verifyManagerOrAdmin(User user) {
        if (user.getRole() != Role.LAB_MANAGER
                && user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Lab Managers or Institution Administrators can view technician workload.");
        }
    }
}
