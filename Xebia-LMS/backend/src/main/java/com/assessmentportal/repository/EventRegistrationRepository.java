package com.assessmentportal.repository;

import com.assessmentportal.model.EventRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventRegistrationRepository extends JpaRepository<EventRegistration, String> {
    List<EventRegistration> findByEventId(String eventId);
    List<EventRegistration> findByLearnerId(String learnerId);
    Optional<EventRegistration> findByEventIdAndLearnerId(String eventId, String learnerId);
    List<EventRegistration> findByEventIdAndStatus(String eventId, String status);
}
