-- Revízie na lacné „nič sa nezmenilo“: synchronizácia porovná revíziu z relácie a ďalšie dotazy vynechá.
-- data_rev: posledná zmena zdieľaných dát alebo predvolených nastavení priestoru (ms).
-- settings_rev: posledná zmena osobných nastavení člena v priestore (ms).
ALTER TABLE spaces ADD COLUMN data_rev INTEGER NOT NULL DEFAULT 0;
ALTER TABLE members ADD COLUMN settings_rev INTEGER NOT NULL DEFAULT 0;
-- Upratanie: vypršané relácie sa mažú pri prihlásení, index zrýchli ich hľadanie.
CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(user_id, expires_at);
