package com.lab.platform.billing;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceNumber(String invoiceNumber);

    long countByInvoiceNumberStartingWith(String prefix);

    @Query("SELECT inv FROM Invoice inv WHERE inv.institution.id = :institutionId " +
           "AND (:status IS NULL OR inv.status = :status) " +
           "AND (:departmentId IS NULL OR (inv.department IS NOT NULL AND inv.department.id = :departmentId)) " +
           "ORDER BY inv.createdAt DESC")
    Page<Invoice> findFiltered(
            @Param("institutionId") Long institutionId,
            @Param("status") InvoiceStatus status,
            @Param("departmentId") Long departmentId,
            Pageable pageable
    );

    @Query("SELECT inv FROM Invoice inv WHERE (:status IS NULL OR inv.status = :status) " +
           "AND (:departmentId IS NULL OR (inv.department IS NOT NULL AND inv.department.id = :departmentId)) " +
           "ORDER BY inv.createdAt DESC")
    Page<Invoice> findAllFiltered(
            @Param("status") InvoiceStatus status,
            @Param("departmentId") Long departmentId,
            Pageable pageable
    );
}
