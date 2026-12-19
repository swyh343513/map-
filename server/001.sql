PRAGMA foreign_keys=ON;
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, login TEXT UNIQUE, password TEXT, name TEXT, avatar TEXT DEFAULT '🌱', bio TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users, expires INTEGER);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,uid TEXT REFERENCES users,place TEXT,title TEXT,description TEXT,taken TEXT,tags TEXT,season TEXT,status TEXT,featured INTEGER DEFAULT 0,time INTEGER,published INTEGER);

CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,uid TEXT REFERENCES users,place TEXT,photo TEXT REFERENCES photos ON DELETE CASCADE,parent TEXT REFERENCES notes ON DELETE CASCADE,body TEXT,time INTEGER,hidden INTEGER DEFAULT 0,CHECK((photo IS NULL)<>(place IS NULL)));
CREATE TABLE IF NOT EXISTS hearts(uid TEXT REFERENCES users,photo TEXT REFERENCES photos ON DELETE CASCADE,time INTEGER,PRIMARY KEY(uid,photo));
CREATE TABLE IF NOT EXISTS votes(uid TEXT REFERENCES users,note TEXT REFERENCES notes ON DELETE CASCADE,PRIMARY KEY(uid,note));
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,uid TEXT REFERENCES users,photo TEXT REFERENCES photos ON DELETE CASCADE,note TEXT REFERENCES notes ON DELETE CASCADE,reason TEXT,time INTEGER);
CREATE INDEX IF NOT EXISTS p_place ON photos(status,place,time);
CREATE INDEX IF NOT EXISTS p_owner ON photos(uid);
CREATE INDEX IF NOT EXISTS n_place ON notes(place,time);
CREATE INDEX IF NOT EXISTS n_photo ON notes(photo,time);
CREATE INDEX IF NOT EXISTS replies ON notes(parent);
CREATE INDEX IF NOT EXISTS h_photo ON hearts(photo,time);
CREATE INDEX IF NOT EXISTS v_note ON votes(note);
CREATE VIEW IF NOT EXISTS visible_notes AS SELECT n.* FROM notes n WHERE hidden=0 AND
 (parent IS NULL OR EXISTS(SELECT 1 FROM notes r WHERE r.id=n.parent AND r.hidden=0))
 AND (photo IS NULL OR EXISTS(SELECT 1 FROM photos p WHERE p.id=n.photo AND status='approved'));
CREATE VIEW IF NOT EXISTS cards AS SELECT p.*,u.name,u.avatar,
 (SELECT count(*) FROM hearts WHERE photo=p.id) likes,
 (SELECT count(*) FROM visible_notes WHERE photo=p.id) comments
 FROM photos p JOIN users u ON u.id=p.uid;