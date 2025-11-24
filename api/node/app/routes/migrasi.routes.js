const { authJwt } = require("../middleware");
const uploadMigrasi = require("../middleware/uploadMigrasi");
const controller = require("../controllers/migrasi.controller");
const base = "/api/migrasi/";

module.exports = function(app) {
  app.use(function(req, res, next) {
    res.header(
      "Access-Control-Allow-Headers",
      "x-access-token, Origin, Content-Type, Accept"
    );
    next();
  });


  app.post(base, [authJwt.verifyToken, authJwt.isWalidataOrAdmin, uploadMigrasi], controller.migrasiLengkap);
};