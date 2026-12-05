package com.xebia.lms.repository;

import com.xebia.lms.model.LessonProgress;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LessonProgressRepository extends JpaRepository<LessonProgress, String> {
    List<LessonProgress> findByLearnerIdAndCourseId(String learnerId, String courseId);
    List<LessonProgress> findByLearnerId(String learnerId);
    Optional<LessonProgress> findByLearnerIdAndSubmoduleId(String learnerId, String submoduleId);
}
