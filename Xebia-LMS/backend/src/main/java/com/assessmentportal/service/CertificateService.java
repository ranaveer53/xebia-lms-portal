package com.assessmentportal.service;

import com.assessmentportal.model.Certificate;
import com.assessmentportal.model.Submission;
import com.assessmentportal.model.User;
import com.assessmentportal.repository.CertificateRepository;
import com.assessmentportal.repository.SubmissionRepository;
import com.assessmentportal.repository.UserRepository;
import com.xebia.lms.model.Notification;
import com.xebia.lms.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Optional;
import java.util.UUID;

@Service
public class CertificateService {

    private final CertificateRepository certificateRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final com.xebia.lms.repository.UserRepository jpaUserRepository;
    private final NotificationRepository notificationRepository;

    public CertificateService(CertificateRepository certificateRepository,
                              SubmissionRepository submissionRepository,
                              UserRepository userRepository,
                              com.xebia.lms.repository.UserRepository jpaUserRepository,
                              NotificationRepository notificationRepository) {
        this.certificateRepository = certificateRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.jpaUserRepository = jpaUserRepository;
        this.notificationRepository = notificationRepository;
    }

    public Optional<Certificate> checkAndGenerate(String studentId, String assessmentId) {
        Optional<Certificate> existing = certificateRepository.findByStudentIdAndAssessmentId(studentId, assessmentId);
        if (existing.isPresent()) {
            return existing;
        }

        Optional<Submission> optSubmission = submissionRepository.findByAssessmentIdAndLearnerId(assessmentId, studentId);
        if (!optSubmission.isPresent()) {
            return Optional.empty();
        }

        Submission submission = optSubmission.get();
        double pct = 0;
        if (submission.getMarksObtained() != null && submission.getTotalMarks() > 0) {
            pct = ((double) submission.getMarksObtained() / submission.getTotalMarks()) * 100.0;
        }

        if (pct < 90.0) {
            return Optional.empty();
        }

        String studentName = jpaUserRepository.findById(studentId)
                .map(com.xebia.lms.model.User::getLearnerName)
                .orElseGet(() -> userRepository.findById(studentId)
                        .map(User::getName)
                        .orElse(submission.getLearnerName()));

        Certificate certificate = new Certificate();
        certificate.setId(UUID.randomUUID().toString());
        certificate.setStudentId(studentId);
        certificate.setStudentName(studentName);
        certificate.setAssessmentId(assessmentId);
        certificate.setAssessmentTitle(submission.getAssessmentTitle());
        certificate.setSubject(submission.getSubject());
        certificate.setPercentage(pct);
        certificate.setMarksObtained(submission.getMarksObtained() != null ? submission.getMarksObtained() : 0);
        certificate.setTotalMarks(submission.getTotalMarks());
        certificate.setIssueDate(LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd")));
        certificate.setDownloadCount(0);
        certificate.setCertificateUrl("/api/certificates/preview/" + certificate.getId());
        certificate.setStatus("Active");

        Certificate saved = certificateRepository.save(certificate);

        notificationRepository.save(Notification.builder()
                .id("notif-" + UUID.randomUUID().toString().substring(0, 8))
                .recipientId(studentId)
                .recipientRole("learner")
                .title("Certificate Earned")
                .message("Congratulations! You earned a certificate for " + submission.getAssessmentTitle() + ".")
                .type("grade")
                .relatedId(saved.getId())
                .link("/certificates")
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        return Optional.of(saved);
    }
}
