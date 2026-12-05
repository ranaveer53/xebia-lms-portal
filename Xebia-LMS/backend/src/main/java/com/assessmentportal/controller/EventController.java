package com.assessmentportal.controller;

import com.assessmentportal.dto.EventRegistrationResponse;
import com.assessmentportal.model.Event;
import com.assessmentportal.model.EventRegistration;
import com.assessmentportal.repository.EventRegistrationRepository;
import com.assessmentportal.repository.EventRepository;
import com.assessmentportal.repository.UserRepository;
import com.xebia.lms.model.Notification;
import com.xebia.lms.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/events")
public class EventController {

    private final EventRepository eventRepository;
    private final EventRegistrationRepository eventRegistrationRepository;
    private final UserRepository userRepository;
    private final com.xebia.lms.repository.UserRepository jpaUserRepository;
    private final NotificationRepository notificationRepository;

    public EventController(
            EventRepository eventRepository,
            EventRegistrationRepository eventRegistrationRepository,
            UserRepository userRepository,
            com.xebia.lms.repository.UserRepository jpaUserRepository,
            NotificationRepository notificationRepository) {
        this.eventRepository = eventRepository;
        this.eventRegistrationRepository = eventRegistrationRepository;
        this.userRepository = userRepository;
        this.jpaUserRepository = jpaUserRepository;
        this.notificationRepository = notificationRepository;
    }

    private Instant parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) return null;
        try {
            if (!dateStr.contains("T")) dateStr = dateStr + "T00:00:00Z";
            else if (dateStr.length() == 16) dateStr = dateStr + ":00Z";
            else if (dateStr.length() == 19) dateStr = dateStr + "Z";
            return Instant.parse(dateStr);
        } catch (Exception e) {
            try { return Instant.parse(dateStr); } catch (Exception ex) { return null; }
        }
    }

    private String validateEvent(Event event) {
        if (event.getTitle() == null || event.getTitle().trim().isEmpty()) return "Title is required.";
        if (event.getDescription() == null || event.getDescription().trim().isEmpty()) return "Description is required.";
        if (event.getStartDate() == null || event.getStartDate().isEmpty()) return "Start date is required.";
        if (event.getEndDate() == null || event.getEndDate().isEmpty()) return "End date is required.";
        if (event.getRegistrationDeadline() == null || event.getRegistrationDeadline().isEmpty()) return "Registration deadline is required.";
        if (event.getMaximumCapacity() <= 0) return "Maximum capacity must be greater than 0.";
        if (event.getMode() == null || event.getMode().trim().isEmpty()) return "Event mode is required.";

        Instant start = parseDate(event.getStartDate());
        Instant end = parseDate(event.getEndDate());
        Instant deadline = parseDate(event.getRegistrationDeadline());
        if (start == null) return "Invalid Start Date format.";
        if (end == null) return "Invalid End Date format.";
        if (deadline == null) return "Invalid Registration Deadline format.";
        if (start.isAfter(end)) return "Start date must be before end date.";
        if (deadline.isAfter(start)) return "Registration deadline must be before the event start date.";
        return null;
    }

    @PostMapping
    public ResponseEntity<?> createEvent(@RequestBody Event event, @RequestParam(required = false) String userId) {
        String validationError = validateEvent(event);
        if (validationError != null) return ResponseEntity.badRequest().body(Map.of("error", validationError));

        if (event.getStatus() == null || event.getStatus().isEmpty()) event.setStatus("DRAFT");
        event.setCreatedAt(Instant.now().toString());
        event.setUpdatedAt(Instant.now().toString());
        event.setCreatedBy(userId != null ? userId : "admin");
        event.setCurrentRegistrations(0);
        if (event.getBannerImage() == null || event.getBannerImage().trim().isEmpty()) {
            event.setBannerImage("https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=400&fit=crop");
        }

        Event saved = eventRepository.save(event);
        if ("PUBLISHED".equalsIgnoreCase(saved.getStatus())) {
            notificationRepository.save(Notification.builder()
                    .id("notif-" + System.currentTimeMillis())
                    .recipientId("ALL")
                    .recipientRole("ALL")
                    .title("New Event Published")
                    .message("Event '" + saved.getTitle() + "' is now open for registration.")
                    .type("event")
                    .relatedId(saved.getId())
                    .link("/events/" + saved.getId())
                    .isRead(false)
                    .createdAt(Instant.now().toString())
                    .build());
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateEvent(@PathVariable String id, @RequestBody Event event) {
        Optional<Event> existingOpt = eventRepository.findById(id);
        if (existingOpt.isEmpty()) return ResponseEntity.notFound().build();

        String validationError = validateEvent(event);
        if (validationError != null) return ResponseEntity.badRequest().body(Map.of("error", validationError));

        Event existing = existingOpt.get();
        existing.setTitle(event.getTitle());
        existing.setDescription(event.getDescription());
        existing.setBannerImage(event.getBannerImage() != null && !event.getBannerImage().trim().isEmpty()
                ? event.getBannerImage() : "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=400&fit=crop");
        existing.setCategory(event.getCategory());
        existing.setDepartment(event.getDepartment());
        existing.setOrganizer(event.getOrganizer());
        existing.setVenue(event.getVenue());
        existing.setLocation(event.getLocation());
        existing.setStartDate(event.getStartDate());
        existing.setEndDate(event.getEndDate());
        existing.setRegistrationDeadline(event.getRegistrationDeadline());
        existing.setMaximumCapacity(event.getMaximumCapacity());
        existing.setEligibility(event.getEligibility());
        existing.setBatchRestrictions(event.getBatchRestrictions() != null ? new ArrayList<>(event.getBatchRestrictions()) : new ArrayList<>());
        existing.setCourseRestrictions(event.getCourseRestrictions() != null ? new ArrayList<>(event.getCourseRestrictions()) : new ArrayList<>());
        existing.setMode(event.getMode());
        existing.setMeetingLink(event.getMeetingLink());
        existing.setStatus(event.getStatus());
        existing.setUpdatedAt(Instant.now().toString());
        return ResponseEntity.ok(eventRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteEvent(@PathVariable String id) {
        if (!eventRepository.existsById(id)) return ResponseEntity.notFound().build();
        eventRepository.deleteById(id);
        eventRegistrationRepository.deleteAll(eventRegistrationRepository.findByEventId(id));
        return ResponseEntity.ok(Map.of("message", "Event and all its registrations deleted successfully."));
    }

    @PostMapping("/{id}/publish")
    public ResponseEntity<?> publishEvent(@PathVariable String id) {
        Optional<Event> eventOpt = eventRepository.findById(id);
        if (eventOpt.isEmpty()) return ResponseEntity.notFound().build();
        Event event = eventOpt.get();
        event.setStatus("PUBLISHED");
        event.setUpdatedAt(Instant.now().toString());
        Event saved = eventRepository.save(event);

        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId("ALL")
                .recipientRole("ALL")
                .title("Event Published")
                .message("'" + saved.getTitle() + "' is open for registration.")
                .type("event")
                .relatedId(saved.getId())
                .link("/events/" + saved.getId())
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/{id}/close")
    public ResponseEntity<?> closeEvent(@PathVariable String id) {
        Optional<Event> eventOpt = eventRepository.findById(id);
        if (eventOpt.isEmpty()) return ResponseEntity.notFound().build();
        Event event = eventOpt.get();
        event.setStatus("CLOSED");
        event.setUpdatedAt(Instant.now().toString());
        return ResponseEntity.ok(eventRepository.save(event));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getEventById(@PathVariable String id) {
        return eventRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping
    public List<Event> getEvents(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String mode,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String timeFilter,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String batch,
            @RequestParam(required = false) Boolean seatsAvailable) {

        List<Event> allEvents = eventRepository.findAll();
        Instant now = Instant.now();

        return allEvents.stream().filter(e -> {
            if (role != null && (role.equalsIgnoreCase("learner") || role.equalsIgnoreCase("teacher"))) {
                if (e.getStatus() == null || e.getStatus().equalsIgnoreCase("DRAFT")) return false;
                if (role.equalsIgnoreCase("learner") && batch != null && !batch.isEmpty()) {
                    if (e.getBatchRestrictions() != null && !e.getBatchRestrictions().isEmpty()) {
                        boolean allowed = e.getBatchRestrictions().stream().anyMatch(b -> b != null && b.trim().equalsIgnoreCase(batch.trim()));
                        if (!allowed) return false;
                    }
                }
            }
            if (category != null && !category.isEmpty() && !category.equalsIgnoreCase("All") &&
                    (e.getCategory() == null || !e.getCategory().equalsIgnoreCase(category))) return false;
            if (department != null && !department.isEmpty() && !department.equalsIgnoreCase("All") &&
                    (e.getDepartment() == null || !e.getDepartment().equalsIgnoreCase(department))) return false;
            if (mode != null && !mode.isEmpty() && !mode.equalsIgnoreCase("All") &&
                    (e.getMode() == null || !e.getMode().equalsIgnoreCase(mode))) return false;
            if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("All") &&
                    (e.getStatus() == null || !e.getStatus().equalsIgnoreCase(status))) return false;
            if (timeFilter != null && !timeFilter.isEmpty()) {
                Instant start = parseDate(e.getStartDate());
                Instant end = parseDate(e.getEndDate());
                if (timeFilter.equalsIgnoreCase("upcoming") && (start == null || start.isBefore(now))) return false;
                if (timeFilter.equalsIgnoreCase("completed") && (end == null || end.isAfter(now))) return false;
            }
            if (seatsAvailable != null && seatsAvailable && e.getCurrentRegistrations() >= e.getMaximumCapacity()) return false;
            if (search != null && !search.trim().isEmpty()) {
                String q = search.toLowerCase();
                boolean m = (e.getTitle() != null && e.getTitle().toLowerCase().contains(q)) ||
                        (e.getDepartment() != null && e.getDepartment().toLowerCase().contains(q)) ||
                        (e.getLocation() != null && e.getLocation().toLowerCase().contains(q));
                if (!m) return false;
            }
            return true;
        }).sorted(Comparator.comparing(Event::getStartDate, Comparator.nullsLast(Comparator.naturalOrder())))
          .collect(Collectors.toList());
    }

    @GetMapping("/admin")
    public List<Event> getAdminEvents() {
        return eventRepository.findAll().stream()
                .sorted(Comparator.comparing(Event::getStartDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .collect(Collectors.toList());
    }

    @PostMapping("/{id}/register")
    public ResponseEntity<?> registerForEvent(@PathVariable String id, @RequestParam String userId) {
        Optional<Event> eventOpt = eventRepository.findById(id);
        if (eventOpt.isEmpty()) return ResponseEntity.notFound().build();
        Event event = eventOpt.get();

        Optional<com.xebia.lms.model.User> jpaOpt = jpaUserRepository.findById(userId);
        if (jpaOpt.isEmpty() && userRepository.findById(userId).isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "User not found."));
        }
        String userRole = jpaOpt.map(com.xebia.lms.model.User::getRole).orElseGet(() -> userRepository.findById(userId).map(com.assessmentportal.model.User::getRole).orElse("learner"));
        String userBatch = jpaOpt.map(com.xebia.lms.model.User::getBatch).orElseGet(() -> userRepository.findById(userId).map(com.assessmentportal.model.User::getBatch).orElse(""));

        if (!"PUBLISHED".equalsIgnoreCase(event.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Registration is not open for this event."));
        }
        Optional<EventRegistration> existingReg = eventRegistrationRepository.findByEventIdAndLearnerId(id, userId);
        if (existingReg.isPresent() && "REGISTERED".equalsIgnoreCase(existingReg.get().getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "You are already registered for this event."));
        }
        if (event.getCurrentRegistrations() >= event.getMaximumCapacity()) {
            return ResponseEntity.badRequest().body(Map.of("error", "This event is at maximum capacity."));
        }
        Instant deadline = parseDate(event.getRegistrationDeadline());
        if (deadline != null && Instant.now().isAfter(deadline)) {
            return ResponseEntity.badRequest().body(Map.of("error", "The registration deadline has passed."));
        }
        if ("learner".equalsIgnoreCase(userRole) && event.getBatchRestrictions() != null && !event.getBatchRestrictions().isEmpty()) {
            String effectiveBatch = (userBatch != null && !userBatch.isEmpty()) ? userBatch : "Batch A";
            boolean allowed = event.getBatchRestrictions().stream().anyMatch(b -> b != null && b.trim().equalsIgnoreCase(effectiveBatch.trim()));
            if (!allowed) {
                return ResponseEntity.badRequest().body(Map.of("error", "Your batch (" + effectiveBatch + ") is not eligible for this event."));
            }
        }

        EventRegistration registration = existingReg.orElseGet(EventRegistration::new);
        registration.setEventId(id);
        registration.setLearnerId(userId);
        registration.setStatus("REGISTERED");
        registration.setRegistrationTime(Instant.now().toString());
        eventRegistrationRepository.save(registration);

        long activeCount = eventRegistrationRepository.findByEventIdAndStatus(id, "REGISTERED").size();
        event.setCurrentRegistrations((int) activeCount);
        eventRepository.save(event);
        return ResponseEntity.ok(Map.of("message", "Registered successfully!", "event", event));
    }

    @DeleteMapping("/{id}/register")
    public ResponseEntity<?> cancelRegistration(@PathVariable String id, @RequestParam String userId) {
        Optional<Event> eventOpt = eventRepository.findById(id);
        if (eventOpt.isEmpty()) return ResponseEntity.notFound().build();
        Event event = eventOpt.get();

        Optional<EventRegistration> existingReg = eventRegistrationRepository.findByEventIdAndLearnerId(id, userId);
        if (existingReg.isEmpty() || !"REGISTERED".equalsIgnoreCase(existingReg.get().getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "No active registration found."));
        }
        Instant deadline = parseDate(event.getRegistrationDeadline());
        if (deadline != null && Instant.now().isAfter(deadline)) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot cancel registration after the deadline."));
        }

        EventRegistration reg = existingReg.get();
        reg.setStatus("CANCELLED");
        eventRegistrationRepository.save(reg);

        long activeCount = eventRegistrationRepository.findByEventIdAndStatus(id, "REGISTERED").size();
        event.setCurrentRegistrations((int) activeCount);
        eventRepository.save(event);
        return ResponseEntity.ok(Map.of("message", "Registration cancelled successfully.", "event", event));
    }

    @GetMapping("/{id}/registrations")
    public List<EventRegistrationResponse> getEventRegistrations(@PathVariable String id) {
        List<EventRegistration> registrations = eventRegistrationRepository.findByEventId(id);
        List<EventRegistrationResponse> responseList = new ArrayList<>();
        for (EventRegistration reg : registrations) {
            Optional<com.xebia.lms.model.User> jpaOpt = jpaUserRepository.findById(reg.getLearnerId());
            if (jpaOpt.isPresent()) {
                com.xebia.lms.model.User u = jpaOpt.get();
                responseList.add(new EventRegistrationResponse(
                        reg.getId(), reg.getEventId(), reg.getLearnerId(),
                        u.getLearnerName(), u.getEmail(), u.getBatch(), u.getRollNumber(),
                        reg.getRegistrationTime(), reg.getStatus()
                ));
            } else {
                userRepository.findById(reg.getLearnerId()).ifPresent(u -> responseList.add(new EventRegistrationResponse(
                        reg.getId(), reg.getEventId(), reg.getLearnerId(),
                        u.getName(), u.getEmail(), u.getBatch(), u.getRollNumber(),
                        reg.getRegistrationTime(), reg.getStatus()
                )));
            }
        }
        return responseList;
    }

    @GetMapping("/my")
    public List<Event> getMyRegisteredEvents(@RequestParam String userId) {
        List<EventRegistration> myRegs = eventRegistrationRepository.findByLearnerId(userId).stream()
                .filter(reg -> "REGISTERED".equalsIgnoreCase(reg.getStatus()))
                .collect(Collectors.toList());
        List<Event> myEvents = new ArrayList<>();
        for (EventRegistration reg : myRegs) {
            eventRepository.findById(reg.getEventId()).ifPresent(myEvents::add);
        }
        return myEvents.stream()
                .sorted(Comparator.comparing(Event::getStartDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .collect(Collectors.toList());
    }
}
