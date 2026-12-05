package com.assessmentportal.repository;

import com.assessmentportal.model.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository("mongoSubmissionRepository")
public interface SubmissionRepository extends JpaRepository<Submission, String> {
    List<Submission> findByAssessmentId(String assessmentId);
    List<Submission> findByLearnerId(String learnerId);
    Optional<Submission> findByAssessmentIdAndLearnerId(String assessmentId, String learnerId);
}
