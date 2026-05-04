const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'busgo.db');
let db;

class DbWrapper {
  constructor(sqlDb) { this._db = sqlDb; }
  prepare(sql) {
    const self = this;
    return {
      run(...params) { self._db.run(sql, params); self._save(); },
      get(...params) {
        const stmt = self._db.prepare(sql); stmt.bind(params);
        if (stmt.step()) { const r = stmt.getAsObject(); stmt.free(); return r; }
        stmt.free(); return undefined;
      },
      all(...params) {
        const rows = []; const stmt = self._db.prepare(sql); stmt.bind(params);
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free(); return rows;
      }
    };
  }
  exec(sql) { this._db.run(sql); this._save(); }
  pragma(str) { try { this._db.run(`PRAGMA ${str}`); } catch(e) {} }
  _save() { try { fs.writeFileSync(DB_PATH, Buffer.from(this._db.export())); } catch(e) {} }
}

async function getDbAsync() {
  if (!db) {
    const SQL = await initSqlJs();
    db = fs.existsSync(DB_PATH) ? new DbWrapper(new SQL.Database(fs.readFileSync(DB_PATH))) : new DbWrapper(new SQL.Database());
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function getDb() {
  if (!db) throw new Error('DB not initialized');
  return db;
}

async function initializeDatabase() {
  const d = await getDbAsync();
  d.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, phone TEXT DEFAULT '', avatar_url TEXT DEFAULT './avatar.svg',
    created_at TEXT DEFAULT (datetime('now'))
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS buses (
    id TEXT PRIMARY KEY, route_number TEXT NOT NULL, route_name TEXT NOT NULL,
    bus_type TEXT NOT NULL, frequency_mins INTEGER DEFAULT 15,
    first_bus TEXT DEFAULT '05:30 AM', last_bus TEXT DEFAULT '11:00 PM',
    total_stops INTEGER DEFAULT 0, rating REAL DEFAULT 4.0
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS bus_stops (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, area TEXT DEFAULT '',
    lat REAL DEFAULT 0, lng REAL DEFAULT 0
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS route_stops (
    id TEXT PRIMARY KEY, bus_id TEXT NOT NULL, stop_id TEXT NOT NULL,
    sequence INTEGER NOT NULL, distance_km REAL DEFAULT 0,
    est_time_mins INTEGER DEFAULT 0,
    FOREIGN KEY (bus_id) REFERENCES buses(id),
    FOREIGN KEY (stop_id) REFERENCES bus_stops(id)
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS crowd_reports (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, bus_id TEXT NOT NULL,
    status TEXT NOT NULL, stop_id TEXT, created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS saved_routes (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, bus_id TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
  d.exec(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
    message TEXT NOT NULL, type TEXT DEFAULT 'info', icon TEXT DEFAULT 'lucide:bell',
    is_read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
  console.log('[DB] Tables created');
}

async function seedDatabase() {
  const d = await getDbAsync();
  const c = d.prepare('SELECT COUNT(*) as count FROM users').get();
  if (c.count > 0) { console.log('[DB] Already seeded'); return; }
  console.log('[DB] Seeding BMTC data...');

  const ph = bcrypt.hashSync('password123', 10);
  const uid = 'user-001';
  const iU = d.prepare('INSERT INTO users (id,name,email,password_hash,phone,avatar_url) VALUES (?,?,?,?,?,?)');
  iU.run(uid,'Felix Sharma','felix@busgo.com',ph,'+91 98765 43210','./avatar.svg');
  iU.run('user-002','Priya Singh','priya@busgo.com',ph,'+91 87654 32100','./avatar(2).svg');

  // ─── Bus Stops ───
  const iS = d.prepare('INSERT INTO bus_stops (id,name,area,lat,lng) VALUES (?,?,?,?,?)');
  const stops = [
    ['stop-01','Kempegowda Bus Station (Majestic)','Majestic',12.9767,77.5713],
    ['stop-02','Shivajinagar Bus Station','Shivajinagar',12.9857,77.6047],
    ['stop-03','KR Market','KR Market',12.9633,77.5779],
    ['stop-04','Town Hall','Corporation',12.9748,77.5896],
    ['stop-05','Vidhana Soudha','Vidhana Soudha',12.9793,77.5913],
    ['stop-06','Cubbon Park','Cubbon Park',12.9763,77.5929],
    ['stop-07','MG Road','MG Road',12.9756,77.6068],
    ['stop-08','Trinity Circle','Trinity',12.9725,77.6118],
    ['stop-09','Indiranagar','Indiranagar',12.9784,77.6408],
    ['stop-10','Domlur','Domlur',12.9610,77.6387],
    ['stop-11','Koramangala','Koramangala',12.9352,77.6245],
    ['stop-12','Silk Board Junction','Silk Board',12.9177,77.6233],
    ['stop-13','HSR Layout','HSR Layout',12.9116,77.6389],
    ['stop-14','BTM Layout','BTM Layout',12.9166,77.6101],
    ['stop-15','Jayanagar 4th Block','Jayanagar',12.9257,77.5838],
    ['stop-16','Banashankari','Banashankari',12.9255,77.5468],
    ['stop-17','JP Nagar','JP Nagar',12.9063,77.5857],
    ['stop-18','Bannerghatta Road','Bannerghatta Rd',12.8876,77.5973],
    ['stop-19','Gottigere','Gottigere',12.8600,77.5894],
    ['stop-20','Electronic City','Electronic City',12.8456,77.6603],
    ['stop-21','Marathahalli','Marathahalli',12.9591,77.6971],
    ['stop-22','Bellandur','Bellandur',12.9294,77.6772],
    ['stop-23','Whitefield','Whitefield',12.9698,77.7500],
    ['stop-24','ITPL','ITPL',12.9854,77.7310],
    ['stop-25','KR Puram','KR Puram',12.9984,77.7048],
    ['stop-26','Yelahanka','Yelahanka',13.1005,77.5963],
    ['stop-27','Hebbal','Hebbal',13.0358,77.5970],
    ['stop-28','Yeshwantpur','Yeshwantpur',13.0235,77.5440],
    ['stop-29','Rajajinagar','Rajajinagar',12.9913,77.5527],
    ['stop-30','Peenya','Peenya',13.0310,77.5199],
    ['stop-31','Nagawara','Nagawara',13.0447,77.6210],
    ['stop-32','Kengeri','Kengeri',12.9048,77.4848],
    ['stop-33','Basavanagudi','Basavanagudi',12.9423,77.5737],
    ['stop-34','Malleswaram','Malleswaram',13.0035,77.5647],
    ['stop-35','Sadashivanagar','Sadashivanagar',13.0067,77.5787],
  ];
  for (const s of stops) iS.run(...s);

  // ─── BMTC Buses ───
  const iB = d.prepare('INSERT INTO buses (id,route_number,route_name,bus_type,frequency_mins,first_bus,last_bus,total_stops,rating) VALUES (?,?,?,?,?,?,?,?,?)');
  const buses = [
    ['bus-001','500C','Majestic → Bannerghatta → Gottigere','AC',12,'05:30 AM','11:00 PM',8,4.3],
    ['bus-002','335E','Majestic → Marathahalli → ITPL','AC',15,'05:45 AM','10:30 PM',9,4.1],
    ['bus-003','G-4','Majestic → Silk Board → Electronic City','Vajra AC',10,'06:00 AM','11:30 PM',7,4.5],
    ['bus-004','401K','Majestic → Hebbal → Yelahanka','Ordinary',8,'05:00 AM','11:00 PM',6,3.9],
    ['bus-005','201R','Shivajinagar → Koramangala → HSR Layout','Ordinary',10,'05:30 AM','10:30 PM',7,4.0],
    ['bus-006','500A','Majestic → Jayanagar → Banashankari','AC',12,'05:30 AM','11:00 PM',7,4.2],
    ['bus-007','356','Majestic → KR Puram → Whitefield','Ordinary',15,'05:15 AM','10:45 PM',8,3.8],
    ['bus-008','600B','Majestic → Yeshwantpur → Peenya','Ordinary',10,'05:00 AM','10:30 PM',6,4.0],
    ['bus-009','V-500P','Majestic → Rajajinagar → Kengeri','Vajra AC',20,'06:00 AM','10:00 PM',7,4.4],
    ['bus-010','210','Shivajinagar → Indiranagar → Domlur','Ordinary',8,'05:30 AM','10:30 PM',6,4.1],
    ['bus-011','365','Hebbal → Nagawara → KR Puram','Ordinary',12,'05:30 AM','10:00 PM',5,3.7],
    ['bus-012','500D','Majestic → BTM → JP Nagar','AC',15,'06:00 AM','10:30 PM',7,4.2],
  ];
  for (const b of buses) iB.run(...b);

  // ─── Route Stops ───
  const iRS = d.prepare('INSERT INTO route_stops (id,bus_id,stop_id,sequence,distance_km,est_time_mins) VALUES (?,?,?,?,?,?)');
  const routeStops = {
    'bus-001': [['stop-01',0,0],['stop-04',1,2],['stop-15',2,6],['stop-33',3,8],['stop-14',4,11],['stop-17',5,14],['stop-18',6,18],['stop-19',7,24]],
    'bus-002': [['stop-01',0,0],['stop-05',1,2],['stop-07',2,5],['stop-08',3,7],['stop-09',4,12],['stop-10',5,15],['stop-21',6,22],['stop-25',7,28],['stop-24',8,35]],
    'bus-003': [['stop-01',0,0],['stop-04',1,2],['stop-07',2,5],['stop-11',3,12],['stop-12',4,16],['stop-22',5,22],['stop-20',6,30]],
    'bus-004': [['stop-01',0,0],['stop-29',1,3],['stop-34',2,6],['stop-35',3,8],['stop-27',4,12],['stop-26',5,20]],
    'bus-005': [['stop-02',0,0],['stop-06',1,2],['stop-07',2,4],['stop-10',3,8],['stop-11',4,12],['stop-12',5,16],['stop-13',6,20]],
    'bus-006': [['stop-01',0,0],['stop-03',1,1],['stop-33',2,4],['stop-15',3,6],['stop-14',4,9],['stop-17',5,12],['stop-16',6,16]],
    'bus-007': [['stop-01',0,0],['stop-05',1,2],['stop-02',2,4],['stop-09',3,10],['stop-21',4,18],['stop-25',5,25],['stop-24',6,30],['stop-23',7,38]],
    'bus-008': [['stop-01',0,0],['stop-29',1,3],['stop-34',2,6],['stop-28',3,10],['stop-30',4,16]],
    'bus-009': [['stop-01',0,0],['stop-04',1,2],['stop-29',2,5],['stop-34',3,8],['stop-28',4,12],['stop-30',5,18],['stop-32',6,28]],
    'bus-010': [['stop-02',0,0],['stop-06',1,2],['stop-07',2,4],['stop-08',3,6],['stop-09',4,10],['stop-10',5,14]],
    'bus-011': [['stop-27',0,0],['stop-31',1,4],['stop-09',2,10],['stop-25',3,18],['stop-24',4,24]],
    'bus-012': [['stop-01',0,0],['stop-04',1,2],['stop-33',2,5],['stop-15',3,7],['stop-14',4,10],['stop-12',5,15],['stop-17',6,19]],
  };
  let rsIdx = 0;
  for (const [busId, stps] of Object.entries(routeStops)) {
    for (const [stopId, seq, mins] of stps) {
      iRS.run(`rs-${++rsIdx}`, busId, stopId, seq, Math.round(mins * 0.8 * 10) / 10, mins);
    }
  }

  // ─── Crowd Reports ───
  const iC = d.prepare('INSERT INTO crowd_reports (id,user_id,bus_id,status,stop_id,created_at) VALUES (?,?,?,?,?,?)');
  iC.run('cr-001',uid,'bus-001','moderate','stop-04','2024-11-24T09:30:00');
  iC.run('cr-002','user-002','bus-003','crowded','stop-12','2024-11-24T08:45:00');
  iC.run('cr-003',uid,'bus-005','empty','stop-11','2024-11-24T10:15:00');
  iC.run('cr-004','user-002','bus-002','moderate','stop-21','2024-11-24T09:00:00');
  iC.run('cr-005',uid,'bus-004','crowded','stop-27','2024-11-24T08:00:00');

  // ─── Saved Routes ───
  const iSR = d.prepare('INSERT INTO saved_routes (id,user_id,bus_id) VALUES (?,?,?)');
  iSR.run('sv-001',uid,'bus-001');
  iSR.run('sv-002',uid,'bus-003');
  iSR.run('sv-003',uid,'bus-005');

  // ─── Notifications ───
  const iN = d.prepare('INSERT INTO notifications (id,user_id,title,message,type,icon,is_read,created_at) VALUES (?,?,?,?,?,?,?,?)');
  iN.run('n-001',uid,'Route 500C Delayed ⚠️','Bus 500C from Majestic is running 10 mins late due to traffic on Bannerghatta Road.','warning','lucide:alert-triangle',0,'2024-11-24T09:00:00');
  iN.run('n-002',uid,'New Route Added! 🚌','BMTC has added route 500D (Majestic → BTM → JP Nagar). Check it out!','info','lucide:plus-circle',0,'2024-11-23T14:00:00');
  iN.run('n-003',uid,'Crowd Alert 🔴','Route G-4 is extremely crowded at Silk Board. Consider route 500C as alternative.','warning','lucide:users',0,'2024-11-24T08:30:00');
  iN.run('n-004',uid,'Weekend Schedule','Reminder: BMTC buses run on reduced frequency on Sundays.','info','lucide:calendar',1,'2024-11-22T10:00:00');
  iN.run('n-005',uid,'Thanks for reporting! 🙏','Your crowd report for Route 201R helped 23 commuters today.','success','lucide:heart',1,'2024-11-21T18:00:00');

  console.log('[DB] BMTC data seeded successfully');
}

module.exports = { getDb, initializeDatabase, seedDatabase };
