package id.go.sireva.dashboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

class DashboardRepositoryTest {
    @ParameterizedTest
    @MethodSource("unitHierarchy")
    void groupRootUsesEselonOneParentOnly(int unitLevel, int parentId, int parentLevel, long expected)
            throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        ResultSet row = mock(ResultSet.class);
        when(row.getInt("level")).thenReturn(unitLevel);
        when(row.getInt("parent_id")).thenReturn(parentId);
        when(row.getInt("parent_level")).thenReturn(parentLevel);
        when(row.wasNull()).thenReturn(false);
        when(jdbc.query(anyString(), any(RowMapper.class), eq(7L))).thenAnswer(invocation -> {
            RowMapper<?> mapper = invocation.getArgument(1);
            return List.of(mapper.mapRow(row, 0));
        });

        assertEquals(expected, new DashboardRepository(jdbc).resolveKelompokRootId(7L));
    }

    static Stream<Arguments> unitHierarchy() {
        return Stream.of(
                Arguments.of(2, 3, 1, 3L),
                Arguments.of(1, 1, 0, 7L),
                Arguments.of(2, 1, 0, 7L));
    }

    @ParameterizedTest
    @MethodSource("directUnitGroups")
    void directUnitsAreGroupedByTheirOfficialCode(String code, String prefix, String label, int count)
            throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        ResultSet assignment = mock(ResultSet.class);
        when(assignment.getString("kode")).thenReturn(code);
        when(assignment.getInt("parent_id")).thenReturn(1);
        when(assignment.getInt("parent_level")).thenReturn(0);
        when(assignment.wasNull()).thenReturn(false);
        when(jdbc.query(anyString(), any(RowMapper.class), eq(7L))).thenAnswer(invocation -> {
            RowMapper<?> mapper = invocation.getArgument(1);
            return List.of(mapper.mapRow(assignment, 0));
        });
        when(jdbc.query(anyString(), any(RowMapper.class), eq(1), eq(prefix), eq(prefix)))
                .thenAnswer(invocation -> {
                    RowMapper<?> mapper = invocation.getArgument(1);
                    List<Object> rows = new ArrayList<>();
                    for (int i = 0; i < count; i++) {
                        ResultSet member = mock(ResultSet.class);
                        when(member.getLong("id")).thenReturn(7L + i);
                        when(member.getString("nama")).thenReturn("Unit " + i);
                        rows.add(mapper.mapRow(member, i));
                    }
                    return rows;
                });

        DashboardRepository.KelompokUnitsInclusive group =
                new DashboardRepository(jdbc).kelompokUnitsForDashboard(7L);

        assertEquals(label, group.rootName());
        assertEquals(count, group.unitNames().size());
        assertEquals(7L, group.unitIds().get(0));
    }

    static Stream<Arguments> directUnitGroups() {
        return Stream.of(
                Arguments.of("PUSPEM_MANAJEMEN_KINERJA", "PUSPEM_", "Pusat Pembelajaran", 4),
                Arguments.of("POLTEK_STIA_JAKARTA", "POLTEK_STIA_", "Politeknik STIA LAN", 3));
    }
}
