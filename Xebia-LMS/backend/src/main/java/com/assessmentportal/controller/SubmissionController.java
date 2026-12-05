package com.assessmentportal.controller;

import com.assessmentportal.dto.GradeRequest;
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
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/submissions")
public class SubmissionController {

    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final com.xebia.lms.repository.UserRepository jpaUserRepository;
    private final AssessmentRepository assessmentRepository;
    private final CertificateService certificateService;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;

    public SubmissionController(
            SubmissionRepository submissionRepository,
            UserRepository userRepository,
            com.xebia.lms.repository.UserRepository jpaUserRepository,
            AssessmentRepository assessmentRepository,
            CertificateService certificateService,
            NotificationRepository notificationRepository,
            AuditLogRepository auditLogRepository) {
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.jpaUserRepository = jpaUserRepository;
        this.assessmentRepository = assessmentRepository;
        this.certificateService = certificateService;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping
    public List<Submission> getAll(
            @RequestParam(required = false) String assessmentId,
            @RequestParam(required = false) List<String> batches,
            @RequestParam(required = false) String learnerId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String timeFilter,
            @RequestParam(required = false) String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {

        List<com.xebia.lms.model.User> learners = jpaUserRepository.findAll();
        List<Assessment> assessments = assessmentRepository.findAll();
        List<Submission> dbSubmissions = submissionRepository.findAll();

        List<Submission> allSubmissions = new ArrayList<>();
        Map<String, Submission> subMap = new HashMap<>();

        for (Submission s : dbSubmissions) {
            subMap.put(s.getAssessmentId() + "-" + s.getLearnerId(), s);
            allSubmissions.add(s);
        }

        Instant now = Instant.now();

        for (Assessment a : assessments) {
            if (a.getStatus() == null || !a.getStatus().equalsIgnoreCase("published")) continue;
            List<String> aBatches = a.getBatches();
            for (com.xebia.lms.model.User u : learners) {
                if (u.getRole() == null || !u.getRole().equalsIgnoreCase("learner")) continue;
                String userBatch = u.getBatch() != null && !u.getBatch().isEmpty() ? u.getBatch() : "Batch A";
                boolean batchMatch = aBatches.stream().anyMatch(b -> b != null && b.equalsIgnoreCase(userBatch));
                boolean assignedMatch = a.getAssignedTo() != null && a.getAssignedTo().stream().anyMatch(e -> e.equalsIgnoreCase(u.getEmail()));
                if (batchMatch || assignedMatch) {
                    String key = a.getId() + "-" + u.getId();
                    if (!subMap.containsKey(key)) {
                        Submission vs = new Submission();
                        vs.setId("v-" + key);
                        vs.setAssessmentId(a.getId());
                        vs.setAssessmentTitle(a.getTitle());
                        vs.setSubject(a.getSubject());
                        vs.setBatch(userBatch);
                        vs.setLearnerId(u.getId());
                        vs.setLearnerName(u.getLearnerName());
                        vs.setLearnerEmail(u.getEmail());
                        vs.setRollNumber(u.getRollNumber());
                        vs.setDeadline(a.getDeadline());
                        vs.setAnswers(new HashMap<>());
                        vs.setTotalMarks(a.getTotalMarks());
                        vs.setStatus("pending");
                        try {
                            if (a.getDeadline() != null && !a.getDeadline().isEmpty()) {
                                String dl = a.getDeadline().contains("T")
                                        ? (a.getDeadline().length() == 16 ? a.getDeadline() + ":00Z" : a.getDeadline())
                                        : a.getDeadline() + "T23:59:59Z";
                                if (now.isAfter(Instant.parse(dl))) vs.setStatus("missing");
                            }
                        } catch (Exception ignored) {}
                        allSubmissions.add(vs);
                    }
                }
            }
        }

        List<Submission> filtered = new ArrayList<>();
        for (Submission s : allSubmissions) {
            if (assessmentId != null && !assessmentId.isEmpty() && !assessmentId.equals(s.getAssessmentId())) continue;
            if (batches != null && !batches.isEmpty() && s.getBatch() != null &&
                    batches.stream().noneMatch(b -> b.equalsIgnoreCase(s.getBatch()))) continue;
            if (learnerId != null && !learnerId.isEmpty() && !learnerId.equals(s.getLearnerId())) continue;
            if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("All")) {
                String sStatus = s.getStatus() != null ? s.getStatus() : "";
                if (status.equalsIgnoreCase("Pending Submission") && !sStatus.equalsIgnoreCase("pending")) continue;
                else if (status.equalsIgnoreCase("Submitted") && !sStatus.equalsIgnoreCase("submitted")) continue;
                else if ((status.equalsIgnoreCase("Reviewed") || status.equalsIgnoreCase("Graded")) && !sStatus.equalsIgnoreCase("marked")) continue;
                else if (status.equalsIgnoreCase("Late Submission") && !sStatus.equalsIgnoreCase("late")) continue;
                else if (status.equalsIgnoreCase("Missing Submission") && !sStatus.equalsIgnoreCase("missing")) continue;
                else if (!status.equalsIgnoreCase("Pending Submission") && !status.equalsIgnoreCase("Submitted") &&
                         !status.equalsIgnoreCase("Reviewed") && !status.equalsIgnoreCase("Graded") &&
                         !status.equalsIgnoreCase("Late Submission") && !status.equalsIgnoreCase("Missing Submission") &&
                         !sStatus.equalsIgnoreCase(status)) continue;
            }
            if (search != null && !search.isEmpty()) {
                String sc = search.toLowerCase();
                boolean matches = (s.getLearnerName() != null && s.getLearnerName().toLowerCase().contains(sc)) ||
                        (s.getRollNumber() != null && s.getRollNumber().toLowerCase().contains(sc)) ||
                        (s.getAssessmentTitle() != null && s.getAssessmentTitle().toLowerCase().contains(sc));
                if (!matches) continue;
            }
            if (timeFilter != null && !timeFilter.isEmpty() && !timeFilter.equalsIgnoreCase("All")) {
                String refTime = s.getSubmittedAt() != null ? s.getSubmittedAt() : s.getDeadline();
                if (refTime != null) {
                    try {
                        Instant refInstant = Instant.parse(refTime.contains("T") ? (refTime.length() == 16 ? refTime + ":00Z" : refTime) : refTime + "T00:00:00Z");
                        Instant start = null;
                        if (timeFilter.equalsIgnoreCase("Today")) start = now.truncatedTo(ChronoUnit.DAYS);
                        else if (timeFilter.equalsIgnoreCase("This Week")) start = now.minus(7, ChronoUnit.DAYS);
                        else if (timeFilter.equalsIgnoreCase("This Month")) start = now.minus(30, ChronoUnit.DAYS);
                        if (start != null && refInstant.isBefore(start)) continue;
                    } catch (Exception ignored) {}
                }
            }
            filtered.add(s);
        }

        filtered.sort((a, b) -> {
            if ("Oldest First".equalsIgnoreCase(sortBy)) {
                return (a.getSubmittedAt() != null ? a.getSubmittedAt() : "").compareTo(b.getSubmittedAt() != null ? b.getSubmittedAt() : "");
            } else if ("Highest Marks".equalsIgnoreCase(sortBy)) {
                return Integer.compare(b.getMarksObtained() != null ? b.getMarksObtained() : -1, a.getMarksObtained() != null ? a.getMarksObtained() : -1);
            } else if ("Lowest Marks".equalsIgnoreCase(sortBy)) {
                return Integer.compare(a.getMarksObtained() != null ? a.getMarksObtained() : Integer.MAX_VALUE, b.getMarksObtained() != null ? b.getMarksObtained() : Integer.MAX_VALUE);
            } else if ("Alphabetical".equalsIgnoreCase(sortBy)) {
                return (a.getLearnerName() != null ? a.getLearnerName() : "").compareToIgnoreCase(b.getLearnerName() != null ? b.getLearnerName() : "");
            }
            return (b.getSubmittedAt() != null ? b.getSubmittedAt() : "").compareTo(a.getSubmittedAt() != null ? a.getSubmittedAt() : "");
        });

        int startIdx = page * size;
        if (startIdx >= filtered.size()) return new ArrayList<>();
        return filtered.subList(startIdx, Math.min(startIdx + size, filtered.size()));
    }

    @PostMapping
    public ResponseEntity<?> submit(@RequestBody Submission submission) {
        if (submission.getAssessmentId() == null || submission.getLearnerId() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "assessmentId and learnerId are required"));
        }

        Optional<Assessment> optAssessment = assessmentRepository.findById(submission.getAssessmentId());
        if (optAssessment.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Assessment not found"));
        }
        Assessment assessment = optAssessment.get();
        if (!"published".equalsIgnoreCase(assessment.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Cannot submit to unpublished assessment"));
        }

        if (submissionRepository.findByAssessmentIdAndLearnerId(submission.getAssessmentId(), submission.getLearnerId()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Duplicate submission is not allowed"));
        }

        if (submission.getId() == null || submission.getId().trim().isEmpty()) {
            submission.setId("sub-" + System.currentTimeMillis());
        }
        if (submission.getSubmittedAt() == null || submission.getSubmittedAt().trim().isEmpty()) {
            submission.setSubmittedAt(Instant.now().toString());
        }
        submission.setAssessmentTitle(assessment.getTitle());
        submission.setSubject(assessment.getSubject());
        int totalMarks = assessment.getTotalMarks() > 0 ? assessment.getTotalMarks() : Math.max(10, submission.getTotalMarks());
        submission.setTotalMarks(totalMarks);

        jpaUserRepository.findById(submission.getLearnerId()).ifPresent(u -> {
            if (submission.getLearnerName() == null || submission.getLearnerName().isEmpty()) submission.setLearnerName(u.getLearnerName());
            if (submission.getLearnerEmail() == null || submission.getLearnerEmail().isEmpty()) submission.setLearnerEmail(u.getEmail());
            if (submission.getBatch() == null || submission.getBatch().isEmpty()) submission.setBatch(u.getBatch() != null && !u.getBatch().isEmpty() ? u.getBatch() : "Batch A");
            if (submission.getRollNumber() == null || submission.getRollNumber().isEmpty()) submission.setRollNumber(u.getRollNumber());
        });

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
                    String studentAns = submission.getAnswers() != null ? submission.getAnswers().get(q.getId()) : null;
                    if (studentAns != null && q.getCorrectAnswer() != null &&
                            studentAns.trim().equalsIgnoreCase(q.getCorrectAnswer().trim())) {
                        mcqMarksObtained += (q.getMarks() > 0 ? q.getMarks() : 10);
                    }
                }
            }

            if (totalMcqQuestions > 0) {
                submission.setMarksObtained(mcqMarksObtained);
                submission.setPercentage(((double) mcqMarksObtained / totalMarks) * 100.0);
                submission.setStatus(hasWritten ? "submitted" : "Auto Graded");
            } else {
                submission.setStatus("submitted");
                submission.setPercentage(0.0);
            }
        } else {
            submission.setStatus("submitted");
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
                .title("New Learner Submission")
                .message(saved.getLearnerName() + " submitted '" + saved.getAssessmentTitle() + "'.")
                .type("submission")
                .relatedId(saved.getId())
                .link("/submissions")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("SUBMIT_ASSESSMENT")
                .details(saved.getLearnerName() + " submitted '" + saved.getAssessmentTitle() + "'.")
                .actorEmail(saved.getLearnerEmail() != null ? saved.getLearnerEmail() : "learner@xebia.com")
                .actorRole("learner")
                .createdAt(Instant.now().toString())
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Submission> getById(@PathVariable String id) {
        Submission submission = resolveSubmission(id);
        if (submission == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(submission);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSubmission(@PathVariable String id) {
        if (!submissionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        submissionRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("success", true));
    }

    private Submission resolveSubmission(String id) {
        if (id != null && id.startsWith("v-")) {
            String remaining = id.substring(2);
            List<com.xebia.lms.model.User> learners = jpaUserRepository.findAll();
            com.xebia.lms.model.User matchedUser = null;
            String assessmentId = null;
            for (com.xebia.lms.model.User u : learners) {
                if (remaining.endsWith("-" + u.getId())) {
                    matchedUser = u;
                    assessmentId = remaining.substring(0, remaining.length() - u.getId().length() - 1);
                    break;
                }
            }
            if (matchedUser == null || assessmentId == null) return null;
            Optional<Assessment> aOpt = assessmentRepository.findById(assessmentId);
            if (aOpt.isEmpty()) return null;
            Assessment a = aOpt.get();
            Submission vs = new Submission();
            vs.setId("sub-" + System.currentTimeMillis());
            vs.setAssessmentId(a.getId());
            vs.setAssessmentTitle(a.getTitle());
            vs.setSubject(a.getSubject());
            vs.setBatch(matchedUser.getBatch() != null && !matchedUser.getBatch().isEmpty() ? matchedUser.getBatch() : "Batch A");
            vs.setLearnerId(matchedUser.getId());
            vs.setLearnerName(matchedUser.getLearnerName());
            vs.setLearnerEmail(matchedUser.getEmail());
            vs.setRollNumber(matchedUser.getRollNumber());
            vs.setDeadline(a.getDeadline());
            vs.setAnswers(new HashMap<>());
            vs.setTotalMarks(a.getTotalMarks());
            vs.setSubmittedAt(Instant.now().toString());
            return vs;
        }
        return submissionRepository.findById(id).orElse(null);
    }

    @PatchMapping("/{id}/grade")
    public ResponseEntity<?> grade(@PathVariable String id, @RequestBody GradeRequest request) {
        Submission submission = resolveSubmission(id);
        if (submission == null) return ResponseEntity.notFound().build();

        if (request.getMarks() < 0 || (submission.getTotalMarks() > 0 && request.getMarks() > submission.getTotalMarks())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Marks must be between 0 and " + submission.getTotalMarks()));
        }

        submission.setMarksObtained(request.getMarks());
        submission.setFeedback(request.getFeedback());
        submission.setStatus("marked");
        double pct = submission.getTotalMarks() > 0 ? ((double) request.getMarks() / submission.getTotalMarks()) * 100.0 : 0.0;
        submission.setPercentage(pct);

        Submission saved = submissionRepository.save(submission);
        certificateService.checkAndGenerate(saved.getLearnerId(), saved.getAssessmentId());

        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId(saved.getLearnerId())
                .recipientRole("learner")
                .title("Assessment Marks Released")
                .message("Your submission for '" + saved.getAssessmentTitle() + "' was graded: " + saved.getMarksObtained() + "/" + saved.getTotalMarks() + ".")
                .type("grade")
                .relatedId(saved.getId())
                .link("/marks")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("GRADE_SUBMISSION")
                .details("Graded " + saved.getLearnerName() + " (" + saved.getMarksObtained() + "/" + saved.getTotalMarks() + ") on '" + saved.getAssessmentTitle() + "'.")
                .actorEmail("teacher@xebia.com")
                .actorRole("teacher")
                .createdAt(Instant.now().toString())
                .build());

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/bulk-grade")
    public ResponseEntity<?> bulkGrade(@RequestBody List<BulkGradeItem> items) {
        List<Submission> updated = new ArrayList<>();
        for (BulkGradeItem item : items) {
            Submission s = resolveSubmission(item.getId());
            if (s != null) {
                s.setMarksObtained(item.getMarks());
                s.setFeedback(item.getFeedback());
                s.setStatus("marked");
                s.setPercentage(s.getTotalMarks() > 0 ? ((double) item.getMarks() / s.getTotalMarks()) * 100.0 : 0.0);
                Submission saved = submissionRepository.save(s);
                certificateService.checkAndGenerate(saved.getLearnerId(), saved.getAssessmentId());
                updated.add(saved);
            }
        }
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/bulk-reviewed")
    public ResponseEntity<?> bulkReviewed(@RequestBody List<String> ids) {
        List<Submission> updated = new ArrayList<>();
        for (String id : ids) {
            Submission s = resolveSubmission(id);
            if (s != null) {
                s.setStatus("marked");
                if (s.getMarksObtained() == null) s.setMarksObtained(s.getTotalMarks());
                s.setPercentage(s.getTotalMarks() > 0 ? ((double) s.getMarksObtained() / s.getTotalMarks()) * 100.0 : 0.0);
                Submission saved = submissionRepository.save(s);
                certificateService.checkAndGenerate(saved.getLearnerId(), saved.getAssessmentId());
                updated.add(saved);
            }
        }
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{id}/scorecard")
    public ResponseEntity<?> getScorecard(@PathVariable String id) {
        Optional<Submission> optSubmission = submissionRepository.findById(id);
        if (optSubmission.isEmpty()) return ResponseEntity.status(404).body("Submission not found");
        Submission submission = optSubmission.get();
        Optional<Assessment> optAssessment = assessmentRepository.findById(submission.getAssessmentId());
        if (optAssessment.isEmpty()) return ResponseEntity.status(404).body("Assessment not found");
        Assessment assessment = optAssessment.get();

        ScorecardResponse response = new ScorecardResponse();
        response.setSubmissionId(submission.getId());
        response.setAssessmentId(submission.getAssessmentId());
        response.setAssessmentTitle(submission.getAssessmentTitle());
        response.setSubject(submission.getSubject());
        response.setMarksObtained(submission.getMarksObtained());
        response.setTotalMarks(submission.getTotalMarks());
        double pct = submission.getPercentage() != null ? submission.getPercentage() : 0.0;
        response.setPercentage(pct);
        response.setFeedback(submission.getFeedback());
        response.setSubmittedAt(submission.getSubmittedAt());
        response.setSubmittedFileName(submission.getSubmittedFileName());
        response.setSubmittedFileUrl(submission.getSubmittedFileUrl());
        response.setDetailedReviewAvailable(true);
        response.setStatus(pct >= 70.0 ? "PASSED" : "FAILED");

        List<Question> questions = assessment.getQuestions();
        if (questions != null && !questions.isEmpty()) {
            int totalQuestions = 0, correctCount = 0, wrongCount = 0, unansweredCount = 0;
            for (Question q : questions) {
                totalQuestions++;
                ScorecardAnswer ans = new ScorecardAnswer();
                ans.setQuestionId(q.getId());
                ans.setQuestionText(q.getText());
                ans.setOptions(q.getOptions());
                ans.setCorrectAnswer(q.getCorrectAnswer());
                ans.setQuestionMarks(q.getMarks());
                ans.setExplanation(q.getExplanation());

                String studentAns = submission.getAnswers() != null ? submission.getAnswers().get(q.getId()) : null;
                ans.setStudentAnswer(studentAns);

                if (studentAns == null || studentAns.trim().isEmpty()) {
                    unansweredCount++;
                    ans.setCorrect(false);
                    ans.setMarksAwarded(0);
                } else if (q.getCorrectAnswer() != null && studentAns.trim().equalsIgnoreCase(q.getCorrectAnswer().trim())) {
                    correctCount++;
                    ans.setCorrect(true);
                    ans.setMarksAwarded(q.getMarks());
                } else {
                    wrongCount++;
                    ans.setCorrect(false);
                    ans.setMarksAwarded(0);
                }
                response.getAnswers().add(ans);
            }
            response.setTotalQuestions(totalQuestions);
            response.setCorrectCount(correctCount);
            response.setWrongCount(wrongCount);
            response.setUnansweredCount(unansweredCount);
        }
        return ResponseEntity.ok(response);
    }

    public static class BulkGradeItem {
        private String id;
        private int marks;
        private String feedback;
        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public int getMarks() { return marks; }
        public void setMarks(int marks) { this.marks = marks; }
        public String getFeedback() { return feedback; }
        public void setFeedback(String feedback) { this.feedback = feedback; }
    }

    public static class ScorecardResponse {
        private String submissionId;
        private String assessmentId;
        private String assessmentTitle;
        private String subject;
        private int totalQuestions;
        private int correctCount;
        private int wrongCount;
        private int unansweredCount;
        private Integer marksObtained;
        private int totalMarks;
        private double percentage;
        private String status;
        private String feedback;
        private String submittedAt;
        private String submittedFileName;
        private String submittedFileUrl;
        private boolean detailedReviewAvailable;
        private List<ScorecardAnswer> answers = new ArrayList<>();

        public String getSubmissionId() { return submissionId; }
        public void setSubmissionId(String submissionId) { this.submissionId = submissionId; }
        public String getAssessmentId() { return assessmentId; }
        public void setAssessmentId(String assessmentId) { this.assessmentId = assessmentId; }
        public String getAssessmentTitle() { return assessmentTitle; }
        public void setAssessmentTitle(String assessmentTitle) { this.assessmentTitle = assessmentTitle; }
        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }
        public int getTotalQuestions() { return totalQuestions; }
        public void setTotalQuestions(int totalQuestions) { this.totalQuestions = totalQuestions; }
        public int getCorrectCount() { return correctCount; }
        public void setCorrectCount(int correctCount) { this.correctCount = correctCount; }
        public int getWrongCount() { return wrongCount; }
        public void setWrongCount(int wrongCount) { this.wrongCount = wrongCount; }
        public int getUnansweredCount() { return unansweredCount; }
        public void setUnansweredCount(int unansweredCount) { this.unansweredCount = unansweredCount; }
        public Integer getMarksObtained() { return marksObtained; }
        public void setMarksObtained(Integer marksObtained) { this.marksObtained = marksObtained; }
        public int getTotalMarks() { return totalMarks; }
        public void setTotalMarks(int totalMarks) { this.totalMarks = totalMarks; }
        public double getPercentage() { return percentage; }
        public void setPercentage(double percentage) { this.percentage = percentage; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getFeedback() { return feedback; }
        public void setFeedback(String feedback) { this.feedback = feedback; }
        public String getSubmittedAt() { return submittedAt; }
        public void setSubmittedAt(String submittedAt) { this.submittedAt = submittedAt; }
        public String getSubmittedFileName() { return submittedFileName; }
        public void setSubmittedFileName(String submittedFileName) { this.submittedFileName = submittedFileName; }
        public String getSubmittedFileUrl() { return submittedFileUrl; }
        public void setSubmittedFileUrl(String submittedFileUrl) { this.submittedFileUrl = submittedFileUrl; }
        public boolean isDetailedReviewAvailable() { return detailedReviewAvailable; }
        public void setDetailedReviewAvailable(boolean detailedReviewAvailable) { this.detailedReviewAvailable = detailedReviewAvailable; }
        public List<ScorecardAnswer> getAnswers() { return answers; }
        public void setAnswers(List<ScorecardAnswer> answers) { this.answers = answers; }
    }

    public static class ScorecardAnswer {
        private String questionId;
        private String questionText;
        private List<String> options;
        private String studentAnswer;
        private String correctAnswer;
        private boolean isCorrect;
        private int marksAwarded;
        private int questionMarks;
        private String explanation;

        public String getQuestionId() { return questionId; }
        public void setQuestionId(String questionId) { this.questionId = questionId; }
        public String getQuestionText() { return questionText; }
        public void setQuestionText(String questionText) { this.questionText = questionText; }
        public List<String> getOptions() { return options; }
        public void setOptions(List<String> options) { this.options = options; }
        public String getStudentAnswer() { return studentAnswer; }
        public void setStudentAnswer(String studentAnswer) { this.studentAnswer = studentAnswer; }
        public String getCorrectAnswer() { return correctAnswer; }
        public void setCorrectAnswer(String correctAnswer) { this.correctAnswer = correctAnswer; }
        public boolean isCorrect() { return isCorrect; }
        public void setCorrect(boolean correct) { isCorrect = correct; }
        public int getMarksAwarded() { return marksAwarded; }
        public void setMarksAwarded(int marksAwarded) { this.marksAwarded = marksAwarded; }
        public int getQuestionMarks() { return questionMarks; }
        public void setQuestionMarks(int questionMarks) { this.questionMarks = questionMarks; }
        public String getExplanation() { return explanation; }
        public void setExplanation(String explanation) { this.explanation = explanation; }
    }
}
