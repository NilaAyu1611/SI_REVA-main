-- Password awal / reset standar per eselon — dikelola User Admin (bukan hardcode aplikasi).

CREATE TABLE IF NOT EXISTS sireva.eselon_password_setting (
    setting_key varchar(32) PRIMARY KEY,
    password_value text NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

COMMENT ON TABLE sireva.eselon_password_setting IS
    'Password default untuk akun baru dan reset per eselon unit kerja (Eselon I / Eselon II).';

INSERT INTO sireva.eselon_password_setting (setting_key, password_value)
VALUES
    ('eselon_i', 'veteran'),
    ('eselon_ii', 'Pejompongan')
ON CONFLICT (setting_key) DO NOTHING;
