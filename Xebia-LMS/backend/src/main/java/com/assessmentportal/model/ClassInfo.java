package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "ap_class_info")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ClassInfo {

    @Id
    private String id;

    private String name;

    private String batch;

    private String subject;

    private String time;

    private String teacherName;

    private String room;
}
