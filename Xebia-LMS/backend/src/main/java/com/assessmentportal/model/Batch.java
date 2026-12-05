package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "ap_batches")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Batch {

    @Id
    private String id;

    private String batchName;

    private String course;

    private String subject;

    private String description;

    private String startDate;

    private String endDate;

    private String createdBy;

    private String createdAt;

    private String updatedAt;
}
