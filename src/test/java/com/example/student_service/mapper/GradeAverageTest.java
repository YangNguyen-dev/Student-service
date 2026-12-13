package com.example.student_service.mapper;

import com.example.student_service.entities.Grade;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.mock;

/** Kiểm tra công thức ĐTB = 0.1×Miệng + 0.1×15p + 0.3×Giữa kỳ + 0.5×Cuối kỳ. */
class GradeAverageTest {

    private final UserMapper mapper = mock(UserMapper.class, CALLS_REAL_METHODS);

    private static Grade grade(Double oral, Double q15, Double mid, Double fin) {
        return Grade.builder().oralScore(oral).quiz15Score(q15).midtermScore(mid).finalScore(fin).build();
    }

    @Test
    void averageUsesWeightedFormula() {
        // 0.1*8 + 0.1*7 + 0.3*6 + 0.5*9 = 0.8 + 0.7 + 1.8 + 4.5 = 7.8
        assertEquals(7.8, mapper.calcAverage(grade(8.0, 7.0, 6.0, 9.0)));
    }

    @Test
    void averageIsRoundedToTwoDecimals() {
        // 0.1*7.3 + 0.1*8.1 + 0.3*6.7 + 0.5*5.9 = 6.5 (floating point noise removed)
        assertEquals(6.5, mapper.calcAverage(grade(7.3, 8.1, 6.7, 5.9)));
        // 0.1*9.9 + 0.1*9.9 + 0.3*9.9 + 0.5*9.7 = 9.8
        assertEquals(9.8, mapper.calcAverage(grade(9.9, 9.9, 9.9, 9.7)));
    }

    @Test
    void perfectAndZeroScoresGiveBoundaryAverages() {
        assertEquals(10.0, mapper.calcAverage(grade(10.0, 10.0, 10.0, 10.0)));
        assertEquals(0.0, mapper.calcAverage(grade(0.0, 0.0, 0.0, 0.0)));
    }

    @Test
    void averageIsNullWhenAnyScoreIsMissing() {
        assertNull(mapper.calcAverage(grade(8.0, 7.0, 6.0, null)));
        assertNull(mapper.calcAverage(grade(null, 7.0, 6.0, 9.0)));
    }
}
