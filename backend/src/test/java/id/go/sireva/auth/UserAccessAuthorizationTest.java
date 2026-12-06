package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

@ExtendWith(MockitoExtension.class)
class UserAccessAuthorizationTest {
    @Mock JdbcTemplate jdbc;

    @Test
    void tableLookupFailureIsNotTreatedAsLegacySchema() {
        when(jdbc.queryForObject(anyString(), eq(Boolean.class)))
                .thenThrow(new DataAccessResourceFailureException("database unavailable"));
        var repository = new UserAccessRepository(jdbc);
        assertThrows(DataAccessResourceFailureException.class,
                () -> repository.findRoleAssignmentsForAuthorization(1L));
    }

    @Test
    void roleQueryFailureIsNotTreatedAsAnEmptyAssignment() {
        when(jdbc.queryForObject(anyString(), eq(Boolean.class))).thenReturn(true);
        when(jdbc.query(anyString(), org.mockito.ArgumentMatchers.<RowMapper<UserRoleAssignment>>any(), eq(1L)))
                .thenThrow(new DataAccessResourceFailureException("database unavailable"));
        var repository = new UserAccessRepository(jdbc);
        assertThrows(DataAccessResourceFailureException.class,
                () -> repository.findRoleAssignmentsForAuthorization(1L));
    }
}
