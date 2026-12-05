package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.*;
import java.util.HashMap;
import java.util.Map;

@Entity(name = "ApSubmission")
@Table(name = "ap_submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Submission {

    @Id
    private String id;

    private String assessmentId;

    private String assessmentTitle;

    private String subject;

    private String batch;

    private String learnerId;

    private String learnerName;

    private String learnerEmail;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_submission_answers", joinColumns = @JoinColumn(name = "submission_id"))
    @MapKeyColumn(name = "question_id")
    @Column(name = "answer_text", length = 4000)
    private Map<String, String> answers = new HashMap<>();

    private String status;

    private Integer marksObtained;

    private int totalMarks;

    @Column(length = 4000)
    private String feedback;

    private String submittedAt;

    private Double percentage;

    @Column(length = 1000)
    private String submittedFileUrl;

    private String submittedFileName;

    private String rollNumber;

    private String deadline;
}
