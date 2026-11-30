package com.lab.platform.maintenance;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    Page<MaintenanceRequest> findByUserId(Long userId, Pageable pageable);

    @Query("SELECT mr FROM MaintenanceRequest mr WHERE mr.equipment.institution.id = :institutionId " +
           "AND (:status IS NULL OR mr.status = :status) " +
           "AND (:priority IS NULL OR mr.priority = :priority) " +
           "AND (:equipmentId IS NULL OR mr.equipment.id = :equipmentId)")
    Page<MaintenanceRequest> findQueue(
            @Param("institutionId") Long institutionId,
            @Param("status") MaintenanceRequestStatus status,
            @Param("priority") MaintenancePriority priority,
            @Param("equipmentId") Long equipmentId,
            Pageable pageable
    );

    @Query("SELECT mr FROM MaintenanceRequest mr WHERE mr.user.id = :userId " +
           "AND (:status IS NULL OR mr.status = :status) " +
           "AND (:priority IS NULL OR mr.priority = :priority) " +
           "AND (:equipmentId IS NULL OR mr.equipment.id = :equipmentId)")
    Page<MaintenanceRequest> findMyRequests(
            @Param("userId") Long userId,
            @Param("status") MaintenanceRequestStatus status,
            @Param("priority") MaintenancePriority priority,
            @Param("equipmentId") Long equipmentId,
            Pageable pageable
    );
}
