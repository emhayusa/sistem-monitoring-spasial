
const db = require("../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const uploadProdusen = require("../middleware/uploadProdusen");
const uploadMetadata = require("../middleware/uploadMetadata");

const fs = require("fs");

const {
  validateShapefileZip,
  checkTableExists,
  getTableNameFromFile,
  validateFileName,
  validateZipFileName,
  validateShapefileInZip
} = require("../utils/shapefile_to_postgis");

const { checkSLDExistsInGeoserver } = require("../utils/sld_to_geoserver");

const User = db.user;
const Lokasi = db.lokasi;
const BukuTamu = db.bukutamu;
const Tematik = db.tematik;
const Produsen = db.produsen;

const dataProdusen = db.dataProdusen;
const dataPerbaikanProdusen = db.dataPerbaikanProdusen;
const dataPemeriksaan = db.dataPemeriksaan;

const sequelize = db.sequelize;

exports.create = async (req, res) => {
  let transaction;

  try {
    await uploadProdusen(req, res);
    
    if (req.files == undefined) {
      return res.status(400).send({ message: "Please upload a file!" });
    }

    console.log("test");
    console.log(req.body.data);
    var objectValue = JSON.parse(req.body.data);

    if (!objectValue.deskripsi && !objectValue.user && !objectValue.tematik) {
      return res.status(400).send({
        message: "Content can not be empty!",
      });
    }

    // ================= VALIDASI SEBELUM MEMBUKA TRANSAKSI ===================
    const zipFilePath = req.files[2].path;
    let tableName;
    
    try {
      // Validasi nama file ZIP dan shapefile di dalamnya
      console.log("🔍 Validating file names...");
      tableName = await getTableNameFromFile(zipFilePath);
      console.log(`✅ File name validation passed. Table name: ${tableName}`);

      // Cek apakah tabel sudah ada di database
      console.log("🔍 Checking if table exists...");
      await checkTableExists(tableName);
      console.log("✅ Table does not exist, safe to proceed");

      // Validasi shapefile (geometry check)
      await validateShapefileZip(zipFilePath);
      console.log("✅ Shapefile validation passed");

      // Cek apakah SLD sudah ada di GeoServer
      console.log("🔍 Checking SLD in GeoServer...");
      const sldExists = await checkSLDExistsInGeoserver(zipFilePath, tableName);
      console.log(`SLD check result: ${sldExists ? 'SLD already exists in GeoServer' : 'SLD does not exist in GeoServer'}`);

      if (sldExists) {
        return res.status(400).send({
          message: `SLD file for layer '${tableName}' already exists in GeoServer. Please rename your SLD file.`
        });
      }
      console.log("✅ SLD validation passed");

    } catch (validationError) {
      console.error("❌ Validation failed:", validationError.message);
      return res.status(400).send({
        message: validationError.message
      });
    }

    console.log("✅ All validations passed, starting database transaction...");

    // ================= MEMULAI DATABASE TRANSACTION ==========================
    transaction = await sequelize.transaction();

    let user = await User.findOne({
      where: { uuid: objectValue.user.uuid },
      transaction
    });

    if (!user) {
      await transaction.rollback();
      return res.status(404).send({
        message: "User not found"
      });
    }

    let tematik = await Tematik.findOne({
      where: { uuid: objectValue.tematik.uuid },
      transaction
    });

    if (!tematik) {
      await transaction.rollback();
      return res.status(404).send({
        message: "Tematik not found"
      });
    }

    const data = {
      uuid: uuidv4(),
      deskripsi: objectValue.deskripsi,
      pdfname: req.files[0].filename,
      metadatafilename: req.files[1].filename,
      filename: req.files[2].filename,
      tematikId: tematik.id,
      userId: user.id,
    };

    const createdData = await dataProdusen.create(data, { transaction });
    console.log("📝 Data produsen created:", createdData.id);

    const periksa = {
      uuid: uuidv4(),
      statusPemeriksaanId: 1,
      dataProdusenId: createdData.id,
    };

    const createdPeriksa = await dataPemeriksaan.create(periksa, { transaction });
    console.log("📝 Data pemeriksaan created:", createdPeriksa.id);

    const finalData = await dataProdusen.findByPk(createdData.id, {
      include: [
        { model: User, as: "user", attributes: ["id", "username"] },
        {
          model: Tematik,
          as: "tematik",
          include: [
            {
              model: Produsen,
              as: "produsen",
              attributes: ["id", "name"],
            },
          ],
          attributes: ["id", "name", "is_series"],
        },
      ],
      attributes: [
        "id",
        "uuid",
        "deskripsi",
        "pdfname",
        "filename",
        "metadatafilename",
        "createdAt",
      ],
      transaction
    });

    // Commit transaction hanya jika semua berhasil
    await transaction.commit();
    transaction = null; // Set null setelah commit
    console.log("✅ Transaction committed successfully");

    res.send(finalData);

  } catch (err) {
    console.error("❌ Error dalam proses create:", err);
    
    // Rollback transaction jika masih ada
    if (transaction) {
      try {
        await transaction.rollback();
        console.log("🔄 Transaction berhasil di-rollback");
      } catch (rollbackError) {
        console.error("❌ Error saat rollback transaction:", rollbackError);
      }
    }

    res.status(500).send({
      message: `Could not upload the file: ${err.message || err}`,
    });
  }
};

exports.findLokasiById = (id) => {
  return BukuTamu.findByPk(id, {
    include: [{ model: Kategori, as: "kategori", attributes: ["id", "name"] }],
    attributes: [
      "id",
      "lokasiName",
      "address",
      "radius",
      "latitude",
      "longitude",
      "createdAt",
    ],
  })
    .then((lokasi) => {
      return lokasi;
    })
    .catch((err) => {
      console.log(">> Error while finding lokasi: ", err);
    });
};

exports.viewPhotoByUUID = (req, res) => {
  //console.log(req);
  const { uuid } = req.params;
  console.log(uuid);
  return BukuTamu.findAll(
    { where: { uuid: uuid } },
    {
      attributes: ["uuid", "foto"],
    }
  )
    .then((data) => {
      const image = data[0];
      const imageBuffer = image.foto;
      const imageName = image.uuid;
      console.log(uuid);
      res.set("Content-Type", "image/jpeg");
      res.set("Content-Disposition", `inline; filename="${imageName}"`);
      res.send(imageBuffer);
    })
    .catch((err) => {
      console.log(">> Error while finding Working: ", err);
    });
};

exports.findAll = async (req, res) => {
  const { page = 0, size = 10, keyword = "" } = req.query;

  try {
    let whereCondition = {};

    if (keyword && keyword.trim() !== "") {
      whereCondition = {
        [Op.or]: [
          { deskripsi: { [Op.iLike]: `%${keyword}%` } },
          { '$tematik.name$': { [Op.iLike]: `%${keyword}%` } }
        ]
      };
    }

    const { count, rows } = await dataProdusen.findAndCountAll({
      where: whereCondition,
      include: [
        { model: User, as: "user", attributes: ["id", "username"] },
        {
          model: Tematik,
          as: "tematik",
          include: [
            { model: Produsen, as: "produsen", attributes: ["id", "name"] }
          ],
          attributes: ["id", "name", "is_series"]
        }
      ],
      attributes: [
        "id", "uuid", "deskripsi", "pdfname", "filename",
        "metadatafilename", "createdAt"
      ],
      limit: parseInt(size),
      offset: parseInt(page) * parseInt(size),
      order: [["createdAt", "DESC"]]
    });

    return res.send({
      records: rows,
      totalItems: count,
      totalPages: Math.ceil(count / parseInt(size)),
      currentPage: parseInt(page)
    });

  } catch (err) {
    console.error("Error in findAll:", err);
    res.status(500).send({ message: err.message || "Internal server error." });
  }
};

exports.findAllProdusenUser = async (req, res) => {
  const uuid = req.params.uuid;
  const { page = 0, size = 10, keyword = "" } = req.query;

  console.log(`Called findAllProdusenUser with uuid: ${uuid}`);

  try {
    const us = await User.findOne({ where: { uuid: uuid } });

    if (!us) {
      console.log(`User with uuid ${uuid} not found.`);
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    console.log(`User found: id=${us.id}, username=${us.username}`);

    const user_bpkh = await us.getProdusens();
    console.log("Associated Produsens:", user_bpkh.map(p => ({ id: p.id, name: p.name })));

    if (!user_bpkh || user_bpkh.length === 0) {
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    const produsen = await Produsen.findByPk(user_bpkh[0].id);

    if (!produsen) {
      console.log(`Produsen with ID ${user_bpkh[0].id} not found.`);
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    const tema = await Tematik.findAll({ where: { produsenId: produsen.id } });
    const tematiks = tema.map(t => t.id);

    if (tematiks.length === 0) {
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    let whereCondition = {
      tematikId: {
        [Op.or]: tematiks,
      }
    };

    if (keyword && keyword.trim() !== "") {
      whereCondition = {
        ...whereCondition,
        [Op.or]: [
          { deskripsi: { [Op.iLike]: `%${keyword}%` } },
          { '$tematik.name$': { [Op.iLike]: `%${keyword}%` } }
        ]
      };
    }

    const { count, rows } = await dataProdusen.findAndCountAll({
      where: whereCondition,
      include: [
        { model: User, as: "user", attributes: ["id", "username"] },
        {
          model: Tematik,
          as: "tematik",
          include: [
            { model: Produsen, as: "produsen", attributes: ["id", "name"] }
          ],
          attributes: ["id", "name", "is_series"]
        }
      ],
      attributes: [
        "id", "uuid", "deskripsi", "pdfname", "filename",
        "metadatafilename", "createdAt"
      ],
      limit: parseInt(size),
      offset: parseInt(page) * parseInt(size),
      order: [["createdAt", "DESC"]]
    });

    return res.send({
      records: rows,
      totalItems: count,
      totalPages: Math.ceil(count / parseInt(size)),
      currentPage: parseInt(page)
    });

  } catch (err) {
    console.error("Error in findAllProdusenUser:", err);
    res.status(500).send({ message: err.message || "Internal server error." });
  }
};

exports.findAllProdusen = async (req, res) => {
  const uuid = req.params.uuid;
  const { page = 0, size = 10, keyword = "" } = req.query;

  try {
    const produsen = await Produsen.findOne({ where: { uuid: uuid } });

    if (!produsen) {
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    const tema = await Tematik.findAll({ where: { produsenId: produsen.id } });
    const tematiks = tema.map(t => t.id);

    if (tematiks.length === 0) {
      return res.send({
        records: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: parseInt(page)
      });
    }

    let whereCondition = {
      tematikId: {
        [Op.or]: tematiks,
      }
    };

    if (keyword && keyword.trim() !== "") {
      whereCondition = {
        ...whereCondition,
        [Op.or]: [
          { deskripsi: { [Op.iLike]: `%${keyword}%` } },
          { '$tematik.name$': { [Op.iLike]: `%${keyword}%` } }
        ]
      };
    }

    const { count, rows } = await dataProdusen.findAndCountAll({
      where: whereCondition,
      include: [
        { model: User, as: "user", attributes: ["id", "username"] },
        {
          model: Tematik,
          as: "tematik",
          include: [
            { model: Produsen, as: "produsen", attributes: ["id", "name"] }
          ],
          attributes: ["id", "name", "is_series"]
        }
      ],
      attributes: [
        "id", "uuid", "deskripsi", "pdfname", "filename",
        "metadatafilename", "createdAt"
      ],
      limit: parseInt(size),
      offset: parseInt(page) * parseInt(size),
      order: [["createdAt", "DESC"]]
    });

    return res.send({
      records: rows,
      totalItems: count,
      totalPages: Math.ceil(count / parseInt(size)),
      currentPage: parseInt(page)
    });

  } catch (err) {
    console.error("Error in findAllProdusen:", err);
    res.status(500).send({ message: err.message || "Internal server error." });
  }
};

exports.findAllLokasi = (req, res) => {
  const uuid = req.params.uuid;
  User.findOne({
    where: {
      uuid: uuid,
    },
  })
    .then(async (user) => {
      if (!user) {
        return res.status(404).send({ message: "User Not found." });
      }
      let produsen = await user.getProdusens();
      console.log(produsen.length);

      Tematik.findAll({
        where: {
          produsenId: produsen[0].id,
        },
        order: [["id", "ASC"]],
        attributes: ["id"],
      })
        .then((data) => {
          //console.log(data);
          //res.send(data);
          let tematiks = [];
          for (let i = 0; i < data.length; i++) {
            tematiks.push(data[i].id);
          }

          dataProdusen
            .findAll({
              where: {
                tematikId: {
                  [Op.or]: tematiks,
                },
              },
              order: [["id", "ASC"]],
              offset: 0,
              limit: 100,
              include: [
                { model: User, as: "user", attributes: ["id", "username"] },
                {
                  model: Tematik,
                  as: "tematik",
                  include: [
                    {
                      model: Produsen,
                      as: "produsen",
                      attributes: ["id", "name"],
                    },
                  ],
                  attributes: ["id", "name", "is_series"],
                },
              ],
              attributes: [
                "id",
                "uuid",
                "deskripsi",
                "pdfname",
                "filename",
                "metadatafilename",
                "createdAt",
              ],
            })
            .then((data) => {
              res.send(data);
            })
            .catch((err) => {
              res.status(500).send({
                message:
                  err.message ||
                  "Some error occurred while retrieving Buku Tamu.",
              });
            });
        })
        .catch((err) => {
          res.status(500).send({
            message:
              err.message || "Some error occurred while retrieving Tematik.",
          });
        });

      //user.getRoles().then(async (roles) => {
      //  for (let i = 0; i < roles.length; i++) {
      //    authorities.push("ROLE_" + roles[i].name.toUpperCase());
      //  }

      /*
      Role.findAll({
          where: {
            name: {
              [Op.or]: req.body.roles,
            },
          },
        }).then((roles) => {
          user.setRoles(roles).then(() => {
            res.send({ message: "User was registered successfully!" });
          });
        });
      */
    })
    .catch((err) => {
      res.status(500).send({ message: err.message });
    });
};

// Update a Kategori by the id in the request
exports.update = (req, res) => {
  const id = req.params.id;
  console.log(req.body);
  const lokasi = {
    lokasiName: req.body.lokasiName,
    address: req.body.address,
    radius: req.body.radius,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    kategoriId: req.body.kategori.id,
  };
  BukuTamu.update(lokasi, {
    where: { id: id },
  })
    .then((num) => {
      if (num == 1) {
        Lokasi.findByPk(id, {
          include: [
            { model: Kategori, as: "kategori", attributes: ["id", "name"] },
          ],
          attributes: [
            "id",
            "lokasiName",
            "address",
            "radius",
            "latitude",
            "longitude",
            "createdAt",
          ],
        })
          .then((lokasi) => {
            res.send(lokasi);
          })
          .catch((err) => {
            res.status(500).send({
              message:
                err.message || "Some error occurred while querying the Lokasi.",
            });
          });
        //res.send({
        //  message: "Lokasi was updated successfully.",
        //});
      } else {
        res.send({
          message: `Cannot update Lokasi with id=${id}. Maybe Lokasi was not found or req.body is empty!`,
        });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: "Error updating Lokasi with id=" + id,
      });
    });
};

// Delete a Kategori with the specified id in the request
exports.delete = async (req, res) => {
  const uuid = req.params.uuid;
  var daProd = await dataProdusen.findOne({
    where: { uuid: uuid },
  });

  dataPemeriksaan
    .destroy({
      where: { id: daProd.id },
    })
    .then((num) => {
      if (num == 1) {
        dataProdusen
          .destroy({
            where: { uuid: uuid },
          })
          .then((num) => {
            if (num == 1) {
              res.send({
                message: "Data Produsen was deleted successfully!",
              });
            } else {
              res.send({
                message: `Cannot delete Data Produsen with id=${uuid}. Maybe Data Produsen was not found!`,
              });
            }
          })
          .catch((err) => {
            res.status(500).send({
              message: "Could not delete Data Produsen with id=" + uuid,
            });
          });
      } else {
        res.send({
          message: `Cannot delete Data Produsen with id=${uuid}. Maybe Data Produsen was not found!`,
        });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: "Could not delete Data Pemeriksaan with uuid=" + uuid,
      });
    });
};

exports.downloadReferensi = async (req, res) => {
  try {
    const uuid = req.params.uuid;
    const data = await dataProdusen.findOne({
      where: {
        uuid: uuid,
      },
    });
    
    if (!data) {
      return res.status(404).send({
        message: "Data not found",
      });
    }
    
    const fileName = data.pdfname;
    const directoryPath = __basedir + "/app/resources/static/assets/produsen/";
    const filePath = directoryPath + fileName;
    
    // Check if file exists
    const fs = require('fs');
    if (!fs.existsSync(filePath)) {
      return res.status(404).send({
        message: "File not found",
      });
    }

    res.download(filePath, fileName, (err) => {
      if (err && !res.headersSent) {
        return res.status(500).send({
          message: "Could not download the file. " + err,
        });
      }
      // Don't send any response here, as the download response is already sent
    });
  } catch (error) {
    if (!res.headersSent) {
      return res.status(500).send({
        message: "Error processing download request: " + error.message,
      });
    }
  }
};

exports.downloadMetadata = async (req, res) => {
  try {
    const uuid = req.params.uuid;
    const data = await dataProdusen.findOne({
      where: {
        uuid: uuid,
      },
    });
    
    if (!data) {
      return res.status(404).send({
        message: "Data not found",
      });
    }
    
    const fileName = data.metadatafilename;
    const directoryPath = __basedir + "/app/resources/static/assets/produsen/";
    const filePath = directoryPath + fileName;
    
    // Check if file exists
    const fs = require('fs');
    if (!fs.existsSync(filePath)) {
      return res.status(404).send({
        message: "File not found",
      });
    }

    res.download(filePath, fileName, (err) => {
      if (err && !res.headersSent) {
        return res.status(500).send({
          message: "Could not download the file. " + err,
        });
      }
      // Don't send any response here, as the download response is already sent
    });
  } catch (error) {
    if (!res.headersSent) {
      return res.status(500).send({
        message: "Error processing download request: " + error.message,
      });
    }
  }
};

exports.downloadFile = async (req, res) => {
  try {
    const uuid = req.params.uuid;
    const data = await dataProdusen.findOne({
      where: {
        uuid: uuid,
      },
    });
    
    if (!data) {
      return res.status(404).send({
        message: "Data not found",
      });
    }
    
    const fileName = data.filename;
    const directoryPath = __basedir + "/app/resources/static/assets/produsen/";
    const filePath = directoryPath + fileName;
    
    // Check if file exists
    const fs = require('fs');
    if (!fs.existsSync(filePath)) {
      return res.status(404).send({
        message: "File not found",
      });
    }

    res.download(filePath, fileName, (err) => {
      if (err && !res.headersSent) {
        return res.status(500).send({
          message: "Could not download the file. " + err,
        });
      }
      // Don't send any response here, as the download response is already sent
    });
  } catch (error) {
    if (!res.headersSent) {
      return res.status(500).send({
        message: "Error processing download request: " + error.message,
      });
    }
  }
};
