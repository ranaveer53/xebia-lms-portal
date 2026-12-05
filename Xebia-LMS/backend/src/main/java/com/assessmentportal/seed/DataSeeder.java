package com.assessmentportal.seed;

import com.assessmentportal.model.*;
import com.assessmentportal.repository.*;
import com.xebia.lms.model.Notification;
import com.xebia.lms.repository.NotificationRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component("mongoDataSeeder")
@Order(2)
public class DataSeeder implements CommandLineRunner {

    private final ClassInfoRepository classInfoRepository;
    private final AssessmentRepository assessmentRepository;
    private final SubmissionRepository submissionRepository;
    private final MaterialRepository materialRepository;
    private final BatchRepository batchRepository;
    private final EventRepository eventRepository;
    private final NotificationRepository notificationRepository;

    public DataSeeder(
            ClassInfoRepository classInfoRepository,
            AssessmentRepository assessmentRepository,
            SubmissionRepository submissionRepository,
            MaterialRepository materialRepository,
            BatchRepository batchRepository,
            EventRepository eventRepository,
            NotificationRepository notificationRepository) {
        this.classInfoRepository = classInfoRepository;
        this.assessmentRepository = assessmentRepository;
        this.submissionRepository = submissionRepository;
        this.materialRepository = materialRepository;
        this.batchRepository = batchRepository;
        this.eventRepository = eventRepository;
        this.notificationRepository = notificationRepository;
    }

    @Override
    public void run(String... args) {
        seedBatches();
        seedClasses();
        seedAssessments();
        seedMaterials();
        seedEvents();
        seedNotifications();
    }

    private void seedBatches() {
        if (batchRepository.count() > 0) return;
        String now = LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME);
        List<Batch> batches = Arrays.asList(
                new Batch("batch-1", "Batch A", "Next.js Production Architecture", "Frontend Architecture", "Primary cohort for Batch A consultants", "2026-01-01", "2026-12-31", "u-admin", now, now),
                new Batch("batch-2", "Batch B", "Enterprise Backend Architecture with Spring Boot", "Backend & Systems", "Primary cohort for Batch B consultants", "2026-01-01", "2026-12-31", "u-admin", now, now),
                new Batch("batch-3", "Batch C", "Kubernetes in Production", "Cloud Engineering", "Cloud & DevOps cohort", "2026-01-01", "2026-12-31", "u-admin", now, now),
                new Batch("batch-4", "Batch D", "Agile & Delivery Excellence", "Project Management", "Delivery leadership cohort", "2026-01-01", "2026-12-31", "u-admin", now, now)
        );
        batchRepository.saveAll(batches);
    }

    private void seedClasses() {
        if (classInfoRepository.count() > 0) return;
        classInfoRepository.saveAll(Arrays.asList(
                new ClassInfo("c-1", "Next.js Production Architecture", "Batch A", "Frontend Architecture", "09:30 AM - 11:00 AM", "Xebia Instructor", "Virtual Hub A"),
                new ClassInfo("c-2", "Spring Boot Enterprise Systems", "Batch B", "Backend & Systems", "11:00 AM - 12:30 PM", "Xebia Instructor", "Virtual Hub B"),
                new ClassInfo("c-3", "Kubernetes in Production", "Batch C", "Cloud Engineering", "02:00 PM - 03:30 PM", "Xebia Instructor", "Room 101"),
                new ClassInfo("c-4", "Agile & Architecture Review", "Batch D", "Project Management", "04:00 PM - 05:30 PM", "Xebia Instructor", "Room 204")
        ));
    }

    private void seedAssessments() {
        if (assessmentRepository.count() > 0) return;
        Instant now = Instant.now();

        Assessment a1 = new Assessment();
        a1.setId("a-1");
        a1.setTitle("Next.js App Router & Architecture Quiz");
        a1.setSubject("Frontend Architecture");
        a1.setBatch("Batch A");
        a1.setBatches(Arrays.asList("Batch A"));
        a1.setAssignedTo(Arrays.asList("learner@xebia.com"));
        a1.setCourseId("course-nextjs");
        a1.setCreatedBy("u-teacher");
        a1.setDurationMinutes(30);
        a1.setPassingScore(70);
        a1.setInstructions("Answer all questions carefully. MCQ questions are auto-graded upon submission.");
        a1.setQuestionType("mcq");
        a1.setTotalMarks(30);
        a1.setDeadline(now.plus(7, ChronoUnit.DAYS).toString().substring(0, 16));
        a1.setStatus("published");
        a1.setCreatedAt(now.minus(2, ChronoUnit.DAYS).toString());

        Question q1 = new Question("q-1-1", "Which directive marks a component as a Client Component in Next.js App Router?", "mcq",
                Arrays.asList("\"use client\"", "\"use server\"", "\"use browser\"", "\"client only\""), "\"use client\"", 10, "Easy", "Client hooks require 'use client'.", a1);
        Question q2 = new Question("q-1-2", "Which file defines a shared UI layout across child routes?", "mcq",
                Arrays.asList("page.js", "layout.js", "route.js", "middleware.js"), "layout.js", 10, "Easy", "layout.js wraps nested segments.", a1);
        Question q3 = new Question("q-1-3", "Which hook reads dynamic URL parameters inside a Client Component?", "mcq",
                Arrays.asList("useParams", "useState", "useEffect", "useMemo"), "useParams", 10, "Medium", "useParams returns route params.", a1);
        a1.setQuestions(Arrays.asList(q1, q2, q3));

        Assessment a2 = new Assessment();
        a2.setId("a-2");
        a2.setTitle("Spring Boot Security & JPA Written Review");
        a2.setSubject("Backend & Systems");
        a2.setBatch("Batch A");
        a2.setBatches(Arrays.asList("Batch A", "Batch B"));
        a2.setAssignedTo(Arrays.asList("learner@xebia.com"));
        a2.setCourseId("course-springboot");
        a2.setCreatedBy("u-teacher");
        a2.setDurationMinutes(45);
        a2.setPassingScore(70);
        a2.setInstructions("Provide concise architectural answers. Graded by your instructor.");
        a2.setQuestionType("written");
        a2.setTotalMarks(20);
        a2.setDeadline(now.plus(10, ChronoUnit.DAYS).toString().substring(0, 16));
        a2.setStatus("published");
        a2.setCreatedAt(now.minus(1, ChronoUnit.DAYS).toString());

        Question q4 = new Question("q-2-1", "Explain how BCrypt password hashing protects user credentials.", "written",
                new ArrayList<>(), "", 10, "Medium", "", a2);
        Question q5 = new Question("q-2-2", "Describe the role of Spring Data JPA repositories in persistence.", "written",
                new ArrayList<>(), "", 10, "Medium", "", a2);
        a2.setQuestions(Arrays.asList(q4, q5));

        assessmentRepository.saveAll(Arrays.asList(a1, a2));
    }

    private void seedMaterials() {
        if (materialRepository.count() > 0) return;
        Instant now = Instant.now();
        materialRepository.saveAll(Arrays.asList(
                new Material("m-1", "Next.js 16 App Router Architecture Guide", "Frontend Architecture", "Batch A", "nextjs16_architecture_guide.pdf", "1.4 MB", "/api/files/preview/nextjs16_architecture_guide.pdf", "Xebia Instructor", now.minus(3, ChronoUnit.DAYS).toString()),
                new Material("m-2", "Spring Boot Security & JPA Cheatsheet", "Backend & Systems", "Batch A", "spring_boot_jpa_cheatsheet.pdf", "980 KB", "/api/files/preview/spring_boot_jpa_cheatsheet.pdf", "Xebia Instructor", now.minus(1, ChronoUnit.DAYS).toString())
        ));
    }

    private void seedEvents() {
        if (eventRepository.count() > 0) return;
        Instant now = Instant.now();
        String iso = now.toString();

        Event e1 = new Event();
        e1.setId("evt-1");
        e1.setTitle("Enterprise GenAI Architecture Summit");
        e1.setDescription("Hands-on architecture workshop covering RAG pipelines, LLM evaluation, and enterprise guardrails.");
        e1.setBannerImage("https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=400&fit=crop");
        e1.setCategory("Workshop");
        e1.setDepartment("Data & AI");
        e1.setOrganizer("Xebia AI Practice");
        e1.setVenue("Xebia Gurugram Hub / Teams");
        e1.setLocation("Gurugram");
        e1.setStartDate(now.plus(7, ChronoUnit.DAYS).toString().substring(0, 16));
        e1.setEndDate(now.plus(7, ChronoUnit.DAYS).plus(4, ChronoUnit.HOURS).toString().substring(0, 16));
        e1.setRegistrationDeadline(now.plus(5, ChronoUnit.DAYS).toString().substring(0, 16));
        e1.setMaximumCapacity(80);
        e1.setCurrentRegistrations(0);
        e1.setEligibility("All Consultants");
        e1.setMode("HYBRID");
        e1.setMeetingLink("https://teams.microsoft.com/l/meetup-join/xebia-genai-summit");
        e1.setStatus("PUBLISHED");
        e1.setCreatedBy("u-admin");
        e1.setCreatedAt(iso);
        e1.setUpdatedAt(iso);

        Event e2 = new Event();
        e2.setId("evt-2");
        e2.setTitle("Cloud Native Kubernetes Bootcamp");
        e2.setDescription("Deep dive into production Kubernetes deployments, Helm charts, and observability.");
        e2.setBannerImage("https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&h=400&fit=crop");
        e2.setCategory("Bootcamp");
        e2.setDepartment("Cloud Engineering");
        e2.setOrganizer("Cloud Practice Team");
        e2.setVenue("Virtual Hub A");
        e2.setLocation("Bengaluru");
        e2.setStartDate(now.plus(14, ChronoUnit.DAYS).toString().substring(0, 16));
        e2.setEndDate(now.plus(14, ChronoUnit.DAYS).plus(6, ChronoUnit.HOURS).toString().substring(0, 16));
        e2.setRegistrationDeadline(now.plus(11, ChronoUnit.DAYS).toString().substring(0, 16));
        e2.setMaximumCapacity(50);
        e2.setCurrentRegistrations(0);
        e2.setEligibility("Batch A & Batch B");
        e2.setBatchRestrictions(Arrays.asList("Batch A", "Batch B"));
        e2.setMode("ONLINE");
        e2.setMeetingLink("https://teams.microsoft.com/l/meetup-join/xebia-k8s-bootcamp");
        e2.setStatus("PUBLISHED");
        e2.setCreatedBy("u-admin");
        e2.setCreatedAt(iso);
        e2.setUpdatedAt(iso);

        eventRepository.saveAll(Arrays.asList(e1, e2));
    }

    private void seedNotifications() {
        if (notificationRepository.count() > 0) return;
        notificationRepository.save(Notification.builder()
                .id("notif-welcome-1")
                .recipientId("ALL")
                .recipientRole("ALL")
                .title("Welcome to Xebia Enterprise LMS")
                .message("New courses, assessments, and upcoming live workshops are available in your portal.")
                .type("announcement")
                .link("/dashboard")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());
    }
}
