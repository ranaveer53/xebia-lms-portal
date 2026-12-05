package com.assessmentportal.controller;

import com.assessmentportal.model.ClassInfo;
import com.assessmentportal.repository.ClassInfoRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/classes")
public class ClassController {

    private final ClassInfoRepository classInfoRepository;

    public ClassController(ClassInfoRepository classInfoRepository) {
        this.classInfoRepository = classInfoRepository;
    }

    @GetMapping
    public List<ClassInfo> getAll() {
        return classInfoRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<ClassInfo> create(@RequestBody ClassInfo classInfo) {
        if (classInfo.getId() == null || classInfo.getId().trim().isEmpty()) {
            classInfo.setId("cls-" + UUID.randomUUID().toString().substring(0, 8));
        }
        return ResponseEntity.ok(classInfoRepository.save(classInfo));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClassInfo> update(@PathVariable String id, @RequestBody ClassInfo updates) {
        Optional<ClassInfo> existingOpt = classInfoRepository.findById(id);
        if (!existingOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }
        ClassInfo existing = existingOpt.get();
        if (updates.getName() != null) existing.setName(updates.getName());
        if (updates.getBatch() != null) existing.setBatch(updates.getBatch());
        if (updates.getSubject() != null) existing.setSubject(updates.getSubject());
        if (updates.getTime() != null) existing.setTime(updates.getTime());
        if (updates.getTeacherName() != null) existing.setTeacherName(updates.getTeacherName());
        if (updates.getRoom() != null) existing.setRoom(updates.getRoom());
        return ResponseEntity.ok(classInfoRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!classInfoRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        classInfoRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
