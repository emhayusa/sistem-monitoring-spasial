module.exports = (sequelize, DataTypes) => {
  const dataPemeriksaan = sequelize.define("dataPemeriksaan", {
    uuid: {
      type: DataTypes.STRING,
    },
    kategori: {
      type: DataTypes.STRING,
    },
    indikator:{
      type: DataTypes.JSONB,
    },
    filename: {
      type: DataTypes.STRING,
    },
    need_reupload: {
      type: DataTypes.BOOLEAN,
    },
  });

  return dataPemeriksaan;
};
