package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "ap_certificates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Certificate {
    @Id
    private String id;

    private String studentId;
    private String studentName;
    private String assessmentId;
    private String assessmentTitle;
    private String subject;
    private double percentage;
    private int marksObtained;
    private int totalMarks;
    private String issueDate;
    private int downloadCount;
    private String certificateUrl;
    private String status;
}
