package id.go.sireva.auth;

import java.util.List;

import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UserAccessRepository {
    private static final RowMapper<UserRoleAssignment> ROLE_ROW_MAPPER = (result, rowNumber) -> {
        int unitLevel = result.getInt("unit_level");
        Integer nullableUnitLevel = result.wasNull() ? null : unitLevel;
        return new UserRoleAssignment(
                result.getInt("role_id"),
                result.getString("role_kode"),
                result.getString("role_name"),
                result.getInt("unit_kerja_id"),
                result.getString("unit_kerja_nama"),
                result.getString("unit_kerja_kode"),
                nullableUnitLevel);
    };

    private static final RowMapper<UserPermissionGrant> PERMISSION_ROW_MAPPER = (result, rowNumber) -> {
        int unitLevel = result.getInt("unit_level");
        Integer nullableUnitLevel = result.wasNull() ? null : unitLevel;
        return new UserPermissionGrant(
                result.getString("kode"),
                result.getString("modul"),
                result.getString("aksi"),
                result.getString("data_scope"),
                nullableUnitLevel);
    };

    private static final String FIND_ROLE_ASSIGNMENTS = """
            SELECT
                ur.role_id,
                r.kode AS role_kode,
                r.nama_role AS role_name,
                ur.unit_kerja_id,
                uk.nama AS unit_kerja_nama,
                uk.kode AS unit_kerja_kode,
                uk.level AS unit_level
            FROM sireva.user_roles ur
            JOIN sireva.roles r ON r.id = ur.role_id
            JOIN sireva.unit_kerja uk ON uk.id = ur.unit_kerja_id
            WHERE ur.user_id = ?
            ORDER BY ur.role_id, ur.unit_kerja_id
            """;

    private static final String FIND_PERMISSIONS = """
            SELECT
                p.kode,
                p.modul,
                p.aksi,
                rp.data_scope,
                rp.unit_level
            FROM sireva.user_roles ur
            JOIN sireva.role_permissions rp ON rp.role_id = ur.role_id
            JOIN sireva.permissions p ON p.id = rp.permission_id
            WHERE ur.user_id = ?
            GROUP BY p.kode, p.modul, p.aksi, rp.data_scope, rp.unit_level
            ORDER BY p.kode, rp.data_scope, rp.unit_level NULLS LAST
            """;

    private final JdbcTemplate jdbcTemplate;

    public UserAccessRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean hasUserRolesTable() {
        try {
            Integer count = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*)
                    FROM information_schema.tables
                    WHERE table_schema = 'sireva' AND table_name = 'user_roles'
                    """, Integer.class);
            return count != null && count > 0;
        } catch (DataAccessException exception) {
            return false;
        }
    }

    private boolean hasUserRolesTableStrict() {
        Boolean exists = jdbcTemplate.queryForObject(
                "SELECT pg_catalog.to_regclass('sireva.user_roles') IS NOT NULL", Boolean.class);
        if (exists == null) {
            throw new IllegalStateException("Unable to determine whether user roles are available.");
        }
        return exists;
    }

    public List<UserRoleAssignment> findRoleAssignmentsForAuthorization(long userId) {
        if (!hasUserRolesTableStrict()) {
            return List.of();
        }
        return jdbcTemplate.query(FIND_ROLE_ASSIGNMENTS, ROLE_ROW_MAPPER, userId);
    }

    public List<UserRoleAssignment> findRoleAssignmentsByUserId(long userId) {
        if (!hasUserRolesTable()) {
            return List.of();
        }
        try {
            return jdbcTemplate.query(FIND_ROLE_ASSIGNMENTS, ROLE_ROW_MAPPER, userId);
        } catch (DataAccessException exception) {
            return List.of();
        }
    }

    public List<UserPermissionGrant> findPermissionsByUserId(long userId) {
        if (!hasUserRolesTable()) {
            return List.of();
        }
        if (!hasPermissionsTables()) {
            return List.of();
        }
        try {
            return jdbcTemplate.query(FIND_PERMISSIONS, PERMISSION_ROW_MAPPER, userId);
        } catch (DataAccessException exception) {
            return List.of();
        }
    }

    private boolean hasPermissionsTables() {
        try {
            Integer count = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*)
                    FROM information_schema.tables
                    WHERE table_schema = 'sireva'
                      AND table_name IN ('permissions', 'role_permissions')
                    """, Integer.class);
            return count != null && count == 2;
        } catch (DataAccessException exception) {
            return false;
        }
    }
}
