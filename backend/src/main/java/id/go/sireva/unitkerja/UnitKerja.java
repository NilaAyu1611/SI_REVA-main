package id.go.sireva.unitkerja;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UnitKerja(
        Long id,
        String nama,
        Integer level,
        @JsonProperty("parent_id") Integer parentId,
        String kode,
        @JsonProperty("allowed_role_kodes") List<String> allowedRoleKodes,
        @JsonProperty("created_at") LocalDateTime createdAt,
        @JsonProperty("updated_at") LocalDateTime updatedAt
) {}