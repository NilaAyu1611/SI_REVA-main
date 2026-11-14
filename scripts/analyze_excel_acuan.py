import pandas as pd
from pathlib import Path

path = Path(r"c:\Users\acer\Downloads\Unit Organisasi di LAN (1).xlsx")

MIGRATION_UNITS = {
    "LAN": "Lembaga Administrasi Negara",
    "SETAMA": "Sekretariat Utama",
    "DEPUTI_PKKAN": "Deputi Bidang Peningkatan Kualitas Kebijakan Administrasi Negara",
    "DEPUTI_TPASN": "Deputi Bidang Transformasi Pembelajaran Aparatur Sipil Negara",
    "DEPUTI_PPKASN": "Deputi Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara",
    "DEPUTI_PMPKPASN": "Deputi Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara",
    "BIRO_RENKEU": "Biro Perencanaan dan Keuangan",
    "BIRO_HOSDM": "Biro Hukum, Organisasi, dan Sumber Daya Manusia",
    "BIRO_UMUM_KSHM": "Biro Umum, Kerja Sama, dan Hubungan Masyarakat",
    "PUS_DATIN": "Pusat Data dan Informasi",
    "INSPEKTORAT": "Inspektorat",
    "DIT_STRATEGI_PKKAN": "Direktorat Strategi Peningkatan Kualitas Kebijakan Administrasi Negara",
    "DIT_ADVOKASI_KINERJA": "Direktorat Advokasi dan Pengembangan Kinerja Kebijakan",
    "DIT_PENGUATAN_JF": "Direktorat Penguatan Kapasitas Jabatan Fungsional Bidang Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara",
    "DIT_SISTEM_PEMBELAJARAN": "Direktorat Sistem Pembelajaran Terintegrasi",
    "DIT_TEKNOLOGI_DIGITAL": "Direktorat Teknologi dan Digitalisasi Pembelajaran",
    "DIT_EKOSISTEM_PEMBELAJARAN": "Direktorat Ekosistem Pembelajaran Aparatur Sipil Negara",
    "DIT_PEMBELAJARAN_MANAJERIAL": "Direktorat Pembelajaran Manajerial Kepemimpinan",
    "DIT_PEMBELAJARAN_KARAKTER": "Direktorat Pembelajaran Karakter dan Sosial Kultural",
    "DIT_PEMBELAJARAN_TEKNIS": "Direktorat Pembelajaran Teknis dan Fungsional",
    "DIT_PENJAMINAN_MUTU_PENGEMBANGAN": "Direktorat Penjaminan Mutu Pengembangan Kapasitas",
    "DIT_PENJAMINAN_MUTU_PEMBELAJARAN": "Direktorat Penjaminan Mutu Pembelajaran",
    "PUSPEM_TALENTA_NASIONAL": "Pusat Pembelajaran dan Strategi Kebijakan Talenta Aparatur Sipil Negara Nasional",
    "PUSPEM_MANAJEMEN_PEMERINTAHAN": "Pusat Pembelajaran dan Strategi Kebijakan Manajemen Pemerintahan",
    "PUSPEM_PELAYANAN_PUBLIK": "Pusat Pembelajaran dan Strategi Kebijakan Pelayanan Publik",
    "PUSPEM_MANAJEMEN_KINERJA": "Pusat Pembelajaran dan Strategi Kebijakan Manajemen Kinerja",
    "POLTEK_STIA_JAKARTA": "Politeknik STIA LAN Jakarta",
    "POLTEK_STIA_BANDUNG": "Politeknik STIA LAN Bandung",
    "POLTEK_STIA_MAKASSAR": "Politeknik STIA LAN Makassar",
}

def norm(s):
    if pd.isna(s):
        return ""
    return " ".join(str(s).lower().split())

df = pd.read_excel(path, sheet_name="Unit Organisasi", header=2)
df = df.rename(columns={df.columns[0]: "_x", df.columns[1]: "level", df.columns[2]: "unit", df.columns[3]: "jabatan", df.columns[4]: "user_level", df.columns[5]: "sasaran_kinerja"})
df = df.dropna(subset=["unit"])

excel_units = {norm(r["unit"]): r for _, r in df.iterrows()}
mig_units = {norm(v): k for k, v in MIGRATION_UNITS.items()}

print("=== UNIT ORGANISASI vs MIGRATION 0001 ===")
print(f"Excel rows: {len(df)}  Migration seeds: {len(MIGRATION_UNITS)}")

only_excel = []
only_mig = []
for name in sorted(set(excel_units) | set(mig_units)):
    in_e = name in excel_units
    in_m = name in mig_units
    if in_e and not in_m:
        only_excel.append(excel_units[name]["unit"])
    if in_m and not in_e:
        only_mig.append(MIGRATION_UNITS[mig_units[name]])

print("\nIn Excel but NOT in migration (by exact normalized name):")
for u in only_excel:
    print("  -", u)
print("\nIn migration but NOT in Excel:")
for u in only_mig:
    print("  -", u)

print("\n=== SASARAN KINERJA LEVEL MAPPING (Excel) ===")
for level, g in df.groupby("sasaran_kinerja"):
    print(f"{level}: {len(g)} units")

print("\n=== USER LEVEL ROLES (Excel) ===")
roles = set()
for ul in df["user_level"].dropna():
    for part in str(ul).split(","):
        roles.add(part.strip())
print(sorted(roles))

# Indikator Kinerja
ik = pd.read_excel(path, sheet_name="Indikator Kinerja", header=2)
print("\n=== INDIKATOR KINERJA ===")
print("Columns:", list(ik.columns))
print("Data rows (non-empty unit):", ik.iloc[:, 1].notna().sum() if len(ik.columns) > 1 else len(ik))

# count by sasaran type column if present
for col in ik.columns:
    if "sasaran" in str(col).lower():
        print(f"By {col}:")
        print(ik[col].value_counts(dropna=False).head(10))

# Peta
p = pd.read_excel(path, sheet_name="Peta Organisasi", header=None)
print("\n=== PETA ORGANISASI shape", p.shape)
nonempty = p.stack().dropna()
print("Sample unique labels:", sorted(set(str(x) for x in nonempty if len(str(x)) > 3))[:25])
