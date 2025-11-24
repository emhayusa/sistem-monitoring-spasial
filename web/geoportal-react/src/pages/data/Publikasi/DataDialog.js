import { forwardRef, useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { publish, remove, unpublish } from "src/redux/actions/dataPublikasi";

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
} from "@mui/material";
import swal from "sweetalert";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import UploadFileIcon from "@mui/icons-material/UploadFile";
const Transition = forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

// Common SRS projections
const srsOptions = [
  // 🌍 Global systems
  { value: "EPSG:4326", label: "EPSG:4326 - WGS 84 (Latitude/Longitude)" },
  { value: "EPSG:3857", label: "EPSG:3857 - Web Mercator (Web Mapping)" },

  // 🗺️ UTM Zones (Southern Hemisphere)
  { value: "EPSG:32748", label: "EPSG:32748 - UTM Zone 48S" },
  { value: "EPSG:32749", label: "EPSG:32749 - UTM Zone 49S" },
  { value: "EPSG:32750", label: "EPSG:32750 - UTM Zone 50S" },
  { value: "EPSG:32751", label: "EPSG:32751 - UTM Zone 51S" },
  { value: "EPSG:32752", label: "EPSG:32752 - UTM Zone 52S" },
  { value: "EPSG:32753", label: "EPSG:32753 - UTM Zone 53S" },
  { value: "EPSG:32754", label: "EPSG:32754 - UTM Zone 54S" },
  { value: "EPSG:32755", label: "EPSG:32755 - UTM Zone 55S" },

  // 🧭 UTM Zones (Northern Hemisphere) — For northern Kalimantan or cross-equator support
  { value: "EPSG:32649", label: "EPSG:32649 - UTM Zone 49N" },
  { value: "EPSG:32650", label: "EPSG:32650 - UTM Zone 50N" },
  { value: "EPSG:32651", label: "EPSG:32651 - UTM Zone 51N" },
  { value: "EPSG:32652", label: "EPSG:32652 - UTM Zone 52N" },

  // 📐 TM-3 Zones (DGN95 / Indonesia TM-3)
  { value: "EPSG:23830", label: "EPSG:23830 - TM-3 zone 49.2" },
  { value: "EPSG:23831", label: "EPSG:23831 - TM-3 zone 50.2" },
  { value: "EPSG:23832", label: "EPSG:23832 - TM-3 zone 51.2" },
  { value: "EPSG:23833", label: "EPSG:23833 - TM-3 zone 52.2" },
  { value: "EPSG:23834", label: "EPSG:23834 - TM-3 zone 53.2" },
  { value: "EPSG:23835", label: "EPSG:23835 - TM-3 zone 54.2" },

  // 🇮🇩 Tambahan proyeksi nasional (opsional)
  { value: "EPSG:23836", label: "EPSG:23836 - TM-3 zone 55.2" },
  { value: "EPSG:23837", label: "EPSG:23837 - TM-3 zone 56.2" },
];

function KategoriDialog(props) {
  const { onClose, open, config } = props;
  const { user: currentUser } = useSelector((state) => state.auth);
  //const statuses = useSelector((state) => state.statusPemeriksaan);

  const [data, setData] = useState();
  // const [submitted, setSubmitted] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [selectedSrs, setSelectedSrs] = useState("EPSG:4326"); // Default SRS
  const [isLoading, setIsLoading] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("");
  const dispatch = useDispatch();

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  useEffect(() => {
    if (config) {
      //console.log(config);
      if (config.data) {
        setData(config.data);
        // Set isPublic state from the data if it exists
        setIsPublic(config.data.is_public || false);
        // If SRS is stored in the data, set it
        if (config.data.srs) {
          setSelectedSrs(config.data.srs);
        }
        //console.log(config.data);
        // setSelectedStatus(config.data.statusPemeriksaan.name);
      }
      setProcessingMessage(config.description);
    }
  }, [config]);
  
  const updateContent = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setProcessingMessage("Memproses publikasi data...");
    // Include the selected SRS in the publish call
    dispatch(publish(data.uuid, currentUser, isPublic, selectedSrs))
      .then((response) => {
        console.log(response);
        setIsLoading(false);
        swal("Success", "Data berhasil dipublish!", "success", {
          buttons: false,
          timer: 2000,
        });

        onClose();
      })
      .catch((e) => {
        setIsLoading(false);
        setProcessingMessage(config.description);
        swal("Error", e.response.data.message, "error", {
          buttons: false,
          timer: 2000,
        });
        console.log(e);
      });
  };

  const unpublishData = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setProcessingMessage("Memproses unpublish data...");
    dispatch(unpublish(data.uuid, currentUser))
      .then((response) => {
        console.log(response);
        setIsLoading(false);
        swal("Success", "Data berhasil diunpublish!", "success", {
          buttons: false,
          timer: 2000,
        });
        onClose();
      })
      .catch((e) => {
        setIsLoading(false);
        setProcessingMessage(config.description);
        swal("Error", e.response.data.message, "error", {
          buttons: false,
          timer: 2000,
        });
        console.log(e);
      });
  };

  const removeData = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setProcessingMessage("Menghapus data...");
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
        setProcessingMessage(config.description);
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
      maxWidth="sm"
      fullWidth
      scroll="paper"
      onClose={handleClose}
      open={open}
    >
      <DialogTitle>{config.title}</DialogTitle>

      <DialogContent>
        {isLoading && (
          <Box sx={{ width: '100%', mb: 2 }}>
            <LinearProgress />
          </Box>
        )}
        <DialogContentText>{processingMessage}</DialogContentText>
        
        {/* Add the dropdown for is_public - only show in edit/publish mode */}
        {config.mode === "edit" && (
          <>
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle1" fontWeight={600}>
                Izinkan Publik Unduh Data?
              </Typography>
              <FormControl fullWidth margin="dense">
                <Select
                  id="is-public-select"
                  value={isPublic}
                  onChange={(e) => setIsPublic(e.target.value)}
                  disabled={isLoading}
                >
                  <MenuItem value={true}>Ya, izinkan publik mengunduh data</MenuItem>
                  <MenuItem value={false}>Tidak</MenuItem>
                </Select>
              </FormControl>
            </Box>
            
            {/* Add SRS selection dropdown */}
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle1" fontWeight={600}>
                Sistem Referensi Spasial (SRS)
              </Typography>
              <FormControl fullWidth margin="dense">
                <Select
                  id="srs-select"
                  value={selectedSrs}
                  onChange={(e) => setSelectedSrs(e.target.value)}
                  disabled={isLoading}
                >
                  {srsOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                  Pilih sistem referensi spasial yang sesuai dengan data Anda.
                  Default: EPSG:4326 (WGS 84)
                </Typography>
              </FormControl>
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} variant="outlined" disabled={isLoading}>
          Batal
        </Button>
        {config.mode == "edit" ? (
          <Button 
            onClick={updateContent} 
            variant="contained" 
            disabled={isLoading}
          >
            {isLoading ? "sedang memproses data..." : config.action}
          </Button>
        ) : config.mode === "delete" ? (
          <Button 
            onClick={removeData} 
            variant="contained" 
            disabled={isLoading}
          >
            {isLoading ? "sedang memproses data..." : config.action}
          </Button>
        ) : (
          <Button 
            onClick={unpublishData} 
            variant="contained" 
            disabled={isLoading}
          >
            {isLoading ? "sedang memproses data..." : config.action}
          </Button>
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