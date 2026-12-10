package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

/**
 * Hạnh kiểm của học sinh trong một học kỳ.
 * Unique (student_id, semester_id).
 */
@Entity
@Table(name = "conducts", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"student_id", "semester_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Conduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "conduct_id")
    Long conductId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "semester_id", nullable = false)
    Semester semester;

    /** TOT (Tốt) / KHA (Khá) / TB (Trung bình) / YEU (Yếu) */
    @Column(name = "rating", length = 10, nullable = false)
    String rating;

    @Column(name = "note", length = 500)
    String note;
}
