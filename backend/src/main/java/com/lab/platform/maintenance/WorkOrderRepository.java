package com.lab.platform.maintenance;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {

    Optional<WorkOrder> findByWorkOrderNumber(String workOrderNumber);

    long countByWorkOrderNumberStartingWith(String prefix);

    List<WorkOrder> findByEquipmentIdAndStatus(Long equipmentId, WorkOrderStatus status);

    List<WorkOrder> findByEquipmentIdAndStatusIn(Long equipmentId, Collection<WorkOrderStatus> statuses);

    List<WorkOrder> findByPreventiveScheduleIdAndStatusIn(Long scheduleId, Collection<WorkOrderStatus> statuses);

    @Query("SELECT wo FROM WorkOrder wo WHERE wo.equipment.institution.id = :institutionId " +
           "AND (:status IS NULL OR wo.status = :status) " +
           "AND (:type IS NULL OR wo.type = :type) " +
           "AND (:priority IS NULL OR wo.priority = :priority) " +
           "AND (:equipmentId IS NULL OR wo.equipment.id = :equipmentId) " +
           "AND (:technicianId IS NULL OR (wo.assignedTechnician IS NOT NULL AND wo.assignedTechnician.id = :technicianId))")
    Page<WorkOrder> findFiltered(
            @Param("institutionId") Long institutionId,
            @Param("status") WorkOrderStatus status,
            @Param("type") WorkOrderType type,
            @Param("priority") MaintenancePriority priority,
            @Param("equipmentId") Long equipmentId,
            @Param("technicianId") Long technicianId,
            Pageable pageable
    );

    @Query("SELECT wo FROM WorkOrder wo WHERE (:status IS NULL OR wo.status = :status) " +
           "AND (:type IS NULL OR wo.type = :type) " +
           "AND (:priority IS NULL OR wo.priority = :priority) " +
           "AND (:equipmentId IS NULL OR wo.equipment.id = :equipmentId) " +
           "AND (:technicianId IS NULL OR (wo.assignedTechnician IS NOT NULL AND wo.assignedTechnician.id = :technicianId))")
    Page<WorkOrder> findAllFiltered(
            @Param("status") WorkOrderStatus status,
            @Param("type") WorkOrderType type,
            @Param("priority") MaintenancePriority priority,
            @Param("equipmentId") Long equipmentId,
            @Param("technicianId") Long technicianId,
            Pageable pageable
    );

    List<WorkOrder> findByEquipmentIdAndStatusOrderByActualEndDateDesc(Long equipmentId, WorkOrderStatus status);

    @Query("SELECT wo FROM WorkOrder wo WHERE wo.equipment.id = :equipmentId " +
           "AND wo.status = 'COMPLETED' " +
           "AND (:start IS NULL OR wo.actualEndDate >= :start) " +
           "AND (:end IS NULL OR wo.actualStartDate <= :end) " +
           "ORDER BY wo.actualEndDate DESC")
    List<WorkOrder> findCompletedByEquipmentInPeriod(
            @Param("equipmentId") Long equipmentId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("SELECT wo FROM WorkOrder wo WHERE wo.equipment.institution.id = :institutionId " +
           "AND wo.status = 'COMPLETED' " +
           "AND (:start IS NULL OR wo.actualEndDate >= :start) " +
           "AND (:end IS NULL OR wo.actualStartDate <= :end)")
    List<WorkOrder> findCompletedByInstitutionInPeriod(
            @Param("institutionId") Long institutionId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("SELECT wo FROM WorkOrder wo WHERE wo.equipment.department.id = :departmentId " +
           "AND wo.status = 'COMPLETED' " +
           "AND (:start IS NULL OR wo.actualEndDate >= :start) " +
           "AND (:end IS NULL OR wo.actualStartDate <= :end)")
    List<WorkOrder> findCompletedByDepartmentInPeriod(
            @Param("departmentId") Long departmentId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    long countByAssignedTechnicianIdAndStatus(Long technicianId, WorkOrderStatus status);

    List<WorkOrder> findByAssignedTechnicianId(Long technicianId);
}
