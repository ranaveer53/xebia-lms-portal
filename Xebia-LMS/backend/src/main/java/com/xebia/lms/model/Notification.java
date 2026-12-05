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
@Table(name = "notifications")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    private String id;

    @Column(name = "recipient_id")
    private String recipientId;

    @Column(name = "recipient_role")
    private String recipientRole;

    @Column(nullable = false)
    private String title;

    @Column(length = 1000)
    private String message;

    private String type; // assessment, course, event, grade, announcement

    @Column(name = "related_id")
    private String relatedId;

    private String link;

    @Builder.Default
    @Column(name = "is_read")
    private Boolean isRead = false;

    @Column(name = "created_at")
    private String createdAt;
}
