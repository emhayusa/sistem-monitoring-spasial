const pgp = require("pg-promise")();
const path = require("path");
const AdmZip = require("adm-zip");
const fs = require("fs");
const { unpublishLayer } = require("./postgis_to_geoserver");
const crypto = require("crypto");
const { exec } = require("child_process");
const { promisify } = require("util");
const shapefile = require("shapefile");

const execAsync = promisify(exec);

const db = pgp({
  host: "db-spasial",
  port: 5432,
  database: "palapa_geodb",
  user: "postgres",
  password: process.env.DB_SPASIAL_CONNECTION_PASSWORD,
});

/* -------------------------
   Validasi File
   ------------------------- */

// Kata yang tidak boleh dipakai PostgreSQL
const POSTGRES_RESERVED_WORDS = [
  'user', 'table', 'select', 'insert', 'update', 'delete', 'create', 'drop', 
  'alter', 'index', 'view', 'database', 'schema', 'column', 'constraint',
  'primary', 'foreign', 'key', 'references', 'unique', 'not', 'null',
  'default', 'check', 'trigger', 'function', 'procedure', 'sequence',
  'grant', 'revoke', 'commit', 'rollback', 'transaction', 'begin', 'end',
  'if', 'else', 'while', 'for', 'return', 'varchar', 'integer', 'boolean',
  'timestamp', 'date', 'time', 'numeric', 'decimal', 'float', 'real',
  'serial', 'bigserial', 'text', 'char', 'binary', 'geometry', 'geography',
  'admin', 'public', 'information_schema', 'pg_catalog'
];

function validateFileName(fileName) {
  const errors = [];
  
  // Hapus ekstensi untuk validasi
  const nameWithoutExt = path.basename(fileName, path.extname(fileName));
  
  // Cek spasi
  if (/\s/.test(nameWithoutExt)) {
    errors.push("Nama file tidak boleh ada spasi");
  }
  
  // Cek karakter khusus (hanya boleh huruf, angka, underscore, hyphen)
  if (!/^[a-zA-Z0-9_-]+$/.test(nameWithoutExt)) {
    errors.push("Nama file hanya boleh huruf, angka, underscore (_), dan hyphen (-)");
  }
  
  // Cek kata yang direservasi PostgreSQL
  if (POSTGRES_RESERVED_WORDS.includes(nameWithoutExt.toLowerCase())) {
    errors.push(`Nama file "${nameWithoutExt}" tidak boleh dipakai (kata khusus PostgreSQL)`);
  }
  
  // Cek panjang nama (maksimal 50 karakter)
  // if (nameWithoutExt.length > 50) {
  //   errors.push("Nama file maksimal 50 karakter");
  // }
  
  // Cek nama kosong
  if (nameWithoutExt.length < 1) {
    errors.push("Nama file tidak boleh kosong");
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors,
    cleanName: nameWithoutExt
  };
}

function validateZipFileName(zipPath) {
  const zipBaseName = path.basename(zipPath, '.zip');
  return validateFileName(zipBaseName + '.zip');
}

function validateShapefileInZip(zipPath) {
  try {
    const zip = new AdmZip(zipPath);
    const entries = zip.getEntries();
    
    let shpFile = null;
    
    // Cari file .shp
    entries.forEach(entry => {
      if (entry.entryName.toLowerCase().endsWith('.shp') && !entry.isDirectory) {
        shpFile = entry.entryName;
      }
    });
    
    if (!shpFile) {
      return {
        isValid: false,
        errors: ["File .shp tidak ditemukan dalam ZIP"],
        cleanName: null
      };
    }
    
    // Validasi nama shapefile
    const validation = validateFileName(path.basename(shpFile));
    return validation;
    
  } catch (error) {
    return {
      isValid: false,
      errors: ["Error baca file ZIP: " + error.message],
      cleanName: null
    };
  }
}

/* -------------------------
   Helper Functions
   ------------------------- */

// Buat direktori unique dengan timestamp
function createUniqueExtractDir() {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(16).toString("hex");
  const processId = process.pid;
  return path.join(__dirname, `temp_${timestamp}_${processId}_${randomString}`);
}

// Ekstrak ZIP
function extractArchive(zipPath, extractTo) {
  try {
    // Pastikan direktori tujuan bersih
    if (fs.existsSync(extractTo)) {
      fs.rmSync(extractTo, { recursive: true, force: true });
    }
    
    // Buat direktori baru
    fs.mkdirSync(extractTo, { recursive: true });
    
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(extractTo, true);
    
    console.log(`📦 Ekstrak ${path.basename(zipPath)} ke ${extractTo}`);
    
    // Verifikasi hasil ekstraksi
    const extractedFiles = fs.readdirSync(extractTo);
    if (extractedFiles.length === 0) {
      throw new Error("Hasil ekstraksi kosong");
    }
    
    return extractTo;
  } catch (error) {
    throw new Error(`Gagal ekstrak ZIP: ${error.message}`);
  }
}

// Cleanup
async function cleanupDirectory(dirPath) {
  if (!dirPath || !dirPath.includes('temp_')) {
    console.warn(`⚠️ Skip cleanup: ${dirPath} (bukan temp directory)`);
    return;
  }
  
  let retries = 3;
  while (retries > 0) {
    try {
      if (fs.existsSync(dirPath)) {
        // Ubah permission semua file jadi writable sebelum hapus
        const files = fs.readdirSync(dirPath, { recursive: true });
        files.forEach(file => {
          const filePath = path.join(dirPath, file);
          if (fs.existsSync(filePath)) {
            try {
              fs.chmodSync(filePath, 0o666);
            } catch (e) {
              // Ignore permission errors
            }
          }
        });
        
        fs.rmSync(dirPath, { recursive: true, force: true, maxRetries: 3 });
        console.log(`🧹 Berhasil hapus: ${dirPath}`);
      }
      break;
    } catch (e) {
      retries--;
      if (retries > 0) {
        console.warn(`⚠️ Cleanup gagal, coba lagi (${retries} tersisa): ${e.message}`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        console.error(`❌ Cleanup gagal total: ${dirPath} - ${e.message}`);
      }
    }
  }
}

async function checkTableExists(tableName) {
  const result = await db.oneOrNone(
    `SELECT EXISTS (
       SELECT FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS table_exists`,
    [tableName]
  );
  if (result && result.table_exists) {
    throw new Error(`Tabel "${tableName}" sudah ada. Ganti nama file.`);
  }
}

// Ambil nama tabel dengan validasi
async function getTableNameFromFile(zipPathOrFile) {
  let extractDir = null;
  try {
    const lower = path.basename(zipPathOrFile).toLowerCase();
    let tableName = null;
    
    if (lower.endsWith(".zip")) {
      // Validasi nama ZIP
      const zipValidation = validateZipFileName(zipPathOrFile);
      if (!zipValidation.isValid) {
        throw new Error("Nama ZIP tidak valid: " + zipValidation.errors.join(", "));
      }
      
      // Validasi shapefile dalam ZIP
      const shpValidation = validateShapefileInZip(zipPathOrFile);
      if (!shpValidation.isValid) {
        throw new Error("Nama shapefile tidak valid: " + shpValidation.errors.join(", "));
      }
      
      // Buat direktori unik untuk ekstraksi
      extractDir = createUniqueExtractDir();
      extractArchive(zipPathOrFile, extractDir);
      
      // Cari file geodata
      const files = fs.readdirSync(extractDir);
      const mainFile = files.find(f => f.match(/\.(shp|geojson|gpkg|csv|kml|gml)$/i) || f.toLowerCase().endsWith(".gdb"));
      if (!mainFile) {
        throw new Error("Tidak ada file geodata dalam ZIP");
      }
      
      tableName = path.basename(mainFile, path.extname(mainFile));
    } else {
      // Validasi file tunggal
      const validation = validateFileName(path.basename(zipPathOrFile));
      if (!validation.isValid) {
        throw new Error("Nama file tidak valid: " + validation.errors.join(", "));
      }
      
      const ext = path.extname(zipPathOrFile).toLowerCase();
      if (!ext) throw new Error("File tidak valid");
      tableName = path.basename(zipPathOrFile, ext);
    }
    
    // Validasi final nama tabel
    const finalValidation = validateFileName(tableName + '.tmp');
    if (!finalValidation.isValid) {
      throw new Error("Nama tabel tidak valid: " + finalValidation.errors.join(", "));
    }
    
    return tableName;
  } finally {
    // Pastikan cleanup selalu dijalankan
    if (extractDir) {
      await cleanupDirectory(extractDir);
    }
  }
}

// Deteksi EPSG dari file .prj
function detectEpsgFromPrj(prjContent) {
  if (!prjContent || typeof prjContent !== "string") return null;
  const authMatch = prjContent.match(/AUTHORITY\["EPSG","?(\d+)"?\]/i);
  if (authMatch && authMatch[1]) return `EPSG:${authMatch[1]}`;
  const epsgMatch = prjContent.match(/EPSG[:\s]?(\d{3,7})/i);
  if (epsgMatch && epsgMatch[1]) return `EPSG:${epsgMatch[1]}`;
  return null;
}

async function validateShapefileZip(shpPath) {
  try {
    const source = await shapefile.open(shpPath);
    let geometryType = null;
    let mixed = false;
    while (true) {
      const rec = await source.read();
      if (rec.done) break;
      if (rec.value && rec.value.geometry) {
        const type = rec.value.geometry.type;
        if (!geometryType) geometryType = type;
        if (geometryType !== type) mixed = true;
      }
    }
    await source.close();
    if (mixed) {
      console.log("📄 Geometry campuran terdeteksi - akan dipromosikan ke MULTI");
    }
  } catch (e) {
    console.warn("⚠️ Warning validasi shapefile:", e.message);
  }
}

/* -------------------------
   Import Utama
   ------------------------- */
async function importShapefileToPostGIS(zipPathOrFile, selectedSrs) {
  let extractDir = null;
  try {
    console.log(`🚀 Mulai import: ${zipPathOrFile} (SRS=${selectedSrs})`);

    // Validasi nama file dulu
    const tableName = await getTableNameFromFile(zipPathOrFile);
    console.log(`📝 Nama tabel valid: ${tableName}`);

    // Cek apakah tabel sudah ada
    await checkTableExists(tableName);

    // Ekstrak ZIP dengan direktori unik
    let mainPath = zipPathOrFile;
    const bname = path.basename(zipPathOrFile).toLowerCase();

    if (bname.endsWith(".zip")) {
      extractDir = createUniqueExtractDir();
      extractArchive(zipPathOrFile, extractDir);
      
      // Cari file utama setelah ekstraksi
      const files = fs.readdirSync(extractDir);
      const mainFile = files.find(f => f.match(/\.(shp|geojson|gpkg|csv|kml|gml)$/i) || f.toLowerCase().endsWith(".gdb"));
      if (!mainFile) {
        throw new Error("File geodata tidak ditemukan setelah ekstraksi");
      }
      
      mainPath = path.join(extractDir, mainFile);
      console.log(`📁 File utama: ${mainFile}`);
    } else if (fs.existsSync(zipPathOrFile) && fs.lstatSync(zipPathOrFile).isDirectory()) {
      extractDir = zipPathOrFile;
    }

    // Pastikan file ada sebelum diproses
    if (!fs.existsSync(mainPath)) {
      throw new Error(`File tidak ditemukan: ${mainPath}`);
    }

    // Baca file .prj untuk logging
    try {
      const prjPath = mainPath.replace(/\.[^.]+$/, ".prj");
      if (fs.existsSync(prjPath)) {
        const prjContent = fs.readFileSync(prjPath, "utf8");
        const detected = detectEpsgFromPrj(prjContent);
        console.log(`🌐 CRS terdeteksi: ${detected || "tidak diketahui"}`);
      }
    } catch (e) {
      console.warn("⚠️ Tidak bisa baca file .prj:", e.message);
    }

    const ext = path.extname(mainPath).toLowerCase();
    const layerName = tableName.replace(/\s+/g, "_");

    if (ext === ".shp") {
      await validateShapefileZip(mainPath);
    }

    // Import dengan ogr2ogr
    try {
      await importWithOgr2ogrCommand(mainPath, layerName, selectedSrs, ext, false);
    } catch (err) {
      const msg = err?.message || String(err);
      if (msg.toLowerCase().includes("numeric field overflow")) {
        console.warn("⚠️ Numeric overflow - coba lagi dengan All=String");
        await importWithOgr2ogrCommand(mainPath, layerName, selectedSrs, ext, true);
      } else {
        throw err;
      }
    }

    // Buat index dan view
    await db.none(`
      CREATE INDEX IF NOT EXISTS idx_${layerName}_geom
      ON ${pgp.as.name(layerName)} USING GIST (geom);
    `);
    await db.none(`ANALYZE ${pgp.as.name(layerName)};`);
    await logColumnMapping(layerName);
    const viewName = await createUppercaseView(layerName);
    if (viewName) {
      console.log(`📋 View helper dibuat: ${viewName}`);
    }

    console.log(`✅ Import berhasil: ${layerName}`);
    return layerName;
  } catch (error) {
    console.error(`❌ Error import: ${error.message}`);
    throw error;
  } finally {
    // Pastikan cleanup selalu jalan
    if (extractDir && extractDir.includes('temp_')) {
      await cleanupDirectory(extractDir);
    }
  }
}

/* -------------------------
   Command ogr2ogr
   ------------------------- */
async function importWithOgr2ogrCommand(filePath, layerName, selectedSrs, fileExt = null, forceString = false) {
  const dbConn = `PG:host=db-spasial port=5432 dbname=palapa_geodb user=postgres password=${process.env.DB_SPASIAL_CONNECTION_PASSWORD}`;

  const mapArgs = forceString
    ? ["-mapFieldType", "All=String"]
    : [
        "-mapFieldType", "Date=String",
        "-mapFieldType", "DateTime=String",
        "-mapFieldType", "Time=String",
        "-mapFieldType", "Integer64=Integer",
        "-mapFieldType", "Real=String"
      ];

  const openOpts = [];
  if (fileExt && fileExt.toLowerCase() === ".csv") {
    openOpts.push("-oo", "X_POSSIBLE_NAMES=lon,longitude,x,lonx");
    openOpts.push("-oo", "Y_POSSIBLE_NAMES=lat,latitude,y,laty");
  }

  const args = [
    "-f", "PostgreSQL",
    ...mapArgs,
    dbConn,
    filePath,
    ...openOpts,
    "-lco", "GEOMETRY_NAME=geom",
    "-lco", "FID=gid",
    "-lco", "FID64=TRUE",
    "-lco", "LAUNDER=NO",
    "-nln", layerName,
    "-nlt", "PROMOTE_TO_MULTI"
  ];

  // Set CRS tanpa transformasi
  if (selectedSrs && selectedSrs.trim() !== "") {
    args.push("-a_srs", selectedSrs);
    console.log(`🔧 Set SRS: ${selectedSrs}`);
  }

  args.push(
    "-overwrite",
    "-unsetFid",
    "--config", "PG_USE_COPY", "YES",
    "-progress"
  );

  const cmd = `ogr2ogr ${args.map(a => `"${String(a).replace(/"/g, '\\"')}"`).join(" ")}`;
  console.log(`🔧 Exec: ${cmd.replace(process.env.DB_SPASIAL_CONNECTION_PASSWORD, "***")}`);

  const { stdout, stderr } = await execAsync(cmd, { maxBuffer: 20 * 1024 * 1024 });
  if (stdout) console.log(stdout);
  if (stderr && !stderr.includes("Warning") && !stderr.includes("NOTICE")) {
    throw new Error(stderr);
  }
}

/* -------------------------
   Helper Post-Import
   ------------------------- */
async function logColumnMapping(tableName) {
  const cols = await db.manyOrNone(
    `SELECT column_name, data_type
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [tableName]
  );
  console.log(`📋 Kolom tabel "${tableName}":`);
  cols.forEach(c => console.log(`   - ${c.column_name} (${c.data_type})`));
}

async function createUppercaseView(tableName) {
  const geomRow = await db.oneOrNone(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema='public' AND table_name=$1 AND udt_name='geometry'
     LIMIT 1`,
    [tableName]
  );
  const geomCol = geomRow?.column_name || "geom";

  const cols = await db.manyOrNone(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema='public' AND table_name = $1
     ORDER BY ordinal_position`,
    [tableName]
  );
  if (!cols || cols.length === 0) return null;

  const selectParts = cols.map(r => {
    if (r.column_name === geomCol) return pgp.as.name(r.column_name);
    return `${pgp.as.name(r.column_name)} AS ${pgp.as.name(r.column_name.toUpperCase())}`;
  });

  const viewName = `${tableName}_view_upper`;
  await db.none(`DROP VIEW IF EXISTS ${pgp.as.name(viewName)};`);
  await db.none(`CREATE VIEW ${pgp.as.name(viewName)} AS SELECT ${selectParts.join(", ")} FROM ${pgp.as.name(tableName)};`);
  return viewName;
}

/* -------------------------
   Utility Functions
   ------------------------- */
async function getTableName(zipPathOrFile) {
  return await getTableNameFromFile(zipPathOrFile);
}

async function deletePostGISTable(tableName) {
  const cleanName = tableName.replace(/^"(.*)"$/, "$1");
  await unpublishLayer(cleanName);
  await db.none(`DROP TABLE IF EXISTS ${pgp.as.name(cleanName)} CASCADE;`);
  await db.none(`DROP VIEW IF EXISTS ${pgp.as.name(cleanName + "_view_upper")};`);
  console.log(`🗑️ Tabel dan view "${cleanName}" sudah dihapus`);
}

module.exports = {
  importShapefileToPostGIS,
  getTableName,
  checkTableExists,
  deletePostGISTable,
  validateShapefileZip,
  validateFileName,
  validateZipFileName,
  validateShapefileInZip,
  getTableNameFromFile,
};