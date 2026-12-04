package com.lab.platform.maintenance;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long>, JpaSpecificationExecutor<WorkOrder> {

    Optional<WorkOrder> findByWorkOrderNumber(String workOrderNumber);

    long countByWorkOrderNumberStartingWith(String prefix);

    List<WorkOrder> findByEquipmentIdAndStatus(Long equipmentId, WorkOrderStatus status);

    List<WorkOrder> findByEquipmentIdAndStatusIn(Long equipmentId, Collection<WorkOrderStatus> statuses);

    List<WorkOrder> findByPreventiveScheduleIdAndStatusIn(Long scheduleId, Collection<WorkOrderStatus> statuses);

    default Page<WorkOrder> findFiltered(
            Long institutionId,
            WorkOrderStatus status,
            WorkOrderType type,
            MaintenancePriority priority,
            Long equipmentId,
            Long technicianId,
            Pageable pageable
    ) {
        Specification<WorkOrder> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("equipment").get("institution").get("id"), institutionId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (equipmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("id"), equipmentId));
            }
            if (technicianId != null) {
                predicates.add(cb.equal(root.get("assignedTechnician").get("id"), technicianId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    default Page<WorkOrder> findAllFiltered(
            WorkOrderStatus status,
            WorkOrderType type,
            MaintenancePriority priority,
            Long equipmentId,
            Long technicianId,
            Pageable pageable
    ) {
        return findFiltered(null, status, type, priority, equipmentId, technicianId, pageable);
    }

    List<WorkOrder> findByEquipmentIdAndStatusOrderByActualEndDateDesc(Long equipmentId, WorkOrderStatus status);

    default List<WorkOrder> findCompletedByEquipmentInPeriod(
            Long equipmentId,
            LocalDateTime start,
            LocalDateTime end
    ) {
        return findCompletedByScopeInPeriod(null, null, equipmentId, start, end);
    }

    default List<WorkOrder> findCompletedByInstitutionInPeriod(
            Long institutionId,
            LocalDateTime start,
            LocalDateTime end
    ) {
        return findCompletedByScopeInPeriod(institutionId, null, null, start, end);
    }

    default List<WorkOrder> findCompletedByDepartmentInPeriod(
            Long departmentId,
            LocalDateTime start,
            LocalDateTime end
    ) {
        return findCompletedByScopeInPeriod(null, departmentId, null, start, end);
    }

    default List<WorkOrder> findAllCompletedInPeriod(LocalDateTime start, LocalDateTime end) {
        return findCompletedByScopeInPeriod(null, null, null, start, end);
    }

    default List<WorkOrder> findCompletedByScopeInPeriod(
            Long institutionId,
            Long departmentId,
            Long equipmentId,
            LocalDateTime start,
            LocalDateTime end
    ) {
        Specification<WorkOrder> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), WorkOrderStatus.COMPLETED));
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("equipment").get("institution").get("id"), institutionId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("department").get("id"), departmentId));
            }
            if (equipmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("id"), equipmentId));
            }
            if (start != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("actualEndDate"), start));
            }
            if (end != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("actualStartDate"), end));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, Sort.by(Sort.Direction.DESC, "actualEndDate"));
    }

    long countByAssignedTechnicianIdAndStatus(Long technicianId, WorkOrderStatus status);

    List<WorkOrder> findByAssignedTechnicianId(Long technicianId);
}
