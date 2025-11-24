import http from "./http-common";
import authHeaderFile from "./auth-headerFile";

const uploadMigrasi = (file, currentUser, onUploadProgress = null) => {
  //console.log("currentUser",currentUser)
  // Validation
  if (!file) {
    return Promise.reject(new Error("No file provided"));
  }

  if (!file.name.toLowerCase().endsWith('.zip')) {
    return Promise.reject(new Error("Only ZIP files are allowed"));
  }

  const maxSize = 500 * 1024 * 1024; // 500MB
  if (file.size > maxSize) {
    return Promise.reject(new Error("File too large (max 500MB)"));
  }

  // Prepare form data
  const formData = new FormData();
  formData.append("file", file);
  formData.append("currentUser", JSON.stringify(currentUser)); // Menambahkan currentUser ke formData

  // Request configuration
  const config = {
    headers: authHeaderFile(),
    timeout: 300000, // 5 minutes
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
  };

  if (onUploadProgress) {
    config.onUploadProgress = onUploadProgress;
  }

  return http.post("/migrasi", formData, config);
};

export default {
  uploadMigrasi,
};