import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { styled } from "@mui/system";
import { useState, useEffect } from "react";
import Draggable from "react-draggable";
import {
  CheckBox,
  CheckBoxOutlineBlank,
  CheckBoxOutlined,
  CheckCircle,
  CheckCircleOutlined,
  Close,
  Info,
  StarBorder,
} from "@mui/icons-material";

import environment from "src/config/environment";
import { dateToString } from "src/utils/Helpers";

function PaperComponent(props) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Disable dragging on mobile devices
  if (isMobile) {
    return <Paper {...props} />;
  }
  
  return (
    <Draggable
      handle="#draggable-dialog-title"
      cancel={'[class*="MuiDialogContent-root"]'}
    >
      <Paper {...props} />
    </Draggable>
  );
}

// Styled components remain mostly the same
const Row = styled("div")(`
  margin: 0;
  display: flex;
`);
const Col = styled("div")(`
  margin: 0;
  flex-grow: 1;
`);
const Col3 = styled("div")(`
  margin: 5px;
  min-width: 150px;
  font-weight: bold;
`);

const Col6 = styled("div")(`
  margin: 5px;
  flex-grow: 1;
`);

// Styled close button with higher z-index and pointer events
const CloseButton = styled(IconButton)(({ theme }) => ({
  position: 'relative',
  zIndex: 9999,
  pointerEvents: 'auto',
  '&:active': {
    transform: 'scale(0.95)',
  },
  // Prevent dragging when clicking the close button
  '&:hover': {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  }
}));

export default function Metadata({ open, handleCloseMetadata, id, row }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleClose = (event) => {
    // Stop propagation to prevent dragging
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    handleCloseMetadata(false);
  };
  /*
  useEffect(() => {
    if (id) {
      const requestOptions = {
        method: "GET",
      };

      fetch(url_list_harvesting + id, requestOptions)
        .then((res) => res.json())
        .then((data) => {
          setRow(data?.data);
        });
    }
  }, [id]);
  
  function viewSubjects(subjects) {
    if (subjects) {
      var s = JSON.parse(subjects);
      if (s) {
        var list = [];
        s.forEach(function (x) {
          x.keywords.forEach(function (y) {
            list.push(y);
          });
        });
        return list.length ? list.join(", ") : "";
      }
    }
  }
*/
  function viewReferences(subjects) {
    if (subjects) {
      const parts = subjects.split(",");
      var list = "";
      list +=
        "<br /><b>Protocol:</b> " +
        parts[2] +
        "<br /><b>URL WMS:</b> " +
        parts[3] +
        "<br/><b>Layer:</b> " +
        parts[0] +
        "<br />";
      return <div dangerouslySetInnerHTML={{ __html: list }} />;
      /*
      var s = JSON.parse(subjects);
      if (s) {
        var list = "";
        s.forEach(function (x) {
          if (x.name !== null)
            list +=
              "<br />" +
              x.protocol +
              "<br /><a href='" +
              x.url +
              "' target='_blank' >" +
              x.name +
              "</a><br />";
        });
        return <div dangerouslySetInnerHTML={{ __html: list }} />;
      }*/
    }
  }

  function viewImage(subjects) {
    if (subjects) {
      const parts = subjects.split(",");
      //[
      //  'my_workspace:RBI25K_TITIKKONTROLGEODESI_PT_25K',
      //  'None',
      //  'OGC:WMS',
      //  'http://localhost/geoserver/my_workspace/wms'
      //]
      var esri_wms = parts[2].includes("ESRI:ArcGIS:MapServer");
      var esri_image = parts[2].includes("ESRI:ArcGIS:ImageServer");
      var esri_feature = parts[2].includes("ESRI:ArcGIS:FeatureServer");
      var wms = parts[2].includes("OGC:WMS");
      var wfs = parts[2].includes("OGC:WFS");
      var link = parts[2].includes("WWW:LINK");

      var thumb;

      if (esri_wms > 0) {
        //console.log('aye');
        //console.log(esri[0]);
        thumb = parts[3] + "/info/thumbnail";
      } else if (esri_image > 0) {
        //console.log('aye');
        //console.log(esri[0]);
        thumb = parts[3] + "/info/thumbnail";
      } else if (esri_feature) {
        //console.log('aye');
        //console.log(esri[0]);
        thumb = parts[3] + "/info/thumbnail";
      } else {
        if (wms) {
          thumb = parts[3] + "/reflect?layers=" + parts[0];
        }
      }
      //return thumb;
      return (
        <img 
          src={thumb} 
          alt="Map thumbnail" 
          width={isMobile ? "100%" : "240"} 
          height="180" 
        />
      );
    }
  }

  //let dateISO = new Date(row?.publication_date);
  //let formatted_datetime = dateToString(dateISO);

  return (
    <Dialog
      open={open}
      PaperComponent={PaperComponent}
      aria-labelledby="draggable-dialog-title"
      fullWidth={true}
      maxWidth="md"
    >
      <DialogTitle
        id="draggable-dialog-title"
        sx={{ 
          cursor: isMobile ? "default" : "move", 
          padding: "5px 10px", 
          backgroundColor: "#f3f3f3",
          // Prevent text selection when dragging
          userSelect: 'none',
          // Add touch-action for better mobile handling
          touchAction: isMobile ? 'auto' : 'none'
        }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" component="div">
            Pratinjau Metadata
          </Typography>
          <CloseButton 
            size="small" 
            onClick={handleClose}
            onTouchEnd={handleClose} // Handle touch events on mobile
            sx={{
              // Ensure the button is clickable
              pointerEvents: 'auto',
              // Prevent parent dragging when clicking this button
              '&:active': {
                transform: 'scale(0.95)',
              }
            }}
          >
            <Close />
          </CloseButton>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ minHeight: "32vh", padding: "5px" }}>
        <Row>
          <Col3>Identifier</Col3>
          <Col6>{row?.identifier}</Col6>
        </Row>
        <Row>
          <Col3>Judul</Col3>
          <Col6>{row?.title}</Col6>
        </Row>
        <Row>
          <Col3>Abstrak</Col3>
          <Col6 sx={{ maxHeight: "80px", overflowY: "auto" }}>
            {row?.abstract}
          </Col6>
        </Row>
        <Row>
          <Col3>Organisasi</Col3>
          <Col6 sx={{ overflowY: "auto" }}>
            {row?.organization}
          </Col6>
        </Row>
        <Row>
          <Col3>Tipe Data</Col3>
          <Col6>{row?.type}</Col6>
        </Row>
        <Row>
          <Col3>Waktu Publikasi</Col3>
          <Col6>{row?.date_publication}</Col6>
        </Row>
        <Row>
          <Col3>Kata kunci</Col3>
          <Col6 sx={{ overflowY: "auto" }}>
            {row?.keywords}
          </Col6>
        </Row>
        <Row>
          <Col3>Info Distribusi</Col3>
          <Col6 sx={{ overflowY: "auto" }}>
            {row ? viewReferences(row?.links) : null}
          </Col6>
        </Row>
        <Row>
          <Col3>Pratinjau Peta</Col3>
          <Col6>{row ? viewImage(row?.links) : null}</Col6>
        </Row>
        <Row>
          <Col6>
            <Button
              fullWidth
              variant="contained"
              color="secondary"
              sx={{ padding: "5px 15px", borderRadius: "20px" }}
              onClick={() =>
                window.open(
                  environment.csw +
                    "?request=GetRecordById&service=CSW&version=2.0.2&elementSetName=full&outputSchema=http://standards.iso.org/iso/19115/-3/mdb/2.0&id=" +
                    row?.identifier
                )
              }
            >
              XML Metadata
            </Button>
          </Col6>
        </Row>
      </DialogContent>
    </Dialog>
  );
}