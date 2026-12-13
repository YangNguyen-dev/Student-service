package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

/** Cha / mẹ / người giám hộ của HS. Một người được đánh dấu là liên hệ chính. */
@Entity
@Table(name = "student_guardians", indexes = @Index(name = "idx_guardian_student", columnList = "student_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StudentGuardian {

    public enum Relationship { FATHER, MOTHER, GUARDIAN, OTHER }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "guardian_id")
    Long guardianId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    Student student;

    @Enumerated(EnumType.STRING)
    @Column(name = "relationship", nullable = false, length = 20)
    Relationship relationship;

    @Column(name = "full_name", nullable = false, length = 255) String fullName;
    @Column(name = "birth_year") Integer birthYear;
    @Column(name = "occupation", length = 255) String occupation;
    @Column(name = "workplace", length = 255) String workplace;
    @Column(name = "phone", length = 20) String phone;
    @Column(name = "email", length = 150) String email;
    @Column(name = "address", length = 500) String address;

    @Column(name = "is_primary_contact", nullable = false, columnDefinition = "boolean not null default false")
    @Builder.Default
    Boolean primaryContact = false;
}
