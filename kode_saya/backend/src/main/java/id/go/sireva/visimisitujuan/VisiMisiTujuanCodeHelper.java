package id.go.sireva.visimisitujuan;

import java.util.OptionalInt;

import id.go.sireva.common.RenstraKodeStandar;

public final class VisiMisiTujuanCodeHelper {
    private VisiMisiTujuanCodeHelper() {
    }

    public static String visiCode(int sequence) {
        return RenstraKodeStandar.visi(sequence);
    }

    public static String misiCode(int visiSequence, int misiSequence) {
        return RenstraKodeStandar.misi(visiSequence, misiSequence);
    }

    public static String tujuanCode(int sequence) {
        return RenstraKodeStandar.tujuan(sequence);
    }

    public static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public static OptionalInt parseVisiSequence(String kode) {
        return RenstraKodeStandar.parseVisiSequence(kode);
    }

    public static OptionalInt parseMisiSuffix(String kode, int visiSequence) {
        return RenstraKodeStandar.parseMisiSuffix(kode, visiSequence);
    }
}
