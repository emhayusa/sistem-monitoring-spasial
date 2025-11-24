import { forwardRef, useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { retrieve } from "src/redux/actions/statusPemeriksaan";
import { create, update, remove } from "src/redux/actions/dataPemeriksaan";

import PropTypes from "prop-types";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  FormControl,
  InputLabel,
  Grid,
  Link,
  LinearProgress,
  MenuItem,
  Slide,
  Select,
  TextField,
  Typography,
  CircularProgress,
  Tooltip,
  IconButton,
} from "@mui/material";
import swal from "sweetalert";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import InfoIcon from "@mui/icons-material/Info";

import environment from "src/config/environment";

const Transition = forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

function KategoriDialog(props) {
  const { onClose, open, config } = props;
  const { user: currentUser } = useSelector((state) => state.auth);
  
  // Definisi opsi untuk setiap kriteria penilaian
  const standardDataOptions = [
    { value: "Belum tersedia standar/pedoman DG/IG", label: "Belum tersedia standar/pedoman DG/IG" },
    { value: "DG/IG disusun menggunakan pedoman selain standar yang berlaku", label: "DG/IG disusun menggunakan pedoman selain standar yang berlaku" },
    { value: "DG/IG disusun menggunakan pedoman yang mematuhi standar yang berlaku", label: "DG/IG disusun menggunakan pedoman yang mematuhi standar yang berlaku" },
    { value: "DG/IG sudah memiliki standar data dan mematuhi standar yang berlaku dan telah ditetapkan", label: "DG/IG sudah memiliki standar data dan mematuhi standar yang berlaku dan telah ditetapkan" },
  ];

  const kugiOptions = [
    { value: "DG/IG sesuai Katalog Unsur", label: "DG/IG sesuai Katalog Unsur" },
    { value: "DG/IG belum sesuai Katalog unsur", label: "DG/IG belum sesuai Katalog unsur" }
  ];

  const metadataOptions = [
    { value: "Metadata sudah berisi informasi kualitas", label: "Metadata sudah berisi informasi kualitas" },
    { value: "Belum ada informasi kualitas dalam metadata", label: "Belum ada informasi kualitas dalam metadata" }
  ];

  // const referensiGeospasialOptions = [
  //   { value: "WGS 1984/SRGI - 4326", label: "WGS 1984/SRGI - 4326" },
  //   { value: "Bukan WGS 1984/SRGI - 4326", label: "Bukan WGS 1984/SRGI - 4326" }
  // ];

  // const implementasiManajemenOptions = [
  //   { value: "Sudah", label: "Sudah" },
  //   { value: "Belum", label: "Belum" }
  // ];

  const opsiPublikasiOptions = [
    {
      id: 1,
      nilai: "publikasi",
      keterangan: "Publikasi",
      status: "Sudah Diperiksa - Siap Publikasi",
    },
    {
      id: 2,
      nilai: "perbaikan",
      keterangan: "Perlu Perbaikan",
      status: "Sudah Diperiksa - Perlu Perbaikan",
    },
  ];

  // State untuk setiap kriteria penilaian
  const [selectedStandardData, setSelectedStandardData] = useState(standardDataOptions[0]?.value);
  const [selectedKugi, setSelectedKugi] = useState(kugiOptions[0]?.value);
  const [selectedMetadata, setSelectedMetadata] = useState(metadataOptions[0]?.value);
  // const [selectedReferensiGeospasial, setSelectedReferensiGeospasial] = useState(referensiGeospasialOptions[0]?.value);
  // const [selectedImplementasiManajemen, setSelectedImplementasiManajemen] = useState(implementasiManajemenOptions[0]?.value);

  const initialState = {
    user: currentUser,
    kategori: opsiPublikasiOptions[0],
  };
  const [data, setData] = useState(initialState);
  const [selectedOpsiPublikasi, setSelectedOpsiPublikasi] = useState(opsiPublikasiOptions[0]?.nilai);

  const [selectedDocumentFiles, setSelectedDocumentFiles] = useState();
  const [documentName, setDocumentName] = useState();
  const [currentFile, setCurrentFile] = useState();
  const [previewImage, setPreviewImage] = useState();
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [fileErrors, setFileErrors] = useState({
    document: "",
  });

  // Add ref for file input to reset it
  const fileInputRef = useRef(null);

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(retrieve());
  }, []);

  // Validate file based on type and size
  const validateFile = (file, type) => {
    // Reset previous error
    setFileErrors(prev => ({ ...prev, [type]: "" }));

    // Check file exists
    if (!file) {
      return true;
    }

    let allowedTypes, maxSize, errorMessage;

    // Set restrictions based on file type
    switch (type) {
      case 'document':
        allowedTypes = process.env.REACT_APP_ALLOWED_DOCUMENT_TYPES.split(',');
        maxSize = process.env.REACT_APP_MAX_DOCUMENT_SIZE * 1024 * 1024; // Convert MB to bytes
        errorMessage = `Dokumen harus berupa ${allowedTypes.join(', ')} dan maks ${process.env.REACT_APP_MAX_DOCUMENT_SIZE} MB`;
        break;
      default:
        return false;
    }

    // Check file extension
    const fileExtension = '.' + file?.name.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      setFileErrors(prev => ({ ...prev, [type]: errorMessage }));
      return false;
    }

    // Check file size
    if (file?.size > maxSize) {
      setFileErrors(prev => ({ ...prev, [type]: errorMessage }));
      return false;
    }

    return true;
  };

  const selectDocumentFile = (e) => {
    if (!e.target.files) {
      return;
    }
    const file = e.target.files[0];
    if (validateFile(file, 'document')) {
      setSelectedDocumentFiles(e.target.files);
      setDocumentName(file?.name);
    }
  };

  // Handler untuk setiap dropdown kriteria
  const handleStandardDataChange = (e) => {
    setSelectedStandardData(e.target.value);
  };

  const handleKugiChange = (e) => {
    setSelectedKugi(e.target.value);
  };
  
  const handleMetadataChange = (e) => {
    setSelectedMetadata(e.target.value);
  };

  // const handleReferensiGeospasialChange = (e) => {
  //   setSelectedReferensiGeospasial(e.target.value);
  // };

  // const handleImplementasiManajemenChange = (e) => {
  //   setSelectedImplementasiManajemen(e.target.value);
  // };

  const handleOpsiPublikasiChange = (e) => {
    let value = null;

    if (e.target.value !== "all") {
      value = e.target.value;
    }

    setSelectedOpsiPublikasi(value);
    var a = opsiPublikasiOptions.filter(function (el) {
      return el.nilai == value;
    });
    console.log(a);

    setData({ ...data, ["kategori"]: a[0] });
  };

  // Fungsi untuk menggabungkan semua indikator menjadi JSON
  const getIndikatorData = () => {
    return {
      Standar_Data: selectedStandardData,
      KUGI: selectedKugi,
      Metadata: selectedMetadata,
      // Referensi_Geospasial: selectedReferensiGeospasial,
      // Implementasi_Manajemen_Kualitas: selectedImplementasiManajemen
    };
  };

  // Function to reset all form states to initial values
  const resetFormStates = () => {
    // Reset form data to initial state
    setData(initialState);
    
    // Reset file-related states
    setSelectedDocumentFiles(undefined);
    setDocumentName(undefined);
    
    // Reset file input value
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Reset kriteria states to first option
    setSelectedStandardData(standardDataOptions[0]?.value);
    setSelectedKugi(kugiOptions[0]?.value);
    setSelectedMetadata(metadataOptions[0]?.value);
    // setSelectedReferensiGeospasial(referensiGeospasialOptions[0]?.value);
    // setSelectedImplementasiManajemen(implementasiManajemenOptions[0]?.value);
    setSelectedOpsiPublikasi(opsiPublikasiOptions[0]?.nilai);

    // Reset file errors
    setFileErrors({
      document: "",
    });
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
      // Reset all form states when closing
      resetFormStates();
    }
  };

  useEffect(() => {
    if (config) {
      if (config.data) {
        setData({
          user: currentUser,
          kategori: opsiPublikasiOptions[0],
          uuid: config.data.uuid,
          dataProdusen: config.data.dataProdusen,
        });

        // Jika ada data indikator yang sudah ada, load ke state
        if (config.data.indikator) {
          try {
            const indikatorData = typeof config.data.indikator === 'string' 
              ? JSON.parse(config.data.indikator) 
              : config.data.indikator;
            
            setSelectedStandardData(indikatorData.standardData || standardDataOptions[0]?.value);
            setSelectedKugi(indikatorData.kugi || kugiOptions[0]?.value);
            setSelectedMetadata(indikatorData.metadata || metadataOptions[0]?.value);
            // setSelectedReferensiGeospasial(indikatorData.referensiGeospasial || referensiGeospasialOptions[0]?.value);
            // setSelectedImplementasiManajemen(indikatorData.implementasiManajemen || implementasiManajemenOptions[0]?.value);
          } catch (error) {
            console.error("Error parsing indikator data:", error);
          }
        }
      } else {
        // Reset to initial state when no config data
        resetFormStates();
      }
    }
  }, [config]);

  function isValidated() {
    return (selectedDocumentFiles &&
      !fileErrors.document);
  }

  const save = (e) => {
    e.preventDefault();
    console.log(data);
    const { user, kategori, dataProdusen, uuid } = data;

    if (isValidated()) {
      setIsLoading(true);
      let kat = kategori;
      let us = user;

      if (kategori == null) {
        kat = opsiPublikasiOptions[0];
      }
      if (user == null) {
        us = currentUser;
      }
      let documentFile = selectedDocumentFiles[0];

      // Tambahkan data indikator ke data yang akan disimpan
      const indikatorData = getIndikatorData();
      const dataWithIndikator = {
        ...data,
        indikator: JSON.stringify(indikatorData)
      };

      dispatch(create(us, kat, dataProdusen, uuid, documentFile, indikatorData))
        .then((data) => {
          console.log(data);
          setIsLoading(false);
          swal("Success", "Data berhasil disimpan!", "success", {
            buttons: false,
            timer: 2000,
          });
          onClose();
          // Reset form after successful save
          resetFormStates();
        })
        .catch((e) => {
          setIsLoading(false);
          swal("Error", e.response.data.message, "error", {
            buttons: false,
            timer: 2000,
          });
          console.log(e);
        });
    } else {
      swal("Error", "Cek isian formulir!", "error", {
        buttons: false,
        timer: 2000,
      });
    }
  };

  const updateContent = () => {
    setIsLoading(true);
    
    // Tambahkan data indikator ke data yang akan diupdate
    const indikatorData = getIndikatorData();
    const dataWithIndikator = {
      ...data,
      indikator: JSON.stringify(indikatorData)
    };

    dispatch(update(data.uuid, dataWithIndikator))
      .then((response) => {
        console.log(response);
        setIsLoading(false);
        swal("Success", "Data berhasil diperbarui!", "success", {
          buttons: false,
          timer: 2000,
        });
        onClose();
      })
      .catch((e) => {
        setIsLoading(false);
        swal("Error", e.response.data.message, "error", {
          buttons: false,
          timer: 2000,
        });
        console.log(e);
      });
  };

  const removeData = () => {
    setIsLoading(true);
    dispatch(remove(data.uuid))
      .then(() => {
        setIsLoading(false);
        swal("Success", "Data berhasil dihapus!", "success", {
          buttons: false,
          timer: 2000,
        });
        onClose();
      })
      .catch((e) => {
        setIsLoading(false);
        swal("Error", e.response.data.message, "error", {
          buttons: false,
          timer: 2000,
        });
        console.log(e);
      });
  };

  return (
    <Dialog
      TransitionComponent={Transition}
      keepMounted
      maxWidth="md"
      fullWidth
      scroll="paper"
      onClose={handleClose}
      open={open}
    >
      <DialogTitle>{config.title}</DialogTitle>

      <DialogContent>
        <DialogContentText>{config.description}</DialogContentText>
        <TextField
          helperText=""
          margin="normal"
          required
          fullWidth
          id="deskripsi"
          label="User"
          name="deskripsi"
          value={currentUser.username}
          autoComplete="deskripsi"
          autoFocus
          disabled
        />

        {/* Kriteria Penilaian */}
        <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>
          Kriteria Penilaian
        </Typography>

        {/* Standar Data */}
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            Standar Data
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedStandardData}
              onChange={handleStandardDataChange}
            >
              {standardDataOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* KUGI */}
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            KUGI
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedKugi}
              onChange={handleKugiChange}
            >
              {kugiOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Metadata */}
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            Metadata
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedMetadata}
              onChange={handleMetadataChange}
            >
              {metadataOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Referensi Geospasial */}
        {/* <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            Referensi Geospasial
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedReferensiGeospasial}
              onChange={handleReferensiGeospasialChange}
            >
              {referensiGeospasialOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box> */}

        {/* Implementasi Manajemen Kualitas */}
        {/* <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            Implementasi Manajemen Kualitas
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedImplementasiManajemen}
              onChange={handleImplementasiManajemenChange}
            >
              {implementasiManajemenOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box> */}


        {/* Opsi Publikasi */}
        <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>
          Keputusan Publikasi
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
          <Typography sx={{ width: 240 }}>
            Apakah tetap dipublikasi?
          </Typography>
          <FormControl fullWidth variant="outlined">
            <Select
              value={selectedOpsiPublikasi}
              onChange={handleOpsiPublikasiChange}
              key="opsiPublikasi"
            >
              {opsiPublikasiOptions.map((data) => (
                <MenuItem key={data.id} value={data.nilai}>
                  {data.keterangan}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>


        {/* Upload File */}
        <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>
          Dokumen Pendukung
        </Typography>

        {/* Document Upload Section */}
        <Box
          className="mb25"
          display="flex"
          alignItems="center"
          justifyContent="space-between"
        >
          <Box display="flex" alignItems="center">
            <Button
              component="label"
              variant="outlined"
              startIcon={<UploadFileIcon />}
              sx={{ marginRight: "1rem" }}
            >
              Unggah Dokumen Penjaminan Kualitas (.zip)&nbsp;
              <Tooltip title="Wajib diisi">
                <Typography component="span" color="error">
                  *
                </Typography>
              </Tooltip>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                onChange={selectDocumentFile}
                accept={process.env.REACT_APP_ALLOWED_DOCUMENT_TYPES}
              />
            </Button>
            
            <Tooltip
              arrow
              placement="top"
              componentsProps={{
                tooltip: {
                  sx: {
                    // bgcolor: 'background.paper',
                    // color: 'text.primary',
                    boxShadow: 1,
                    p: 1,
                    fontSize: '0.8rem',
                    width: 'auto',
                    maxWidth: 'none',
                    whiteSpace: 'nowrap',
                  }
                }
              }}
              title={
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                    Persyaratan Dokumen:
                  </Typography>
                  <Typography variant="body2">
                    • Maksimal ukuran: {process.env.REACT_APP_MAX_DOCUMENT_SIZE} MB
                  </Typography>
                  <Typography variant="body2">
                    • Tipe file: {process.env.REACT_APP_ALLOWED_DOCUMENT_TYPES}
                  </Typography>
                  <Typography variant="body2">
                    • Semua dokumen digabungkan menjadi satu dalam format ZIP (.zip)
                  </Typography>
                  <Typography variant="body2">
                    • Contoh file: Dokumen QC/QA
                  </Typography>
                </Box>
              }
            >
              <IconButton size="small" color="primary">
                <InfoIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          {documentName ? <Box mr={1}>{documentName}</Box> : ""}
        </Box>
        {fileErrors.document && (
          <Typography color="error" variant="body2">
            {fileErrors.document}
          </Typography>
        )}
        
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} variant="outlined" disabled={isLoading}>
          Batal
        </Button>
        {config.mode == "periksa" ? (
          isLoading ? (
            <CircularProgress size={24} />
          ) : (
            <Button onClick={save} variant="contained">
              {config.action}
            </Button>
          )
        ) : config.mode == "edit" ? (
          isLoading ? (
            <CircularProgress size={24} />
          ) : (
            <Button onClick={updateContent} variant="contained">
              {config.action}
            </Button>
          )
        ) : (
          isLoading ? (
            <CircularProgress size={24} />
          ) : (
            <Button onClick={removeData} variant="contained">
              {config.action}
            </Button>
          )
        )}
      </DialogActions>
    </Dialog>
  );
}

KategoriDialog.propTypes = {
  onClose: PropTypes.func.isRequired,
  open: PropTypes.bool.isRequired,
  config: PropTypes.object.isRequired,
};

export default KategoriDialog;