package com.lab.platform.maintenance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkOrderServiceLogRepository extends JpaRepository<WorkOrderServiceLog, Long> {

    List<WorkOrderServiceLog> findByWorkOrderIdOrderByCreatedAtDesc(Long workOrderId);

    List<WorkOrderServiceLog> findByWorkOrderIdOrderByCreatedAtAsc(Long workOrderId);
}
