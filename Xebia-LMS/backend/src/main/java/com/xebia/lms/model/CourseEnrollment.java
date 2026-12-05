package com.xebia.lms.model;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "course_enrollments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseEnrollment {

    @Id
    private String id;

    @Column(name = "course_id", nullable = false)
    private String courseId;

    @Column(name = "learner_id", nullable = false)
    private String learnerId;

    @Column(name = "learner_email")
    private String learnerEmail;

    @Column(name = "learner_name")
    private String learnerName;

    @Column(name = "enrolled_at")
    private String enrolledAt;

    @Builder.Default
    @Column(name = "progress_percentage")
    private Integer progressPercentage = 0;

    @Builder.Default
    @Column(name = "completed_lessons")
    private Integer completedLessons = 0;

    @Builder.Default
    @Column(name = "total_lessons")
    private Integer totalLessons = 0;
}
