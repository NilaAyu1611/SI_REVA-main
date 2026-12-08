package id.go.sireva.pemantauantwkalender;

import java.util.Optional;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Repository
public class PemantauanTwKalenderRepository {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public PemantauanTwKalenderRepository(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    public Optional<PemantauanTwKalenderResponse> findByTahun(int tahun) {
        try {
            String json = jdbcTemplate.queryForObject(
                    "SELECT windows::text FROM sireva.pemantauan_tw_kalender WHERE tahun = ?",
                    String.class,
                    tahun);
            var windows = objectMapper.readValue(json,
                    new TypeReference<java.util.Map<String, PemantauanTwKalenderRequest.TwWindowPayload>>() {
                    });
            return Optional.of(new PemantauanTwKalenderResponse(tahun, windows));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        } catch (Exception e) {
            throw new IllegalStateException("Gagal membaca kalender triwulan", e);
        }
    }

    public PemantauanTwKalenderResponse upsert(PemantauanTwKalenderRequest request) {
        try {
            String json = objectMapper.writeValueAsString(request.windows());
            jdbcTemplate.update("""
                    INSERT INTO sireva.pemantauan_tw_kalender (tahun, windows, updated_at)
                    VALUES (?, ?::jsonb, NOW())
                    ON CONFLICT (tahun) DO UPDATE
                    SET windows = EXCLUDED.windows, updated_at = NOW()
                    """, request.tahun(), json);
            return new PemantauanTwKalenderResponse(request.tahun(), request.windows());
        } catch (Exception e) {
            throw new IllegalStateException("Gagal menyimpan kalender triwulan", e);
        }
    }
}