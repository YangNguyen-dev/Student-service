package com.example.student_service.repositories;

import com.example.student_service.entities.Room;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByNameIgnoreCase(String name);

    List<Room> findAllByOrderByNameAsc();

    List<Room> findByStatusOrderByNameAsc(Room.Status status);

    /**
     * Khóa dòng phòng (SELECT ... FOR UPDATE) trong transaction duyệt/xếp phòng,
     * để hai yêu cầu cùng phòng không được duyệt đồng thời.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Room r WHERE r.roomId = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);
}
