package com.lab.platform.billing;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentBudgetRepository extends JpaRepository<DepartmentBudget, Long> {

    Optional<DepartmentBudget> findByDepartmentIdAndFiscalYear(Long departmentId, Integer fiscalYear);

    List<DepartmentBudget> findByInstitutionIdAndFiscalYear(Long institutionId, Integer fiscalYear);

    List<DepartmentBudget> findByInstitutionId(Long institutionId);

    @Query("SELECT b FROM DepartmentBudget b WHERE b.institution.id = :institutionId " +
           "AND (:fiscalYear IS NULL OR b.fiscalYear = :fiscalYear) " +
           "ORDER BY b.department.name ASC")
    List<DepartmentBudget> findByInstitutionAndFiscalYearFiltered(
            @Param("institutionId") Long institutionId,
            @Param("fiscalYear") Integer fiscalYear
    );
}
