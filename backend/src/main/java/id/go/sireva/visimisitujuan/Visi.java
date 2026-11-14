package id.go.sireva.visimisitujuan;

import java.time.LocalDateTime;

public record Visi(Long id, Integer periodeId, String kode, String visiText, LocalDateTime createdAt) {}