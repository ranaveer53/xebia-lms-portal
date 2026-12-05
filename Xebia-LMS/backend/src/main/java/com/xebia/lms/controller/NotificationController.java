package com.xebia.lms.controller;

import com.xebia.lms.model.Notification;
import com.xebia.lms.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    @GetMapping
    public List<Notification> getNotifications(
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String role) {
        List<Notification> all = notificationRepository.findAllByOrderByCreatedAtDesc();
        return all.stream().filter(n -> {
            if ("ALL".equalsIgnoreCase(n.getRecipientId()) || "ALL".equalsIgnoreCase(n.getRecipientRole())) {
                return true;
            }
            if (userId != null && !userId.isEmpty() && userId.equals(n.getRecipientId())) {
                return true;
            }
            if (role != null && !role.isEmpty() && (n.getRecipientId() == null || n.getRecipientId().isEmpty())
                    && role.equalsIgnoreCase(n.getRecipientRole())) {
                return true;
            }
            return false;
        }).collect(Collectors.toList());
    }

    @PostMapping
    public ResponseEntity<Notification> createNotification(@RequestBody Notification notification) {
        if (notification.getId() == null || notification.getId().isEmpty()) {
            notification.setId("notif-" + System.currentTimeMillis());
        }
        if (notification.getCreatedAt() == null || notification.getCreatedAt().isEmpty()) {
            notification.setCreatedAt(Instant.now().toString());
        }
        if (notification.getIsRead() == null) {
            notification.setIsRead(false);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationRepository.save(notification));
    }

    @RequestMapping(value = "/{id}/read", method = {RequestMethod.PATCH, RequestMethod.PUT})
    public ResponseEntity<?> markRead(@PathVariable String id) {
        return notificationRepository.findById(id).map(n -> {
            n.setIsRead(true);
            return ResponseEntity.ok(notificationRepository.save(n));
        }).orElse(ResponseEntity.notFound().build());
    }

    @RequestMapping(value = "/read-all", method = {RequestMethod.PATCH, RequestMethod.PUT})
    public ResponseEntity<?> markAllRead(
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String role,
            @RequestBody(required = false) Map<String, String> body,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestHeader(value = "X-User-Role", required = false) String headerRole) {
        String effectiveUserId = (userId != null && !userId.isEmpty()) ? userId
                : (body != null && body.get("userId") != null ? body.get("userId") : headerUserId);
        String effectiveRole = (role != null && !role.isEmpty()) ? role
                : (body != null && body.get("role") != null ? body.get("role") : headerRole);
        List<Notification> relevant = getNotifications(effectiveUserId, effectiveRole);
        for (Notification n : relevant) {
            n.setIsRead(true);
        }
        notificationRepository.saveAll(relevant);
        return ResponseEntity.ok(Map.of("updated", relevant.size()));
    }
}
