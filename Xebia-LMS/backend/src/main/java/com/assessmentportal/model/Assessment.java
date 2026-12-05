package com.assessmentportal.model;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

import javax.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity(name = "ApAssessment")
@Table(name = "ap_assessments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Assessment {

    @Id
    private String id;

    private String title;

    private String subject;

    private String batch;

    @Column(length = 4000)
    private String instructions;

    private String questionType;

    private int totalMarks;

    private String deadline;

    private String status;

    private String createdAt;

    private String courseId;

    private String createdBy;

    private Integer durationMinutes;

    private Integer passingScore;

    @Column(length = 1000)
    private String fileUrl;

    private String fileName;

    private String fileSize;

    @Embedded
    @AttributeOverrides({
        @AttributeOverride(name = "originalName", column = @Column(name = "af_original_name")),
        @AttributeOverride(name = "filename", column = @Column(name = "af_filename")),
        @AttributeOverride(name = "fileUrl", column = @Column(name = "af_file_url", length = 1000)),
        @AttributeOverride(name = "mimeType", column = @Column(name = "af_mime_type")),
        @AttributeOverride(name = "size", column = @Column(name = "af_size")),
        @AttributeOverride(name = "uploadedAt", column = @Column(name = "af_uploaded_at"))
    })
    private AssessmentFile file;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_assessment_batches", joinColumns = @JoinColumn(name = "assessment_id"))
    @Column(name = "batch_name")
    @Fetch(FetchMode.SUBSELECT)
    private List<String> batches = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_assessment_assigned_to", joinColumns = @JoinColumn(name = "assessment_id"))
    @Column(name = "learner_email")
    @Fetch(FetchMode.SUBSELECT)
    private List<String> assignedTo = new ArrayList<>();

    @OneToMany(mappedBy = "assessment", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    @JsonManagedReference
    private List<Question> questions = new ArrayList<>();

    public void syncQuestions() {
        if (questions != null) {
            for (int i = 0; i < questions.size(); i++) {
                Question q = questions.get(i);
                if (q.getId() == null || q.getId().trim().isEmpty()) {
                    q.setId("q-" + System.currentTimeMillis() + "-" + i);
                }
                q.setAssessment(this);
            }
        }
    }

    public List<String> getBatches() {
        if (batches == null || batches.isEmpty()) {
            List<String> list = new ArrayList<>();
            if (batch != null && !batch.trim().isEmpty()) {
                list.add(batch);
            }
            return list;
        }
        return batches;
    }
}
