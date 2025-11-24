const db = require("../models");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs");
const AdmZip = require("adm-zip");
const { validateShapefileZip, checkTableExists } = require("../utils/shapefile_to_postgis");
const { checkSLDExistsInGeoserver } = require("../utils/sld_to_geoserver");

// Models
const { user: User, kategoriTematik: KategoriTematik, produsen: Produsen, 
        tematik: Tematik, dataProdusen: DataProdusen, dataPemeriksaan: DataPemeriksaan,
        dataPublikasi: DataPublikasi, notifikasi: Notifikasi, sequelize } = db;

// Direktori
const uploadDir = path.join(__basedir, "/app/resources/static/assets/migrasi/");
const produsenDir = path.join(__basedir, "/app/resources/static/assets/produsen/");
const pemeriksaanDir = path.join(__basedir, "/app/resources/static/assets/pemeriksaan/");
const publikasiDir = path.join(__basedir, "/app/resources/static/assets/publikasi/");
const tempDir = path.join(__basedir, "/app/resources/static/assets/migrasi/temp");

// Ensure directories exist
[uploadDir, publikasiDir, tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const log = (message, level = 'INFO') => {
  console.log(`[${new Date().toISOString()}] [${level}] ${message}`);
};

exports.migrasiLengkap = async (req, res) => {
  const user = JSON.parse(req.body.currentUser);
  const userUuid = user.uuid;
  let transaction;
  const processedFiles = [];
  const stats = { processed: 0, errors: 0, created: {} };

  try {
    log('Starting migration process');
    
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Extract main zip
    const mainZip = new AdmZip(req.file.path);
    const extractPath = path.join(tempDir, `extract_${Date.now()}`);
    mainZip.extractAllTo(extractPath, true);
    log(`Extracted to: ${extractPath}`);

    // Get folders
    const folders = fs.readdirSync(extractPath).filter(item => {
      return fs.statSync(path.join(extractPath, item)).isDirectory();
    });

    if (folders.length === 0) {
      return res.status(400).json({ message: "No folders found in zip" });
    }

    log(`Found ${folders.length} folders`);

    // Start transaction
    transaction = await sequelize.transaction();

    // Get or create kategori tematik
    let kategoriTematik = await KategoriTematik.findOne({
      where: { name: "Multi-tematik" },
      transaction
    });

    if (!kategoriTematik) {
      kategoriTematik = await KategoriTematik.create({
        uuid: uuidv4(),
        name: "Multi-tematik"
      }, { transaction });
      log(`Created kategori tematik: ${kategoriTematik.id}`);
    }

    // Find user yang mengupload
    const waliDataUser = await User.findOne({
      where: { uuid: userUuid },
      transaction
    });

    if (!waliDataUser) {
      throw new Error("User not found");
    }

    const results = { produsenList: [], tematikList: [], dataList: [], errors: [] };

    // Process each folder
    for (const folderName of folders) {
      try {
        log(`Processing folder: ${folderName}`);
        
        const folderPath = path.join(extractPath, folderName);
        
        // Create produsen
        const produsen = await Produsen.create({
          uuid: uuidv4(),
          name: folderName,
          akronim: folderName.toUpperCase(),
          kategoriTematikId: kategoriTematik.id
        }, { transaction });

        results.produsenList.push(produsen);
        log(`Created produsen: ${produsen.name}`);

        // Find zip files
        const zipFiles = fs.readdirSync(folderPath).filter(file => 
          file.toLowerCase().endsWith('.zip')
        );

        log(`Found ${zipFiles.length} zip files in ${folderName}`);

        // Process each zip file
        for (const zipFileName of zipFiles) {
          try {
            const zipFilePath = path.join(folderPath, zipFileName);
            const zipBaseName = path.parse(zipFileName).name;

            // Validate shapefile
            const fileBaseName = await validateShapefileZip(zipFilePath);
            await checkTableExists(fileBaseName);

            const sldExists = await checkSLDExistsInGeoserver(zipFilePath, fileBaseName);
            if (sldExists) {
              results.errors.push({ file: zipFileName, error: "SLD already exists" });
              continue;
            }

            // Create tematik
            const tematik = await Tematik.create({
              uuid: uuidv4(),
              name: zipBaseName,
              is_series: false,
              produsenId: produsen.id
            }, { transaction });

            results.tematikList.push(tematik);

            // Copy zip file
            const targetZipPath = path.join(uploadDir, `${uuidv4()}_${zipFileName}`);
            fs.copyFileSync(zipFilePath, targetZipPath);
            processedFiles.push(targetZipPath);

            
            // Create dummy files
            const dummyPdfName = `${folderName}_${zipBaseName}.pdf`;
            const dummyMetadataName = `${folderName}_${zipBaseName}_metadata.xml`;
            const dummyPdfPath = path.join(uploadDir, dummyPdfName);
            const dummyMetadataPath = path.join(uploadDir, dummyMetadataName);

            // Metadata content variables (easy to modify)
            const metadataContent = {
              title: zipBaseName,
              description: `Data ${zipBaseName} dari ${folderName}`,
              source: folderName,
              createdAt: new Date().toISOString()
            };

            // PDF content variables (easy to modify)
            const pdfContent = {
              title: zipBaseName,
              description: `Data ${zipBaseName} dari ${folderName}`,
              source: folderName,
              createdAt: new Date().toISOString()
            };

            // Create simple PDF with basic structure
            const pdfText = `Title: ${pdfContent.title}
Description: ${pdfContent.description}
Source: ${pdfContent.source}
Created At: ${pdfContent.createdAt}`;

            // Generate minimal valid PDF
            const pdfHeader = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
/Resources <<
/Font <<
/F1 5 0 R
>>
>>
>>
endobj

4 0 obj
<<
/Length ${pdfText.length + 100}
>>
stream
BT
/F1 12 Tf
50 700 Td
(${pdfContent.title}) Tj
0 -20 Td
(Description: ${pdfContent.description}) Tj
0 -20 Td
(Source: ${pdfContent.source}) Tj
0 -20 Td
(Created: ${pdfContent.createdAt}) Tj
ET
endstream
endobj

5 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000079 00000 n 
0000000136 00000 n 
0000000284 00000 n 
0000000456 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
553
%%EOF`;

            fs.writeFileSync(dummyPdfPath, pdfHeader);

            // Read template XML and replace placeholders
            const templateXmlPath = path.join(__basedir, "/app/resources/static/assets/migrasi/metadata_acuan.xml");
            let xmlContent = '';
            
            if (fs.existsSync(templateXmlPath)) {
              xmlContent = fs.readFileSync(templateXmlPath, 'utf8');
              // Replace placeholders with actual values
              xmlContent = xmlContent
                .replace(/{{title}}/g, metadataContent.title)
                .replace(/{{description}}/g, metadataContent.description)
                .replace(/{{source}}/g, metadataContent.source)
                .replace(/{{createdAt}}/g, metadataContent.createdAt);
            } else {
              // Fallback XML if template doesn't exist
              xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<metadata>
  <title>${metadataContent.title}</title>
  <description>${metadataContent.description}</description>
  <source>${metadataContent.source}</source>
  <createdAt>${metadataContent.createdAt}</createdAt>
</metadata>`;
              log(`Template XML not found at ${templateXmlPath}, using fallback`, 'WARN');
            }

            fs.writeFileSync(dummyMetadataPath, xmlContent);
            processedFiles.push(dummyPdfPath, dummyMetadataPath);

            // Create data produsen
            const dataProdusen = await DataProdusen.create({
              uuid: uuidv4(),
              deskripsi: zipBaseName,
              pdfname: dummyPdfName,
              metadatafilename: dummyMetadataName,
              filename: path.basename(targetZipPath),
              tematikId: tematik.id,
              userId: waliDataUser.id
            }, { transaction });

            // Copy to produsen directory
            fs.copyFileSync(targetZipPath, path.join(produsenDir, dataProdusen.filename));
            fs.copyFileSync(dummyPdfPath, path.join(produsenDir, dataProdusen.pdfname));
            fs.copyFileSync(dummyMetadataPath, path.join(produsenDir, dataProdusen.metadatafilename));

            // Create data pemeriksaan
            const dataPemeriksaan = await DataPemeriksaan.create({
              uuid: uuidv4(),
              kategori: "publikasi",
              indikator: {
                "KUGI": "DG/IG sesuai Katalog Unsur",
                "Metadata": "Metadata sudah berisi informasi kualitas",
                "Standar_Data": "DG/IG disusun menggunakan pedoman yang mematuhi standar"
              },
              userId: waliDataUser.id,
              filename: `pemeriksaan_${uuidv4()}.pdf`,
              statusPemeriksaanId: 3,
              need_reupload: false,
              dataProdusenId: dataProdusen.id
            }, { transaction });

            // Copy to pemeriksaan directory
            fs.copyFileSync(targetZipPath, path.join(pemeriksaanDir, dataProdusen.filename));
            fs.copyFileSync(dummyPdfPath, path.join(pemeriksaanDir, dataProdusen.pdfname));
            fs.copyFileSync(dummyMetadataPath, path.join(pemeriksaanDir, dataProdusen.metadatafilename));

            // Create data publikasi
            const dataPublikasi = await DataPublikasi.create({
              uuid: uuidv4(),
              deskripsi: dataProdusen.deskripsi,
              filename: dataProdusen.filename,
              pdfname: dataProdusen.pdfname,
              metadatafilename: dataProdusen.metadatafilename,
              dataPemeriksaanId: dataPemeriksaan.id,
              tematikId: dataProdusen.tematikId
            }, { transaction });

            // Copy to publikasi directory
            fs.copyFileSync(targetZipPath, path.join(publikasiDir, dataProdusen.filename));
            fs.copyFileSync(dummyPdfPath, path.join(publikasiDir, dataProdusen.pdfname));
            fs.copyFileSync(dummyMetadataPath, path.join(publikasiDir, dataProdusen.metadatafilename));

            // Create notification
            await Notifikasi.create({
              uuid: uuidv4(),
              waktuKirim: new Date(),
              subjek: `Data ${dataProdusen.deskripsi} Sudah Lolos Pemeriksaan (Migrasi)`,
              pesan: `Data Anda sudah lolos pemeriksaan melalui proses migrasi otomatis.`,
              sudahBaca: false,
              userId: waliDataUser.id
            }, { transaction });

            results.dataList.push({
              dataProdusen,
              dataPemeriksaan,
              dataPublikasi,
              tematik: tematik.name,
              produsen: produsen.name
            });

            stats.processed++;
            log(`Successfully processed: ${zipFileName}`);

          } catch (zipError) {
            log(`Error processing ${zipFileName}: ${zipError.message}`, 'ERROR');
            results.errors.push({ file: zipFileName, error: zipError.message });
            stats.errors++;
          }
        }

      } catch (folderError) {
        log(`Error processing folder ${folderName}: ${folderError.message}`, 'ERROR');
        results.errors.push({ folder: folderName, error: folderError.message });
      }
    }

    // Commit transaction
    await transaction.commit();
    transaction = null;

    // Cleanup
    fs.rmSync(extractPath, { recursive: true, force: true });
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    log('Migration completed successfully');

    res.status(200).json({
      message: "Migration completed successfully",
      summary: {
        totalFolders: folders.length,
        processed: stats.processed,
        errors: stats.errors,
        totalRecords: results.dataList.length
      },
      data: results
    });

  } catch (error) {
    log(`Migration failed: ${error.message}`, 'ERROR');

    // Rollback transaction
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        log(`Rollback failed: ${rollbackError.message}`, 'ERROR');
      }
    }

    // Cleanup processed files
    processedFiles.forEach(filePath => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (cleanupError) {
        log(`Cleanup failed for ${filePath}: ${cleanupError.message}`, 'ERROR');
      }
    });

    res.status(500).json({
      message: `Migration failed: ${error.message}`,
      processed: stats.processed,
      errors: stats.errors
    });
  }
};