import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  AlertTitle,
  LinearProgress,
  Chip,
  Grid,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Collapse,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  CloudUpload as CloudUploadIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  ExpandLess,
  ExpandMore,
  Folder as FolderIcon,
  Public as PublicIcon,
  Refresh as RefreshIcon,
  BugReport as BugReportIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import migrasiService from "src/services/migrasi.service";

const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  height: 1,
  overflow: "hidden",
  position: "absolute",
  bottom: 0,
  left: 0,
  whiteSpace: "nowrap",
  width: 1,
});

const UploadBox = styled(Box)(({ theme, isDragOver }) => ({
  border: `2px dashed ${isDragOver ? theme.palette.primary.main : theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1),
  padding: theme.spacing(4),
  textAlign: "center",
  cursor: "pointer",
  transition: "all 0.3s ease",
  backgroundColor: isDragOver ? theme.palette.primary.light + "20" : "transparent",
  "&:hover": {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.primary.light + "10",
  },
}));

const MigrasiUpload = () => {
  const { user: currentUser } = useSelector((state) => state.auth);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showDebugDialog, setShowDebugDialog] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    produsen: true,
    tematik: false,
    data: false,
    errors: false,
  });

  const handleFileChange = (event) => {
    console.log("File input change event triggered");
    const selectedFile = event.target.files[0];
    
    if (!selectedFile) {
      console.log("No file selected");
      return;
    }

    console.log("Selected file:", {
      name: selectedFile.name,
      size: selectedFile.size,
      type: selectedFile.type,
      lastModified: selectedFile.lastModified
    });

    if (selectedFile.name.toLowerCase().endsWith('.zip')) {
      setFile(selectedFile);
      setError(null);
      setResult(null);
      setDebugInfo(null);
      console.log("File accepted:", selectedFile.name);
    } else {
      const errorMsg = "Harap pilih file ZIP yang valid!";
      console.error(errorMsg, "File type:", selectedFile.type);
      setError(errorMsg);
      setFile(null);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragOver(false);
    
    console.log("File drop event triggered");
    const droppedFile = event.dataTransfer.files[0];
    
    if (!droppedFile) {
      console.log("No file dropped");
      return;
    }

    console.log("Dropped file:", {
      name: droppedFile.name,
      size: droppedFile.size,
      type: droppedFile.type
    });

    if (droppedFile.name.toLowerCase().endsWith('.zip')) {
      setFile(droppedFile);
      setError(null);
      setResult(null);
      setDebugInfo(null);
      console.log("Dropped file accepted:", droppedFile.name);
    } else {
      const errorMsg = "Harap pilih file ZIP yang valid!";
      console.error(errorMsg);
      setError(errorMsg);
    }
  };

  const handleSubmit = async () => {
    console.log("=== STARTING MIGRASI UPLOAD ===");
    
    if (!file) {
      const errorMsg = "Harap pilih file ZIP terlebih dahulu!";
      console.error(errorMsg);
      setError(errorMsg);
      return;
    }

    // Validate file size (500MB limit)
    const maxSize = 500 * 1024 * 1024; // 500MB
    if (file.size > maxSize) {
      const errorMsg = `File terlalu besar (${formatFileSize(file.size)}). Maksimal 500MB.`;
      console.error(errorMsg);
      setError(errorMsg);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setDebugInfo(null);
    setUploadProgress(0);

    const startTime = Date.now();

    try {
      console.log("Calling migrasiService.uploadMigrasi with user:", currentUser);
      
      const response = await migrasiService.uploadMigrasi(file, currentUser, (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        console.log(`Upload progress: ${percentCompleted}% (${progressEvent.loaded}/${progressEvent.total} bytes)`);
        setUploadProgress(percentCompleted);
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      console.log("Upload successful!");
      console.log("Duration:", duration, "ms");
      console.log("Response:", response.data);

      setResult(response.data);
      setFile(null);
      setUploadProgress(100);
      
      // Reset file input
      const fileInput = document.getElementById('file-input');
      if (fileInput) fileInput.value = '';

      // Auto expand errors section if there are errors
      if (response.data?.data?.errors?.length > 0) {
        setExpandedSections(prev => ({
          ...prev,
          errors: true
        }));
      }

      // Save debug info for successful upload
      setDebugInfo({
        success: true,
        duration: duration,
        fileSize: file.size,
        fileName: file.name,
        responseStatus: response.status,
        responseData: response.data,
        user: currentUser.username
      });

    } catch (err) {
      const endTime = Date.now();
      const duration = endTime - startTime;

      console.error("=== UPLOAD FAILED ===");
      console.error("Duration before error:", duration, "ms");
      console.error("Full error object:", err);

      // Comprehensive error analysis
      let errorMessage = "Terjadi kesalahan saat memproses file.";
      let errorDetails = {};

      if (err.response) {
        // Server responded with error status
        console.error("Server error response:");
        console.error("- Status:", err.response.status);
        console.error("- Status text:", err.response.statusText);
        console.error("- Data:", err.response.data);
        
        errorDetails = {
          type: "server_error",
          status: err.response.status,
          statusText: err.response.statusText,
          serverMessage: err.response.data?.message || null,
          serverData: err.response.data,
          headers: err.response.headers,
          user: currentUser.username
        };

        // Specific error messages based on status code
        switch (err.response.status) {
          case 400:
            errorMessage = err.response.data?.message || 
              "File tidak valid atau format tidak sesuai. Pastikan file ZIP berisi folder dengan shapefile.";
            break;
          case 413:
            errorMessage = "File terlalu besar. Maksimal ukuran file adalah 500MB.";
            break;
          case 415:
            errorMessage = "Tipe file tidak didukung. Harap upload file ZIP.";
            break;
          case 500:
            errorMessage = "Terjadi kesalahan pada server. Silakan coba lagi nanti.";
            break;
          case 503:
            errorMessage = "Server sedang tidak tersedia. Silakan coba lagi nanti.";
            break;
          default:
            errorMessage = `Server error (${err.response.status}): ${err.response.data?.message || 'Unknown error'}`;
        }
      } else if (err.request) {
        // Request made but no response received
        console.error("Network error - no response received");
        console.error("Request:", err.request);
        
        errorDetails = {
          type: "network_error",
          message: "Tidak dapat terhubung ke server",
          request: err.request,
          user: currentUser.username
        };
        
        errorMessage = "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
      } else {
        // Something else happened in setting up the request
        console.error("Request setup error:", err.message);
        
        errorDetails = {
          type: "request_error",
          message: err.message,
          user: currentUser.username
        };
        
        errorMessage = `Error: ${err.message}`;
      }

      setError(errorMessage);
      setUploadProgress(0);

      // Save debug info for failed upload
      setDebugInfo({
        success: false,
        duration: duration,
        fileSize: file ? file.size : null,
        fileName: file ? file.name : null,
        error: err.message,
        errorDetails: errorDetails,
        timestamp: new Date().toISOString(),
        user: currentUser.username
      });

    } finally {
      setLoading(false);
      console.log("=== UPLOAD PROCESS ENDED ===");
    }
  };

  const handleReset = () => {
    console.log("Resetting form");
    setFile(null);
    setResult(null);
    setError(null);
    setDebugInfo(null);
    setUploadProgress(0);
    setExpandedSections({
      produsen: true,
      tematik: false,
      data: false,
      errors: false,
    });
    
    // Reset file input
    const fileInput = document.getElementById('file-input');
    if (fileInput) fileInput.value = '';
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleShowDebugInfo = () => {
    setShowDebugDialog(true);
  };

  const handleCloseDebugDialog = () => {
    setShowDebugDialog(false);
  };

  return (
    <>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h5">
                  Migrasi Data
                </Typography>
                {debugInfo && (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<BugReportIcon />}
                    onClick={handleShowDebugInfo}
                  >
                    Debug Info
                  </Button>
                )}
              </Box>
              
              <Typography variant="body2" color="textSecondary" paragraph>
                Upload file ZIP yang berisi folder-folder dengan file shapefile untuk migrasi otomatis ke sistem.
              </Typography>

              {/* File size warning */}
              <Alert severity="info" sx={{ mb: 3 }}>
                <AlertTitle>Persyaratan File</AlertTitle>
                • File harus berformat ZIP<br/>
                • Maksimal ukuran file: 500MB<br/>
                • Struktur: ZIP → Folder (DISTARU, DISNAKER, dll) → File ZIP Shapefile<br/>
                • Proses upload dapat memakan waktu beberapa menit untuk file besar
              </Alert>

              {/* Upload Area */}
              <UploadBox
                isDragOver={isDragOver}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !loading && document.getElementById('file-input').click()}
                sx={{ 
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1 
                }}
              >
                <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  {file ? (
                    <>
                      {file.name}
                      <br />
                      <Typography variant="caption" color="textSecondary">
                        {formatFileSize(file.size)}
                      </Typography>
                    </>
                  ) : (
                    "Klik atau drag & drop file ZIP di sini"
                  )}
                </Typography>
                {!file && (
                  <Typography variant="body2" color="textSecondary">
                    File yang didukung: .zip (maksimal 500MB)
                  </Typography>
                )}
                
                <VisuallyHiddenInput
                  id="file-input"
                  type="file"
                  accept=".zip"
                  onChange={handleFileChange}
                  disabled={loading}
                />
              </UploadBox>

              {/* Action Buttons */}
              <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={!file || loading}
                  startIcon={<CloudUploadIcon />}
                  size="large"
                >
                  {loading ? "Memproses..." : "Mulai Migrasi"}
                </Button>
                
                {(file || result || error) && (
                  <Button
                    variant="outlined"
                    onClick={handleReset}
                    disabled={loading}
                    startIcon={<RefreshIcon />}
                  >
                    Reset
                  </Button>
                )}
              </Box>

              {/* Progress Bar */}
              {loading && (
                <Box sx={{ mt: 2 }}>
                  <LinearProgress 
                    variant="determinate" 
                    value={uploadProgress} 
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                  <Typography variant="caption" display="block" textAlign="center" sx={{ mt: 1 }}>
                    {uploadProgress < 100 ? 
                      `Uploading... ${uploadProgress}%` : 
                      "Memproses migrasi data, mohon tunggu..."
                    }
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Error Alert */}
        {error && (
          <Grid item xs={12}>
            <Alert severity="error">
              <AlertTitle>Error</AlertTitle>
              {error}
              {debugInfo && debugInfo.errorDetails && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" display="block">
                    Error Type: {debugInfo.errorDetails.type}
                  </Typography>
                  {debugInfo.errorDetails.status && (
                    <Typography variant="caption" display="block">
                      Status Code: {debugInfo.errorDetails.status}
                    </Typography>
                  )}
                </Box>
              )}
            </Alert>
          </Grid>
        )}

        {/* Success Result - keeping the existing success display code */}
        {result && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Alert severity="success" sx={{ mb: 3 }}>
                  <AlertTitle>Migrasi Berhasil!</AlertTitle>
                  {result.message}
                </Alert>

                {/* Summary Statistics */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="primary">
                        {result.summary?.totalFolders || 0}
                      </Typography>
                      <Typography variant="caption">Folder</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main">
                        {result.data?.produsenList?.length || 0}
                      </Typography>
                      <Typography variant="caption">Produsen</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main">
                        {result.data?.tematikList?.length || 0}
                      </Typography>
                      <Typography variant="caption">Tematik</Typography>
                    </Paper>
                  </Grid>
                  {/* <Grid item xs={6} sm={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main">
                        {result.summary?.totalDataProdusen || 0}
                      </Typography>
                      <Typography variant="caption">Data Dipublikasi</Typography>
                    </Paper>
                  </Grid> */}
                </Grid>

                {/* Detailed Results */}
                <List>
                  {/* Produsen Section */}
                  <ListItem button onClick={() => toggleSection('produsen')}>
                    <ListItemIcon>
                      <FolderIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={`Produsen yang Dibuat (${result.data?.produsenList?.length || 0})`}
                    />
                    {expandedSections.produsen ? <ExpandLess /> : <ExpandMore />}
                  </ListItem>
                  <Collapse in={expandedSections.produsen}>
                    <Box sx={{ pl: 4, pr: 2 }}>
                      {result.data?.produsenList?.map((item, index) => (
                        <Chip
                          key={index}
                          label={`${item.name} (${item.akronim})`}
                          variant="outlined"
                          size="small"
                          sx={{ mr: 1, mb: 1 }}
                        />
                      ))}
                    </Box>
                  </Collapse>

                  <Divider />

                  {/* Tematik Section */}
                  <ListItem button onClick={() => toggleSection('tematik')}>
                    <ListItemIcon>
                      <InfoIcon color="info" />
                    </ListItemIcon>
                    <ListItemText
                      primary={`Tematik yang Dibuat (${result.data?.tematikList?.length || 0})`}
                    />
                    {expandedSections.tematik ? <ExpandLess /> : <ExpandMore />}
                  </ListItem>
                  <Collapse in={expandedSections.tematik}>
                    <Box sx={{ pl: 4, pr: 2 }}>
                      {result.data?.tematikList?.map((item, index) => (
                        <Box key={index} sx={{ mb: 1 }}>
                          <Typography variant="body2">
                            <strong>{item.name}</strong> - {item.produsen}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Collapse>

                  <Divider />

                  {/* Data Publikasi Section */}
                  {/* <ListItem button onClick={() => toggleSection('data')}>
                    <ListItemIcon>
                      <PublicIcon color="success" />
                    </ListItemIcon>
                    <ListItemText
                      primary={`Data yang Dipublikasi (${result.data?.dataProdusenList?.length || 0})`}
                    />
                    {expandedSections.data ? <ExpandLess /> : <ExpandMore />}
                  </ListItem> */}
                  <Collapse in={expandedSections.data}>
                    <Box sx={{ pl: 4, pr: 2 }}>
                      {result.data?.dataProdusenList?.map((item, index) => (
                        <Box key={index} sx={{ mb: 2 }}>
                          <Typography variant="body2">
                            <strong>{item.deskripsi}</strong>
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {item.produsen} - {item.tematik}
                          </Typography>
                          <Chip 
                            label={item.statusPemeriksaan} 
                            color="success" 
                            size="small" 
                            sx={{ ml: 1 }}
                          />
                        </Box>
                      ))}
                    </Box>
                  </Collapse>

                  {/* Errors Section (if any) */}
                  {result.data?.errors?.length > 0 && (
                    <>
                      <Divider />
                      <ListItem button onClick={() => toggleSection('errors')}>
                        <ListItemIcon>
                          <ErrorIcon color="error" />
                        </ListItemIcon>
                        <ListItemText
                          primary={`Error yang Terjadi (${result.data.errors.length})`}
                        />
                        {expandedSections.errors ? <ExpandLess /> : <ExpandMore />}
                      </ListItem>
                      <Collapse in={expandedSections.errors}>
                        <Box sx={{ pl: 4, pr: 2 }}>
                          {result.data.errors.map((errorItem, index) => (
                            <Alert severity="warning" sx={{ mb: 1 }} key={index}>
                              <Typography variant="body2">
                                <strong>File:</strong> {errorItem.file || 'N/A'} 
                                {errorItem.folder && ` (Folder: ${errorItem.folder})`}
                              </Typography>
                              <Typography variant="caption">
                                {errorItem.error}
                              </Typography>
                            </Alert>
                          ))}
                        </Box>
                      </Collapse>
                    </>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Debug Info Dialog */}
      <Dialog open={showDebugDialog} onClose={handleCloseDebugDialog} maxWidth="md" fullWidth>
        <DialogTitle>Debug Information</DialogTitle>
        <DialogContent>
          {debugInfo && (
            <Box>
              <Typography variant="h6" gutterBottom>
                General Info
              </Typography>
              <Typography variant="body2" component="pre" sx={{ mb: 2 }}>
                {JSON.stringify({
                  success: debugInfo.success,
                  duration: debugInfo.duration + 'ms',
                  fileName: debugInfo.fileName,
                  fileSize: debugInfo.fileSize ? formatFileSize(debugInfo.fileSize) : null,
                  timestamp: debugInfo.timestamp
                }, null, 2)}
              </Typography>

              {!debugInfo.success && debugInfo.errorDetails && (
                <>
                  <Typography variant="h6" gutterBottom>
                    Error Details
                  </Typography>
                  <Typography variant="body2" component="pre" sx={{ mb: 2, backgroundColor: '#f5f5f5', p: 2, borderRadius: 1 }}>
                    {JSON.stringify(debugInfo.errorDetails, null, 2)}
                  </Typography>
                </>
              )}

              {debugInfo.success && debugInfo.responseData && (
                <>
                  <Typography variant="h6" gutterBottom>
                    Response Summary
                  </Typography>
                  <Typography variant="body2" component="pre" sx={{ backgroundColor: '#f5f5f5', p: 2, borderRadius: 1 }}>
                    {JSON.stringify(debugInfo.responseData.summary, null, 2)}
                  </Typography>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDebugDialog}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default MigrasiUpload;