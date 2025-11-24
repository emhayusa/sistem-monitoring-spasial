import { forwardRef, useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { createPanduan, deletePanduan, updatePanduan } from "src/redux/actions/panduan";

import PropTypes from "prop-types";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Slide,
  TextField,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch
} from "@mui/material";

import swal from "sweetalert";
import { blue } from "@mui/material/colors";

import TiptapEditor from './TiptapEditor';

const Transition = forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

function PanduanDialog(props) {
  const { onClose, open, config } = props;
  const initialDataState = {
    title: "",
    content: "",
    order: 0,
    is_active: true,
    uuid: ""
  };
  const [data, setData] = useState(initialDataState);
  
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setData({ ...data, [name]: value });
  };

  const handleEditorChange = (htmlContent) => {
    setData({ ...data, content: htmlContent });
  };

  const handleClose = () => {
    // No longer resetting form data here
    onClose();
  };

  useEffect(() => {
    if (config && config.data) {
      // Make sure we're properly setting the content for the TiptapEditor
      console.log("Loading editor content:", config.data.content);
      setData(config.data);
    } else {
      setData(initialDataState);
    }
  }, [config]);

  function isValidated() {
    return data.title.length > 0 && 
           (config.mode === "delete" || data.content.length > 0);
  }

  const save = (e) => {
    e.preventDefault();

    if (isValidated()) {
      setLoading(true);
      dispatch(createPanduan(data))
        .then((data) => {
          setLoading(false);
          swal("Success", "Data berhasil disimpan!", "success", {
            buttons: false,
            timer: 2000,
          });
          setData(initialDataState); // Reset form after successful save
          onClose();
        })
        .catch((e) => {
          setLoading(false);
          console.log("Full error response:", e); // 👈 Log semua error
        
          const errorMessage = e.response?.data?.message || "Terjadi kesalahan tidak diketahui.";
        
          swal("Gagal", errorMessage, "error", {
            buttons: false,
            timer: 2000,
          });
        });        
    } else {
      setLoading(false);

      swal("Error", "Cek isian formulir!", "error", {
        buttons: false,
        timer: 2000,
      });
    }
  };

  const updateContent = (e) => {
    e.preventDefault();
  
    if (isValidated()) {
      setLoading(true);
      dispatch(updatePanduan(data.uuid, data))
        .then((response) => {
          console.log(response);
          setLoading(false);
          swal("Success", "Data berhasil diperbarui!", "success", {
            buttons: false,
            timer: 2000,
          });
          
          setData(initialDataState); // Reset form after successful update
          onClose();
        })
        .catch((e) => {
          setLoading(false);
          swal("Error", e.response?.data?.message || "Terjadi kesalahan!", "error", {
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
  

  const removeData = (e) => {
    e.preventDefault();
    setLoading(true);

    dispatch(deletePanduan(data.uuid))
      .then(() => {
        setLoading(false);

        swal("Success", "Data berhasil dihapus!", "success", {
          buttons: false,
          timer: 2000,
        });
        setData(initialDataState); // Reset form after successful delete
        onClose();
      })
      .catch((e) => {
        setLoading(false);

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

        {config.mode !== "delete" && (
          <>
            <TextField
              margin="normal"
              required
              fullWidth
              id="title"
              label="Judul Panduan"
              name="title"
              value={data.title}
              onChange={handleInputChange}
              autoComplete="title"
              autoFocus
              disabled={config.mode === "delete"}
            />

            <FormControl fullWidth margin="normal">
              <InputLabel>Urutan</InputLabel>
              <Select
                name="order"
                value={data.order}
                label="Urutan"
                onChange={handleInputChange}
                disabled={config.mode === "delete"}
              >
                {[...Array(10)].map((_, i) => (
                  <MenuItem key={i} value={i}>
                    {i}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Switch
                  checked={data.is_active}
                  onChange={(e) => setData({
                    ...data,
                    is_active: e.target.checked
                  })}
                  name="is_active"
                  disabled={config.mode === "delete"}
                />
              }
              label="Aktif"
            />
          </>
        )}

        {config.mode === "delete" && (
          <DialogContentText>
            Apakah Anda yakin ingin menghapus panduan "{data.title}"?
          </DialogContentText>
        )}

        {config.mode !== "delete" && (
          <TiptapEditor 
            key={data.uuid || 'new'}
            content={data.content || ''}
            onChange={handleEditorChange}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Box sx={{ position: "relative" }}>
          <Button
            onClick={handleClose}
            variant="outlined"
            disabled={loading}
            sx={{ mr: "10px" }}
          >
            Batal
          </Button>
          {config.mode === "add" ? (
            <Button onClick={save} variant="contained" disabled={loading}>
              {loading ? (
                <CircularProgress
                  size={24}
                  sx={{
                    color: blue[500],
                    position: "absolute",
                    top: "50%",
                    left: "40%",
                    marginTop: "-12px",
                    marginLeft: "-12px",
                  }}
                />
              ) : (
                config.action
              )}
            </Button>
          ) : config.mode === "edit" ? (
            <Button
              onClick={updateContent}
              variant="contained"
              disabled={loading}
            >
              {loading ? (
                <CircularProgress
                  size={24}
                  sx={{
                    color: blue[500],
                    position: "absolute",
                    top: "50%",
                    left: "40%",
                    marginTop: "-12px",
                    marginLeft: "-12px",
                  }}
                />
              ) : (
                config.action
              )}
            </Button>
          ) : (
            <Button 
              onClick={removeData} 
              variant="contained" 
              color="error"
              disabled={loading}
            >
              {loading ? (
                <CircularProgress
                  size={24}
                  sx={{
                    color: blue[500],
                    position: "absolute",
                    top: "50%",
                    left: "40%",
                    marginTop: "-12px",
                    marginLeft: "-12px",
                  }}
                />
              ) : (
                config.action
              )}
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}

PanduanDialog.propTypes = {
  onClose: PropTypes.func.isRequired,
  open: PropTypes.bool.isRequired,
  config: PropTypes.object.isRequired,
};

export default PanduanDialog;