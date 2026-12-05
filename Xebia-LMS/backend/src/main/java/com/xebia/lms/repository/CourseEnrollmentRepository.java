package com.xebia.lms.repository;

import com.xebia.lms.model.CourseEnrollment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, String> {
    List<CourseEnrollment> findByCourseId(String courseId);
    List<CourseEnrollment> findByLearnerId(String learnerId);
    Optional<CourseEnrollment> findByCourseIdAndLearnerId(String courseId, String learnerId);
    long countByCourseId(String courseId);
    void deleteByCourseIdAndLearnerId(String courseId, String learnerId);
}
