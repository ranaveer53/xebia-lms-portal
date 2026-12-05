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
@Table(name = "lesson_progress")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LessonProgress {

    @Id
    private String id;

    @Column(name = "learner_id", nullable = false)
    private String learnerId;

    @Column(name = "course_id", nullable = false)
    private String courseId;

    @Column(name = "submodule_id", nullable = false)
    private String submoduleId;

    @Builder.Default
    private Boolean completed = true;

    @Column(name = "completed_at")
    private String completedAt;
}
