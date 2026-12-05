package com.assessmentportal.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

import javax.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity(name = "ApQuestion")
@Table(name = "ap_questions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Question {

    @Id
    private String id;

    @Column(length = 4000)
    private String text;

    private String type;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ap_question_options", joinColumns = @JoinColumn(name = "question_id"))
    @Column(name = "option_value", length = 1000)
    @Fetch(FetchMode.SUBSELECT)
    private List<String> options = new ArrayList<>();

    @Column(length = 1000)
    private String correctAnswer;

    private int marks;

    private String difficulty;

    @Column(length = 2000)
    private String explanation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assessment_id")
    @JsonBackReference
    private Assessment assessment;

    public String getPrompt() {
        return text;
    }

    public void setPrompt(String prompt) {
        this.text = prompt;
    }

    public String getAnswer() {
        return correctAnswer;
    }

    public void setAnswer(String answer) {
        this.correctAnswer = answer;
    }
}
