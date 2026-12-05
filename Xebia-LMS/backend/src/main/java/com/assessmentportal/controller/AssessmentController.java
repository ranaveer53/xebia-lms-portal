package com.assessmentportal.controller;

import com.assessmentportal.model.Assessment;
import com.assessmentportal.model.Question;
import com.assessmentportal.model.Submission;
import com.assessmentportal.repository.AssessmentRepository;
import com.assessmentportal.repository.SubmissionRepository;
import com.assessmentportal.repository.UserRepository;
import com.assessmentportal.service.CertificateService;
import com.xebia.lms.model.AuditLog;
import com.xebia.lms.model.Notification;
import com.xebia.lms.repository.AuditLogRepository;
import com.xebia.lms.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/assessments")
public class AssessmentController {

    private final AssessmentRepository assessmentRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final com.xebia.lms.repository.UserRepository jpaUserRepository;
    private final CertificateService certificateService;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;

    public AssessmentController(AssessmentRepository assessmentRepository,
                                SubmissionRepository submissionRepository,
                                UserRepository userRepository,
                                com.xebia.lms.repository.UserRepository jpaUserRepository,
                                CertificateService certificateService,
                                NotificationRepository notificationRepository,
                                AuditLogRepository auditLogRepository) {
        this.assessmentRepository = assessmentRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.jpaUserRepository = jpaUserRepository;
        this.certificateService = certificateService;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
    }

    private void normalizeAssessment(Assessment a, String defaultStatus) {
        if (a.getId() == null || a.getId().trim().isEmpty()) {
            a.setId("a-" + System.currentTimeMillis());
        }
        if (a.getCreatedAt() == null || a.getCreatedAt().trim().isEmpty()) {
            a.setCreatedAt(Instant.now().toString());
        }
        if (a.getStatus() == null || a.getStatus().trim().isEmpty()) {
            a.setStatus(defaultStatus);
        }
        if ((a.getBatch() == null || a.getBatch().trim().isEmpty()) && a.getBatches() != null && !a.getBatches().isEmpty()) {
            a.setBatch(a.getBatches().get(0));
        }
        if (a.getTotalMarks() <= 0 && a.getQuestions() != null && !a.getQuestions().isEmpty()) {
            int sum = 0;
            for (Question q : a.getQuestions()) {
                sum += q.getMarks() > 0 ? q.getMarks() : 10;
            }
            a.setTotalMarks(sum);
        }
        a.syncQuestions();
    }

    private void notifyAssessmentPublished(Assessment saved) {
        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId("ALL")
                .recipientRole("learner")
                .title("New Assessment Published")
                .message("Assessment '" + saved.getTitle() + "' is now available.")
                .type("assessment")
                .relatedId(saved.getId())
                .link("/assessments")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());
        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("PUBLISH_ASSESSMENT")
                .details("Published assessment '" + saved.getTitle() + "'.")
                .actorEmail("teacher@xebia.com")
                .actorRole("teacher")
                .createdAt(Instant.now().toString())
                .build());
    }

    @GetMapping
    public List<Assessment> getAll(
            @RequestParam(required = false) String batch,
            @RequestParam(required = false) String timeFilter,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String createdBy) {

        List<Assessment> assessments;
        if (batch != null && !batch.isEmpty() && !batch.equals("All Batches")) {
            final String normalizedBatch = batch.trim().toLowerCase();
            assessments = assessmentRepository.findAll().stream().filter(a -> {
                boolean matchOld = a.getBatch() != null && a.getBatch().trim().toLowerCase().equals(normalizedBatch);
                boolean matchNew = a.getBatches() != null && a.getBatches().stream()
                        .anyMatch(bz -> bz != null && bz.trim().toLowerCase().equals(normalizedBatch));
                return matchOld || matchNew;
            }).collect(Collectors.toList());
        } else {
            assessments = assessmentRepository.findAll();
        }

        if ("learner".equalsIgnoreCase(role)) {
            assessments = assessments.stream()
                    .filter(a -> "published".equalsIgnoreCase(a.getStatus()))
                    .collect(Collectors.toList());
        } else if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("All")) {
            assessments = assessments.stream()
                    .filter(a -> status.equalsIgnoreCase(a.getStatus()))
                    .collect(Collectors.toList());
        }

        if (createdBy != null && !createdBy.trim().isEmpty()) {
            assessments = assessments.stream()
                    .filter(a -> createdBy.equals(a.getCreatedBy()))
                    .collect(Collectors.toList());
        }

        if (timeFilter != null && !timeFilter.equals("All")) {
            final LocalDate today = LocalDate.now();
            assessments = assessments.stream().filter(a -> {
                try {
                    LocalDate createdDate;
                    String createdAt = a.getCreatedAt();
                    if (createdAt.contains("T")) {
                        createdDate = OffsetDateTime.parse(createdAt).toLocalDate();
                    } else {
                        createdDate = LocalDate.parse(createdAt, DateTimeFormatter.ISO_LOCAL_DATE);
                    }
                    if ("Today".equals(timeFilter)) return createdDate.isEqual(today);
                    if ("This Week".equals(timeFilter)) return !createdDate.isBefore(today.minusDays(7));
                    if ("This Month".equals(timeFilter)) return !createdDate.isBefore(today.minusDays(30));
                    return true;
                } catch (Exception e) {
                    return true;
                }
            }).collect(Collectors.toList());
        }

        return assessments;
    }

    @GetMapping("/assigned")
    public List<Assessment> getAssigned(@RequestParam(required = false) String email) {
        return assessmentRepository.findAll().stream()
                .filter(a -> "published".equalsIgnoreCase(a.getStatus()))
                .filter(a -> {
                    if (email == null || email.trim().isEmpty()) return true;
                    boolean directlyAssigned = a.getAssignedTo() != null && a.getAssignedTo().stream()
                            .anyMatch(e -> e != null && e.equalsIgnoreCase(email.trim()));
                    if (directlyAssigned) return true;
                    // Also match by learner's batch if assignedTo is empty
                    if (a.getAssignedTo() == null || a.getAssignedTo().isEmpty()) {
                        Optional<com.xebia.lms.model.User> uOpt = jpaUserRepository.findByEmail(email.trim().toLowerCase());
                        if (uOpt.isPresent()) {
                            String userBatch = uOpt.get().getBatch();
                            if (userBatch != null && !userBatch.isEmpty()) {
                                return a.getBatches().stream().anyMatch(b -> b.equalsIgnoreCase(userBatch));
                            }
                        }
                    }
                    return false;
                })
                .collect(Collectors.toList());
    }

    @GetMapping("/results")
    public List<Submission> getResults(@RequestParam(required = false) String email) {
        List<Submission> all = submissionRepository.findAll();
        if (email == null || email.trim().isEmpty()) return all;
        String cleanEmail = email.trim().toLowerCase();
        Optional<com.xebia.lms.model.User> uOpt = jpaUserRepository.findByEmail(cleanEmail);
        String userId = uOpt.map(com.xebia.lms.model.User::getId).orElse("");
        return all.stream()
                .filter(s -> cleanEmail.equalsIgnoreCase(s.getLearnerEmail()) || (!userId.isEmpty() && userId.equals(s.getLearnerId())))
                .collect(Collectors.toList());
    }

    @GetMapping("/results/all")
    public List<Submission> getAllResults() {
        return submissionRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<?> save(@RequestBody Assessment assessment) {
        if (assessment.getTitle() == null || assessment.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        normalizeAssessment(assessment, "published");
        Assessment saved = assessmentRepository.save(assessment);
        if ("published".equalsIgnoreCase(saved.getStatus())) {
            notifyAssessmentPublished(saved);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/draft")
    public ResponseEntity<?> saveDraft(@RequestBody Assessment assessment) {
        if (assessment.getTitle() == null || assessment.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        assessment.setStatus("draft");
        normalizeAssessment(assessment, "draft");
        return ResponseEntity.status(HttpStatus.CREATED).body(assessmentRepository.save(assessment));
    }

    @PostMapping("/publish")
    public ResponseEntity<?> savePublish(@RequestBody Assessment assessment) {
        if (assessment.getTitle() == null || assessment.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        assessment.setStatus("published");
        normalizeAssessment(assessment, "published");
        Assessment saved = assessmentRepository.save(assessment);
        notifyAssessmentPublished(saved);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Assessment details) {
        return assessmentRepository.findById(id).map(existing -> {
            if (details.getTitle() != null) existing.setTitle(details.getTitle());
            if (details.getSubject() != null) existing.setSubject(details.getSubject());
            if (details.getBatch() != null) existing.setBatch(details.getBatch());
            if (details.getBatches() != null && !details.getBatches().isEmpty()) existing.setBatches(details.getBatches());
            if (details.getAssignedTo() != null) existing.setAssignedTo(details.getAssignedTo());
            if (details.getInstructions() != null) existing.setInstructions(details.getInstructions());
            if (details.getQuestionType() != null) existing.setQuestionType(details.getQuestionType());
            if (details.getDeadline() != null) existing.setDeadline(details.getDeadline());
            if (details.getStatus() != null) existing.setStatus(details.getStatus());
            if (details.getCourseId() != null) existing.setCourseId(details.getCourseId());
            if (details.getDurationMinutes() != null) existing.setDurationMinutes(details.getDurationMinutes());
            if (details.getPassingScore() != null) existing.setPassingScore(details.getPassingScore());
            if (details.getQuestions() != null) {
                existing.getQuestions().clear();
                for (int i = 0; i < details.getQuestions().size(); i++) {
                    Question q = details.getQuestions().get(i);
                    if (q.getId() == null || q.getId().trim().isEmpty()) {
                        q.setId("q-" + System.currentTimeMillis() + "-" + i);
                    }
                    q.setAssessment(existing);
                    existing.getQuestions().add(q);
                }
            }
            if (details.getTotalMarks() > 0) existing.setTotalMarks(details.getTotalMarks());
            return ResponseEntity.ok(assessmentRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/publish")
    public ResponseEntity<?> publishAssessment(@PathVariable String id) {
        return assessmentRepository.findById(id).map(a -> {
            a.setStatus("published");
            Assessment saved = assessmentRepository.save(a);
            notifyAssessmentPublished(saved);
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<?> assignToLearners(@PathVariable String id, @RequestBody Map<String, List<String>> body) {
        List<String> learnerEmails = body.getOrDefault("learnerEmails", Collections.emptyList());
        return assessmentRepository.findById(id).map(a -> {
            Set<String> merged = new LinkedHashSet<>(a.getAssignedTo() != null ? a.getAssignedTo() : Collections.emptyList());
            for (String email : learnerEmails) {
                if (email != null && !email.trim().isEmpty()) {
                    merged.add(email.trim().toLowerCase());
                }
            }
            a.setAssignedTo(new ArrayList<>(merged));
            Assessment saved = assessmentRepository.save(a);

            for (String email : learnerEmails) {
                jpaUserRepository.findByEmail(email.trim().toLowerCase()).ifPresent(u ->
                        notificationRepository.save(Notification.builder()
                                .id("notif-" + System.currentTimeMillis() + "-" + u.getId())
                                .recipientId(u.getId())
                                .recipientRole("learner")
                                .title("Assessment Assigned")
                                .message("You have been assigned '" + saved.getTitle() + "'.")
                                .type("assessment")
                                .relatedId(saved.getId())
                                .link("/assessments")
                                .isRead(false)
                                .createdAt(Instant.now().toString())
                                .build())
                );
            }
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/unassign")
    public ResponseEntity<?> unassignFromLearner(@PathVariable String id, @RequestBody Map<String, String> body) {
        String email = body.get("learnerEmail");
        return assessmentRepository.findById(id).map(a -> {
            if (a.getAssignedTo() != null && email != null) {
                a.setAssignedTo(a.getAssignedTo().stream()
                        .filter(e -> !e.equalsIgnoreCase(email.trim()))
                        .collect(Collectors.toList()));
            }
            return ResponseEntity.ok(assessmentRepository.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!assessmentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        assessmentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Assessment> getById(@PathVariable String id) {
        return assessmentRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<?> submitAssessment(
            @PathVariable String id,
            @RequestBody Map<String, Object> payload) {

        Optional<Assessment> optAssessment = assessmentRepository.findById(id);
        if (optAssessment.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Assessment not found"));
        }
        Assessment assessment = optAssessment.get();
        if (!"published".equalsIgnoreCase(assessment.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unpublished assessments cannot be attempted"));
        }

        String learnerId = payload.get("learnerId") != null ? String.valueOf(payload.get("learnerId")) : "";
        String learnerEmail = payload.get("learnerEmail") != null ? String.valueOf(payload.get("learnerEmail")).trim().toLowerCase() : "";
        if (learnerId.isEmpty() && !learnerEmail.isEmpty()) {
            learnerId = jpaUserRepository.findByEmail(learnerEmail).map(com.xebia.lms.model.User::getId).orElse("");
        }
        if (learnerId.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "learnerId is required"));
        }

        if (submissionRepository.findByAssessmentIdAndLearnerId(id, learnerId).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "You have already submitted this assessment"));
        }

        Submission submission = new Submission();
        submission.setId("sub-" + System.currentTimeMillis());
        submission.setAssessmentId(id);
        submission.setAssessmentTitle(assessment.getTitle());
        submission.setSubject(assessment.getSubject());
        submission.setLearnerId(learnerId);
        submission.setLearnerEmail(learnerEmail);
        submission.setDeadline(assessment.getDeadline());

        final String finalLearnerId = learnerId;
        jpaUserRepository.findById(finalLearnerId).ifPresentOrElse(u -> {
            submission.setLearnerName(u.getLearnerName());
            submission.setLearnerEmail(u.getEmail());
            submission.setRollNumber(u.getRollNumber());
            submission.setBatch(u.getBatch() != null && !u.getBatch().isEmpty() ? u.getBatch() : "Batch A");
        }, () -> userRepository.findById(finalLearnerId).ifPresent(u -> {
            submission.setLearnerName(u.getName());
            submission.setLearnerEmail(u.getEmail());
            submission.setRollNumber(u.getRollNumber());
            submission.setBatch(u.getBatch());
        }));

        submission.setSubmittedAt(Instant.now().toString());
        submission.setStatus("submitted");

        Map<String, String> answers = new HashMap<>();
        if (payload.get("answers") instanceof Map) {
            ((Map<?, ?>) payload.get("answers")).forEach((k, v) -> answers.put(String.valueOf(k), String.valueOf(v)));
        }
        submission.setAnswers(answers);
        int totalMarks = assessment.getTotalMarks() > 0 ? assessment.getTotalMarks() : 100;
        submission.setTotalMarks(totalMarks);

        List<Question> questions = assessment.getQuestions();
        if (questions != null && !questions.isEmpty()) {
            boolean hasWritten = false;
            int mcqMarksObtained = 0;
            int totalMcqQuestions = 0;

            for (Question q : questions) {
                if ("written".equalsIgnoreCase(q.getType())) {
                    hasWritten = true;
                } else if ("mcq".equalsIgnoreCase(q.getType())) {
                    totalMcqQuestions++;
                    String studentAns = answers.get(q.getId());
                    if (studentAns != null && q.getCorrectAnswer() != null &&
                            studentAns.trim().equalsIgnoreCase(q.getCorrectAnswer().trim())) {
                        mcqMarksObtained += (q.getMarks() > 0 ? q.getMarks() : 10);
                    }
                }
            }

            submission.setMarksObtained(mcqMarksObtained);
            double pct = ((double) mcqMarksObtained / totalMarks) * 100.0;
            submission.setPercentage(pct);

            if (totalMcqQuestions > 0 && !hasWritten) {
                submission.setStatus("Auto Graded");
            } else {
                submission.setStatus("submitted");
            }
        } else {
            submission.setPercentage(0.0);
        }

        Submission saved = submissionRepository.save(submission);
        if ("Auto Graded".equals(saved.getStatus())) {
            certificateService.checkAndGenerate(saved.getLearnerId(), saved.getAssessmentId());
        }

        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId("")
                .recipientRole("teacher")
                .title("New Assessment Submission")
                .message((saved.getLearnerName() != null ? saved.getLearnerName() : "A learner") + " submitted '" + assessment.getTitle() + "'.")
                .type("submission")
                .relatedId(saved.getId())
                .link("/submissions")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
