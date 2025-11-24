const config = require("../config/api.config");
const axios = require("axios");

exports.forwardRequest = async (req, res) => {
  const id = req.query.layers;

  if (!id) {
    return res.status(400).send({
      message: "Cannot process request! Missing 'layers' parameter.",
    });
  }

  console.log("Fetching layer:", id);

  try {
    const url = `http://geoserver:8080/geoserver/wms/reflect?layers=${id}`;
    
    // Kirim permintaan ke GeoServer
    const response = await axios.get(url, {
      responseType: "stream", // Gunakan stream agar performa lebih baik
    });

    // Pastikan Content-Type diteruskan
    res.setHeader("Content-Type", response.headers["content-type"] || "image/png");
    res.setHeader("Cache-Control", "public, max-age=3600"); // Cache selama 1 jam

    // Pipe data dari GeoServer langsung ke response
    response.data.pipe(res);
  } catch (error) {
    console.error("Error fetching from GeoServer:", error.message);
    
    return res.status(500).send({
      message: "Failed to retrieve image from GeoServer.",
      error: error.message,
    });
  }
};

exports.forwardWFSRequest = async (req, res) => {
  const query = req.query;
  const params = new URLSearchParams(query).toString();

  try {
    const url = `http://geoserver:8080/geoserver/wfs?${params}`;
    const response = await axios({
      method: "get",
      url: url,
      responseType: "stream",
    });
    response.data.pipe(res);
  } catch (err) {
    console.error("WFS Forward Error:", err.message);
    return res.status(500).send({ message: "WFS Request failed", error: err.message });
  }
};
