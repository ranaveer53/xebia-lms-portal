package com.assessmentportal.controller;

import com.assessmentportal.model.UploadedFile;
import com.assessmentportal.repository.UploadedFileRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("")
public class UploadController {

    private final Path uploadDir = Paths.get("./uploads");
    private final UploadedFileRepository uploadedFileRepository;

    public UploadController(UploadedFileRepository uploadedFileRepository) {
        this.uploadedFileRepository = uploadedFileRepository;
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException ignored) {
        }
    }

    @PostMapping("/uploads")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "File is empty");
            return ResponseEntity.badRequest().body(error);
        }

        try {
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null || originalFilename.trim().isEmpty()) {
                originalFilename = "file_" + UUID.randomUUID().toString();
            }

            String filename = System.currentTimeMillis() + "-" + originalFilename.replaceAll("\\s+", "_");
            byte[] bytes = file.getBytes();
            String mimeType = file.getContentType();
            if (mimeType == null) {
                mimeType = inferContentType(filename);
            }
            String now = Instant.now().toString();

            UploadedFile entity = new UploadedFile(
                    filename,
                    originalFilename,
                    mimeType,
                    (long) bytes.length,
                    now,
                    bytes
            );
            uploadedFileRepository.save(entity);

            try {
                Path targetPath = uploadDir.resolve(filename);
                Files.write(targetPath, bytes);
            } catch (IOException ignored) {
                // Database already holds the binary payload.
            }

            String fileUrl = "/api/files/preview/" + filename;

            Map<String, Object> response = new HashMap<>();
            response.put("originalName", originalFilename);
            response.put("filename", filename);
            response.put("fileUrl", fileUrl);
            response.put("mimeType", mimeType);
            response.put("size", bytes.length);
            response.put("uploadedAt", now);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Failed to store file: " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @GetMapping("/files/preview/{filename:.+}")
    public ResponseEntity<Resource> getFilePreview(@PathVariable String filename) {
        return serveFile(filename, true);
    }

    @GetMapping("/files/download/{filename:.+}")
    public ResponseEntity<Resource> getFileDownload(@PathVariable String filename) {
        return serveFile(filename, false);
    }

    private ResponseEntity<Resource> serveFile(String filename, boolean inline) {
        try {
            String originalName = extractOriginalName(filename);
            Optional<UploadedFile> dbFile = uploadedFileRepository.findById(filename);
            if (dbFile.isPresent() && dbFile.get().getContent() != null) {
                UploadedFile uf = dbFile.get();
                String contentType = uf.getMimeType() != null ? uf.getMimeType() : inferContentType(filename);
                ByteArrayResource resource = new ByteArrayResource(uf.getContent());
                String disposition = (inline ? "inline" : "attachment") + "; filename=\"" + originalName + "\"";
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, contentType)
                        .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(uf.getContent().length))
                        .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                        .body(resource);
            }

            Path path = uploadDir.resolve(filename).normalize();
            if (Files.exists(path) && Files.isReadable(path)) {
                byte[] bytes = Files.readAllBytes(path);
                String contentType = Files.probeContentType(path);
                if (contentType == null) contentType = inferContentType(filename);
                String disposition = (inline ? "inline" : "attachment") + "; filename=\"" + originalName + "\"";
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, contentType)
                        .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(bytes.length))
                        .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                        .body(new ByteArrayResource(bytes));
            }

            if (filename.toLowerCase().endsWith(".pdf")) {
                byte[] generated = generateFallbackPdf(originalName);
                String disposition = (inline ? "inline" : "attachment") + "; filename=\"" + originalName + "\"";
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, "application/pdf")
                        .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(generated.length))
                        .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                        .body(new ByteArrayResource(generated));
            }

            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    private String extractOriginalName(String filename) {
        int dashIndex = filename.indexOf('-');
        return dashIndex != -1 ? filename.substring(dashIndex + 1) : filename;
    }

    private String inferContentType(String filename) {
        String lower = filename.toLowerCase();
        if (lower.endsWith(".docx")) {
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        } else if (lower.endsWith(".xlsx")) {
            return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        } else if (lower.endsWith(".pdf")) {
            return "application/pdf";
        } else if (lower.endsWith(".png")) {
            return "image/png";
        } else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        return "application/octet-stream";
    }

    private byte[] generateFallbackPdf(String title) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document document = new Document();
        try {
            PdfWriter.getInstance(document, baos);
            document.open();
            document.add(new Paragraph("Xebia Enterprise LMS - Reference Document"));
            document.add(new Paragraph("Document: " + title));
            document.add(new Paragraph("Generated dynamically from the LMS Portal repository."));
        } catch (Exception ignored) {
        } finally {
            document.close();
        }
        return baos.toByteArray();
    }
}
