package com.assessmentportal.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

import javax.persistence.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "ap_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Event {

    @Id
    private String id;

    private String title;

    @Column(length = 4000)
    private String description;

    @Column(length = 1000)
    private String bannerImage;

    private String category;

    private String department;

    private String organizer;

    private String venue;

    private String location;

    private String startDate;

    private String endDate;

    private String registrationDeadline;

    private int maximumCapacity;

    private int currentRegistrations = 0;

    private String eligibility;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_event_batch_restrictions", joinColumns = @JoinColumn(name = "event_id"))
    @Column(name = "batch_name")
    @Fetch(FetchMode.SUBSELECT)
    private List<String> batchRestrictions = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_event_course_restrictions", joinColumns = @JoinColumn(name = "event_id"))
    @Column(name = "course_id")
    @Fetch(FetchMode.SUBSELECT)
    private List<String> courseRestrictions = new ArrayList<>();

    private String mode; // ONLINE, OFFLINE, HYBRID

    @Column(length = 1000)
    private String meetingLink;

    private String status; // DRAFT, PUBLISHED, CLOSED, CANCELLED

    private String createdBy;

    private String createdAt;

    private String updatedAt;

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.trim().isEmpty()) {
            this.id = "evt-" + UUID.randomUUID().toString().substring(0, 8);
        }
    }
}
