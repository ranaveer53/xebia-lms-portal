package com.assessmentportal.repository;

import com.assessmentportal.model.Assessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository("mongoAssessmentRepository")
public interface AssessmentRepository extends JpaRepository<Assessment, String> {
    @Query("SELECT DISTINCT a FROM ApAssessment a LEFT JOIN a.batches b WHERE LOWER(a.batch) = LOWER(:batch) OR LOWER(b) = LOWER(:batch)")
    List<Assessment> findByBatchOrBatchesContaining(@Param("batch") String batch);
}
