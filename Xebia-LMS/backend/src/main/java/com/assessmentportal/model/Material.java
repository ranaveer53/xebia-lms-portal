package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.PrePersist;
import javax.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "ap_materials")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Material {

    @Id
    private String id;

    private String title;

    private String subject;

    private String batch;

    private String fileName;

    private String fileSize;

    @Column(length = 1000)
    private String fileUrl;

    private String uploadedBy;

    private String uploadedAt;

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.trim().isEmpty()) {
            this.id = "mat-" + UUID.randomUUID().toString().substring(0, 8);
        }
    }
}
