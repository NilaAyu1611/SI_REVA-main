package id.go.sireva.visimisitujuan;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;

public record VisiRequest(
        @JsonProperty("id") Long id,
        @JsonProperty("periodeId") @JsonAlias("periode_id") Integer periodeId,
        @JsonProperty("visiText") @JsonAlias("visi_text") String visiText,
        @JsonProperty("kode") String kode) {
}