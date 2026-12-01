package com.lab.platform.sharing;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface SharingListingRepository extends JpaRepository<SharingListing, Long>, JpaSpecificationExecutor<SharingListing> {

    Optional<SharingListing> findByEquipmentId(Long equipmentId);

    List<SharingListing> findByActiveTrue();

    /**
     * Dynamic specification-based search to avoid PostgreSQL untyped-null issues
     * (e.g., ERROR: function lower(bytea) does not exist) when optional filters are null.
     */
    default List<SharingListing> searchListings(Long institutionId, String category, String keyword) {
        Specification<SharingListing> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (institutionId != null) {
                predicates.add(cb.equal(
                        root.get("equipment").get("department").get("institution").get("id"),
                        institutionId
                ));
            }

            if (category != null && !category.trim().isEmpty()) {
                predicates.add(cb.equal(
                        cb.lower(root.get("equipment").get("category")),
                        category.trim().toLowerCase()
                ));
            }

            if (keyword != null && !keyword.trim().isEmpty()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("equipment").get("name")), pattern),
                        cb.like(cb.lower(root.get("equipment").get("description")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return findAll(spec);
    }
}
