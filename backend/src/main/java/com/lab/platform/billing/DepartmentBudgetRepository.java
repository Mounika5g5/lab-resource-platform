package com.lab.platform.billing;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentBudgetRepository extends JpaRepository<DepartmentBudget, Long>, JpaSpecificationExecutor<DepartmentBudget> {

    Optional<DepartmentBudget> findByDepartmentIdAndFiscalYear(Long departmentId, Integer fiscalYear);

    List<DepartmentBudget> findByInstitutionIdAndFiscalYear(Long institutionId, Integer fiscalYear);

    List<DepartmentBudget> findByInstitutionId(Long institutionId);

    default List<DepartmentBudget> findByInstitutionAndFiscalYearFiltered(
            Long institutionId,
            Integer fiscalYear
    ) {
        Specification<DepartmentBudget> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("institution").get("id"), institutionId));
            }
            if (fiscalYear != null) {
                predicates.add(cb.equal(root.get("fiscalYear"), fiscalYear));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, Sort.by(Sort.Direction.ASC, "department.name"));
    }
}
