package id.go.sireva.common;

import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * Pembacaan kolom JDBC yang aman null — menghindari NPE di RowMapper tanpa mengubah semantik API.
 */
public final class JdbcStrings {
    private JdbcStrings() {
    }

    public static String text(ResultSet result, String column) throws SQLException {
        String value = result.getString(column);
        return value != null ? value : "";
    }

    public static String nullableText(ResultSet result, String column) throws SQLException {
        return result.getString(column);
    }
}