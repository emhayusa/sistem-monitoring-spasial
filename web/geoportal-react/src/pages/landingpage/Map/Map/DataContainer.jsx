import {
  Box,
  Card,
  IconButton,
  styled,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Button,
  Typography,
  Slide,
  Stack,
  Tabs,
  Tab,
  Paper,
  Zoom,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  InputBase,
  MenuItem,
  InputAdornment, 
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import React, { useContext, useEffect, useState } from "react";

import no_thumb from "./no_preview.png";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { fromLonLat } from "ol/proj";
import { Vector as VectorLayer } from "ol/layer";
import { Vector as VectorSource } from "ol/source";
import { Icon, Style } from "ol/style";
import "./penjelajah.css";
import kugiAtribut from './kugi_atribut.json';

import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Close,
  ExpandLess,
  ExpandMore,
  Delete as DeleteIcon,
  GpsFixed as GpsFixedIcon,
  Layers as LayersRounded,
  LibraryBooks as LibraryBooksIcon,
  Print as PrintIcon,
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  Dashboard as DashboardIcon,
  NavigateNext as NavigateNextIcon,
  MoreVert as MoreVertOutlinedIcon,
  Clear as ClearIcon,
} from "@mui/icons-material";

import { MapViewerContext } from "src/contexts/MapViewerContext";

const SearchContainer = styled(Box)(
  ({ theme }) => `
      position: absolute;
      z-index:2;
      left: 120px;
      top: 110px;
      color: white;
      transition: 0.8s;
  `
);

const ResultContainer = styled(Paper)(
  ({ theme }) => `
    position: absolute;
    z-index: 2;
    width: 500px;
    top: 60px;
    transition: 0.8s;
  `
);

const DContainer = styled(Box)(
  ({ theme }) => `
    position: fixed;
    top: 3vh;
    left: 50%;
    transform: translateX(-50%);
    width: 80vw;
    max-width: 1200px;
    height: 96vh;
    margin: 0;
    padding: 0;
    color: white;
    transition: opacity 1500ms ease-in-out;
    z-index: 2000;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    overflow-y: auto;
    padding-top: 20px;
    padding-bottom: 20px;

    @media (max-width: 768px) {
      width: 95vw;
      top: 1vh;
      height: 98vh;
      left: 2.5vw;
      transform: none;
      padding-top: 10px;
      padding-bottom: 10px;
    }
  `
);

const CustomButton = styled(Button)({
  backgroundColor: "white", // Custom background color
  width: "100%",
  "&:hover": {
    backgroundColor: "#eee", // Custom background color on hover
  },
});

const Wrapper = styled("div")(({ theme }) => ({
  margin: "0px",
  display: "flex",
  height: "100%",
  
  [theme.breakpoints.down('md')]: {
    flexDirection: "column",
    overflowY: "auto"
  }
}));

const FormContainer = styled("div")({});
const LeftContent = styled("div")(({ theme }) => ({
  flexGrow: 1,
  display: "flex",
  flexDirection: "column",
  padding: "5px 0px 5px 5px",
  width: "50%",
  
  [theme.breakpoints.down('md')]: {
    width: "100%",
    padding: "5px"
  }
}));

const RightContent = styled("div")(({ theme }) => ({
  flexGrow: 1,
  display: "flex",
  flexDirection: "column",
  padding: "5px 15px 5px 15px",
  width: "50%",
  
  [theme.breakpoints.down('md')]: {
    width: "100%",
    padding: "5px"
  }
}));

const Filter = styled("div")({
  maxHeight: "50%",
  paddingRight: "10px",
});

const FormInput = styled("div")({
  margin: 0,
  display: "flex",
});

const FormInputRight = styled("div")({
  margin: 0,
  display: "flex",
  justifyContent: "flex-end",
});

const Label = styled("div")({
  width: "150px",
});

const Entry = styled("div")({
  flexGrow: 1,
  display: "flex",
});

const SpanContainer = styled("div")({
  flexGrow: 1,
  display: "flex",
  justifyContent: "flex-end",
});

const EntryMiddle = styled("div")({
  flexGrow: 1,
  paddingRight: "10px",
});

const AvailableDataset = styled("div")({
  flexGrow: 1,
  paddingRight: "10px",
});

const Metadata = styled("div")(({ theme }) => ({
  display: "flex",
  height: "50%",
  maxHeight: "50%",
  
  [theme.breakpoints.down('md')]: {
    flexDirection: "column",
    height: "auto",
    maxHeight: "none"
  }
}));

const Description = styled("div")(({ theme }) => ({
  flexGrow: 1,
  width: "90%",
  paddingRight: "15px",
  
  [theme.breakpoints.down('md')]: {
    width: "100%",
    marginBottom: "15px",
    paddingRight: "0px"
  }
}));

const Thumbnail = styled("div")(({ theme }) => ({
  flexShrink: 0,
  width: "10%",
  minWidth: "180px",
  display: "flex",
  flexDirection: "column",
  
  [theme.breakpoints.down('md')]: {
    width: "100%",
    minWidth: "auto",
    alignItems: "center"
  }
}));

const Attribute = styled("div")({
  flexGrow: 1,
});

const Title = styled("h3")({
  margin: 0,
  color: "#2f4e6f",
});
const DataContainer = ({
  children,
  handleCloseData,
  open,
  handleCloseBrowseData,
  setSelectArea,
  labelArea,
  dataAll,
  setMapLayer,
}) => {
  const { map } = useContext(MapViewerContext);
  const [searchTimeout, setSearchTimeout] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [message, setMessage] = useState("please wait..");
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [isVisibleData, setIsVisibleData] = useState(false);
  const url_list_organizations = "api/organizations/";
  const url_list_year = "api/query/year/";
  const url_list_keywords = "api/keywords/";

  const [idCountry, setIdCountry] = useState("");
  const [data, setData] = useState();
  const [dataAttribute, setDataAttribute] = useState();

  const [numberData, setNumberData] = useState(0);
  const [title, setTitle] = useState();
  const [identifier, setIdentifier] = useState();
  const [abstract, setAbstract] = useState();
  const [type, setType] = useState();
  const [organization, setOrganization] = useState();
  const [subjects, setSubjects] = useState();

  const [idOrganization, setIdOrganization] = useState(0);
  const [listOrganizations, setListOrganizations] = useState();

  const [idYear, setIdYear] = useState("All");
  const [listYears, setListYears] = useState();

  const [idKeywords, setIdKeywords] = useState(0);
  const [listKeywords, setListKeywords] = useState();
  const [query, setQuery] = useState("");
  const [urlWMS, setUrlWMS] = useState();
  const [layerWMS, setLayerWMS] = useState();
  const [layerOriginal, setLayerOriginal] = useState();
  const [layerPdf, setLayerPdf] = useState();
  const [layerKML, setLayerKML] = useState();
  const [layerGML, setLayerGML] = useState();
  const [layerSHP, setLayerSHP] = useState();
  const [layerCSV, setLayerCSV] = useState();
  const [layerExcel, setLayerExcel] = useState();
  const [layerGeojson, setLayerGeojson] = useState();

  const [metadata, setMetadata] = useState({
    title: "title",
    abstract: "abstract",
    identifier: "identifier",
    type: "type",
    organization: "organization",
    subjects: null,
    links: null,
    date_publication: null,
  });

  const [layerName, setLayerName] = useState("");
  const [urlThumb, setUrlThumb] = useState(no_thumb);
  const [server, setServer] = useState("geoserver");

  const handleInputChange = (event) => {
    const value = event.target.value;
    setInputValue(value);

    if (value.length >= 4) {
      //const filtered = suggestions.filter((suggestion) =>
      // suggestion.toLowerCase().includes(value.toLowerCase())
      // );
      //setFilteredSuggestions(filtered);
      setShowSuggestions(true);
      geocode(value);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (query) => {
    setInputValue(query.display_name);

    setShowSuggestions(false);
    console.log(query);
    const { lat, lon } = query;
    //const coordinates = fromLonLat([parseFloat(lon), parseFloat(lat)]);
    const point = new Feature({
      geometry: new Point(fromLonLat([parseFloat(lon), parseFloat(lat)])),
    });
    console.log(lon, lat);
    console.log(typeof lon, typeof lat);
    console.log(point);

    const style = new Style({
      image: new Icon({
        color: "#FF00FF", //'#FF00FF', // Magenta color
        crossOrigin: "anonymous",
        src: "https://openlayers.org/en/latest/examples/data/dot.png", // Dot image
      }),
    });

    // Apply the style to the point feature
    point.setStyle(style);

    let layers = map.getLayers().getArray();
    //console.log(layers);
    //console.log(layers[5])
    var idx = 0;
    layers.forEach(function (l, i) {
      // /console.log(l)
      if (l.get("id") === "geocoding_layer") {
        //console.log(i)
        idx = i;
      }
    });
    var source = layers[idx].getSource();

    source.clear();

    // Add the point feature to the vector source
    source.addFeature(point);

    // Animate the point feature (optional)
    map.getView().animate({
      center: fromLonLat([lon, lat]), // Target center
      duration: 2000, // Animation duration in milliseconds
      zoom: 17, // Target zoom level
    });
  };

  useEffect(() => {
    if (!map) return;
    var vectorSource = new VectorSource();
    const vectorLayer = new VectorLayer({
      source: vectorSource,
    });
    vectorLayer.set("id", "geocoding_layer");
    map.addLayer(vectorLayer);
  }, [map]);

  // Function to animate the point feature

  // Function to zoom out
  const geocode = (query) => {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query
    )}&format=json&limit=7&viewbox=89.64811%2C24.76668%2C155.30240%2C-9.18899`;

    fetch(url)
      .then((response) => response.json())
      .then((data) => {
        console.log(data);
        if (data.length > 0) {
          setFilteredSuggestions(data);
          setMessage("");
        } else {
          setMessage("");
        }
      })
      .catch((error) => {
        setMessage("Geocoding error:", error);
      });
  };

  function setDataAktif(e, row) {
    if (!row) {
      console.warn("Row is null or undefined in setDataAktif");
      return;
    }
  
    var aktif = document.getElementsByClassName("bgKuning");
    if (aktif.length > 0) {
      if (!aktif[0].classList.contains("data")) aktif[0].classList.add("data");
      aktif[0].classList.remove("bgKuning");
    }
    if (e !== null && e.target && e.target.parentNode) {
      if (e.target.parentNode.classList.contains("data"))
        e.target.parentNode.classList.remove("data");
      e.target.parentNode.classList.add("bgKuning");
    }
  
    load_aktif(row);
  }

  const handleClose = () => {
    handleCloseData(false);
  };

  function addAndGo() {
    handleCloseData(false);
    setMapLayer((oldArray) => [
      ...oldArray,
      {
        id: generateId(identifier),
        title: layerName,
        server: server,
        tipe: "wms",
        url: urlWMS,
        geom: "",
        layer: layerWMS,
        metadata: metadata,
        table: layerGeojson ? true : false,
        visible: true,
        opacity: 1,
      },
    ]);
    //setMapLayer(oldArray => [...oldArray, { id: 'xxxxx', title: 'test', server: 'esri', tipe: 'wms', url: 'https://services3.arcgis.com/q3g0HH9M99zRvCna/ArcGIS/rest/services/Area_Genangan/FeatureServer', geom:'', layer: 'AreaGenangan', metadata: true, table: false, visible: true, opacity: 1 }])
  }

  function generateId(identifier) {
    const randomSuffix = Math.floor(100 + Math.random() * 900); // Random 3-digit number
    return `${identifier}${randomSuffix}`;
  }

  function addAndKeep() {
    setMapLayer((oldArray) => [
      ...oldArray,
      {
        id: generateId(identifier),
        title: layerName,
        server: server,
        tipe: "wms",
        url: urlWMS,
        geom: "",
        layer: layerWMS,
        metadata: metadata,
        table: layerGeojson ? true : false,
        visible: true,
        opacity: 1,
      },
    ]);
  }

  const handleChangeOrganization = (event) => {
    setIdOrganization(event.target.value);
    setIdYear("All");
    setIdKeywords(0);
    setQuery("");
  
    if (event.target.value === "0") {
      load_years(idYear);
    } else {
      load_organizations(event.target.value);
    }
  };  

  function load_organizations(id) {
    //console.log(data);

    //var result = data.filter(p => {
    //console.log(data);
    var result;
    if (id === 0) {
      result = dataAll;
    } else {
      result = dataAll.filter((p) => p.organizations.id === parseInt(id));
    }

    setData(result); //.slice(0, 10));
    setNumberData(result.length);

    if (result.length > 0) {
      setDataAktif(null, result.slice(0, 1)[0]);
    } else {
      emptyDataset();
    }
  }

  const handleChangeYear = (event) => {
    setIdYear(event.target.value);
    setIdKeywords(0);
    setQuery("");
    
    if (event.target.value === "All") {
      load_organizations(idOrganization);
    } else {
      load_years(event.target.value);
    }
  };

  const handleChangeKeywords = (event) => {
    setIdKeywords(event.target.value);
    setQuery("");
    
    if (event.target.value === "All") {
      load_years(idYear);
    } else {
      var raw = listKeywords.filter((x) => x.id === event.target.value);
      if (raw.length > 0) {
        load_keywords(raw[0].name);
      }
    }
  };

  function validateForm() {
    return true; // !loading && selectedFile && selectedFile.length > 0 && shapeFile && name;
  }

  function createData(id, title, modified) {
    return { id, title, modified };
  }

  function createAttr(id, name, type) {
    return { id, name, type };
  }

  const BootstrapInput = styled(InputBase)(({ theme }) => ({
    "label + &": {
      marginTop: theme.spacing(3),
    },
    input: {
      borderRadius: 4,
      position: "relative",
      backgroundColor: theme.palette.common.white,
      border: "1px solid #ced4da",
      fontSize: 16,
      width: "auto",
      flexGrow: 1,
      padding: "5px 12px",
      transition: theme.transitions.create(["border-color", "box-shadow"]),
      fontFamily: [
        "-apple-system",
        "BlinkMacSystemFont",
        '"Segoe UI"',
        "Roboto",
        '"Helvetica Neue"',
        "Arial",
        "sans-serif",
        '"Apple Color Emoji"',
        '"Segoe UI Emoji"',
        '"Segoe UI Symbol"',
      ].join(","),
      "&:focus": {
        boxShadow: `${alpha(theme.palette.primary.main, 0.25)} 0 0 0 0.2rem`,
        borderColor: theme.palette.primary.main,
      },
    },
  }));

  useEffect(() => {
    if (dataAll) {
      setData(dataAll);
      setNumberData(dataAll.length);
      //console.log(dataAll)
      setDataAktif(null, dataAll?.slice(0, 1)[0]);
    }
  }, [dataAll]);

  useEffect(() => {
    //let mounted = true;
    let mounted2 = true;
    //let mounted3 = true;
    let mounted4 = true;
    let mounted5 = true;

    const requestOptions = {
      method: "GET",
    };
    //-180, -90, 180, 90
    //100.0248/-1.1223/103.8146/2.9191
    /*
    fetch(url_list_harvesting + bbox[0].toFixed(6) + "/" + bbox[1].toFixed(6) + "/" + bbox[2].toFixed(6) + "/" + bbox[3].toFixed(6), requestOptions).then(res => res.json()).then(data => {
       
        if (mounted) {
            //console.log(data.data)
            var result = data.data.sort((a, b) => (a.title > b.title) ? 1 : -1);
            setData(result);//.slice(0, 10));
            setDataAll(result);
            setNumberData(result.length);
            setDataAktif(null, result.slice(0, 1)[0])

        }
    })
    */

    fetch(url_list_organizations, requestOptions)
      .then((res) => res.json())
      .then((data) => {
        if (mounted2) {
          //console.log(data.data);
          var dataset = [{ id: 0, name: "All" }];
          data.data.forEach((element) => {
            dataset.push(element);
          });
          //console.log(dataset)
          setListOrganizations(dataset);
        }
      });

    fetch(url_list_year, requestOptions)
      .then((res) => res.json())
      .then((data) => {
        if (mounted4) {
          //console.log(data.data);
          var dataset = [{ year: "All" }];
          data.data.forEach((element) => {
            dataset.push(element);
          });
          //console.log(dataset)
          setListYears(dataset);
        }
      });

    fetch(url_list_keywords, requestOptions)
      .then((res) => res.json())
      .then((data) => {
        if (mounted5) {
          //console.log(data.data);
          var dataset = [{ id: 0, name: "All" }];
          data.data.forEach((element) => {
            dataset.push(element);
          });
          //console.log(dataset)
          setListKeywords(dataset);
        }
      });

    return function cleanup() {
      //mounted = false;
      mounted2 = false;
      //mounted3 = false;
      mounted4 = false;
      mounted5 = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  function getOrganizations() {
    if (typeof listOrganizations !== "undefined") {
      //var items=props.presensiDataLast.data;
      if (listOrganizations !== null) {
        if (listOrganizations.length > 0) {
          return listOrganizations.map((row, index) => {
            //console.log(row.id, index)

            return (
              <MenuItem key={index} value={row?.id}>
                {row?.name}
              </MenuItem>
            );
          });
        }
      } else {
        return <option></option>;
      }
    } else {
      return <option></option>;
    }
  }

  function getYears() {
    if (typeof listYears !== "undefined") {
      //var items=props.presensiDataLast.data;
      if (listYears !== null) {
        if (listYears.length > 0) {
          return listYears.map((row, index) => {
            //console.log(row.id, index)

            return (
              <MenuItem key={index} value={row?.year}>
                {row?.year}
              </MenuItem>
            );
          });
        }
      } else {
        return <option></option>;
      }
    } else {
      return <option></option>;
    }
  }

  function getKeywords() {
    if (typeof listKeywords !== "undefined") {
      //var items=props.presensiDataLast.data;
      if (listKeywords !== null) {
        if (listKeywords.length > 0) {
          return listKeywords.map((row, index) => {
            //console.log(row.id, index)

            return (
              <MenuItem key={index} value={row?.id}>
                {row?.name}
              </MenuItem>
            );
          });
        }
      } else {
        return <option></option>;
      }
    } else {
      return <option></option>;
    }
  }

  function getRowsData() {
    if (typeof data !== "undefined") {
      if (data !== null) {
        if (data.length > 0) {
          return data.map((row, index) => {
            if (index === 0) {
              return (
                <TableRow
                  key={index}
                  className="bgKuning"
                  onClick={(e) => setDataAktif(e, row)}
                  sx={{ cursor: 'pointer', '&:hover': { backgroundColor: '#f5f5f5' } }}
                >
                  <TableCell>{row?.title}</TableCell>
                  <TableCell>{row?.date_publication}</TableCell>
                </TableRow>
              );
            } else {
              return (
                <TableRow
                  key={row?.identifier}
                  className="data"
                  onClick={(e) => setDataAktif(e, row)}
                  sx={{ cursor: 'pointer', '&:hover': { backgroundColor: '#f5f5f5' } }}
                >
                  <TableCell>{row?.title}</TableCell>
                  <TableCell>
                    {row?.date_publication?.replace("T", " ")}
                  </TableCell>
                </TableRow>
              );
            }
          });
        } else {
          return (
            <TableRow>
              <TableCell colSpan={2} sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">
                  {query ? `Tidak ada dataset yang ditemukan untuk "${query}"` : "Tidak ada data tersedia"}
                </Typography>
                {query && (
                  <Typography variant="caption" color="text.secondary">
                    Coba gunakan kata kunci yang berbeda
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          );
        }
      } else {
        return null;
      }
    } else {
      return null;
    }
  }

  function emptyDataset() {
    setMetadata({
      title: "Tidak tersedia",
      abstract: "Tidak tersedia",
      identifier: "Tidak tersedia",
      type: "Tidak tersedia",
      organization: "Tidak tersedia",
      keywords: "Tidak tersedia",
      links: null,
      date_publication: "Tidak tersedia",
    });
    setIdentifier("");
    setLayerName("");
    setUrlThumb(no_thumb);
    setDataAttribute([]);
    setServer("geoserver");
    setUrlWMS("");
    setLayerWMS("");
  }

  function load_years(val) {
    //console.log(data);

    //var result = data.filter(p => {
    //console.log(data);
    var organizations;

    if (idOrganization === 0) {
      organizations = dataAll;
    } else {
      organizations = dataAll.filter(
        (p) => p.organizations.id === parseInt(idOrganization)
      );
    }

    //var result = themes.filter(p => p.organizations.id === parseInt(id));
    var result;
    //console.log(organizations[0]);
    if (val === "All") {
      result = organizations;
    } else {
      //console.log(val)
      result = organizations.filter(
        (p) => parseInt(p.publication_date.substring(0, 4)) === val
      );
    }

    setData(result); //.slice(0, 10));
    setNumberData(result.length);

    if (result.length > 0) {
      setDataAktif(null, result.slice(0, 1)[0]);
    } else {
      emptyDataset();
    }
  }

  function load_keywords(val) {
    var organizations;
    var years;

    if (idOrganization === 0) {
      organizations = dataAll;
    } else {
      organizations = dataAll.filter(
        (p) => p.organizations.id === parseInt(idOrganization)
      );
    }

    if (idYear === "All") {
      years = organizations;
    } else {
      //onsole.log(val)
      years = organizations.filter(
        (p) => parseInt(p.publication_date.substring(0, 4)) === idYear
      );
    }

    //var result = themes.filter(p => p.organizations.id === parseInt(id));
    var result;
    // console.log(organizations[0]);
    if (val === "All") {
      result = years;
    } else {
      //console.log(val)
      result = years.filter((p) =>
        p.keywords.toLowerCase().includes(val.toLowerCase())
      );
    }

    setData(result); //.slice(0, 10));
    setNumberData(result.length);

    if (result.length > 0) {
      setDataAktif(null, result.slice(0, 1)[0]);
    } else {
      emptyDataset();
    }
  }

  function handleSearch(event) {
    const value = event.target.value;
    setQuery(value);
    
    // Untuk traditional search - tidak auto search
    // User harus klik tombol Search untuk melakukan pencarian
  }

  function handleSearch2(key) {
    if (key.length > 2) {
      performSearch(key);
    } else if (key.length === 0) {
      resetToFilteredData();
    }
    setQuery(key);
  }

  function doSearch() {
    var q = document.getElementById("q");
    if (!q) {
      console.warn("Search input element not found");
      return;
    }
    
    var key = q.value;
    performSearch(key);
  }

  const handleSearchInputChange = (event) => {
    const value = event.target.value;
    setQuery(value);
    
    // Clear timeout sebelumnya untuk debouncing
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Real-time search dengan debouncing
    const timeout = setTimeout(() => {
      if (value.length >= 2) {
        performSearch(value);
      } else if (value.length === 0) {
        resetToFilteredData();
      }
    }, 300); // 300ms delay
    
    setSearchTimeout(timeout);
  };

  function performSearch(key) {
    if (!dataAll || dataAll.length === 0) {
      return;
    }
  
    try {
      var organizations;
      var years;
      var keywords;
  
      // Step 1: Filter berdasarkan Organization
      if (idOrganization === 0) {
        organizations = dataAll;
      } else {
        organizations = dataAll.filter(
          (p) => p.organizations && p.organizations.id === parseInt(idOrganization)
        );
      }
  
      // Step 2: Filter berdasarkan Year
      if (idYear === "All") {
        years = organizations;
      } else {
        years = organizations.filter((p) => {
          if (p.publication_date && p.publication_date.length >= 4) {
            return parseInt(p.publication_date.substring(0, 4)) === parseInt(idYear);
          }
          return false;
        });
      }
  
      // Step 3: Filter berdasarkan Keywords
      if (idKeywords === 0) {
        keywords = years;
      } else {
        var raw = listKeywords ? listKeywords.filter((x) => x.id === idKeywords) : [];
        if (raw.length > 0) {
          keywords = years.filter((p) => {
            if (p.keywords && typeof p.keywords === 'string') {
              return p.keywords.toLowerCase().includes(raw[0].name.toLowerCase());
            }
            return false;
          });
        } else {
          keywords = years;
        }
      }
  
      // Step 4: Filter berdasarkan Search Term (Title dan Year dari publikasi)
      var result = keywords;
      if (key && key.trim().length > 0) {
        var searchKey = key.toLowerCase().trim();
        
        var resultQ = result.filter((p) => {
          // Search by title
          var titleMatch = false;
          if (p.title && typeof p.title === 'string') {
            titleMatch = p.title.toLowerCase().includes(searchKey);
          }
          
          // Search by year from publication date
          var yearMatch = false;
          if (p.publication_date && typeof p.publication_date === 'string' && p.publication_date.length >= 4) {
            var pubYear = p.publication_date.substring(0, 4);
            yearMatch = pubYear.includes(searchKey);
          }
          
          // Search by date_publication if available
          var dateMatch = false;
          if (p.date_publication && typeof p.date_publication === 'string') {
            dateMatch = p.date_publication.toLowerCase().includes(searchKey);
          }
          
          // Search by keywords
          var keywordMatch = false;
          if (p.keywords && typeof p.keywords === 'string') {
            keywordMatch = p.keywords.toLowerCase().includes(searchKey);
          }
          
          // Search by organization
          var orgMatch = false;
          if (p.organization && typeof p.organization === 'string') {
            orgMatch = p.organization.toLowerCase().includes(searchKey);
          }
          
          return titleMatch || yearMatch || dateMatch || keywordMatch || orgMatch;
        });
        
        setData(resultQ);
        setNumberData(resultQ.length);
  
        if (resultQ.length > 0) {
          setDataAktif(null, resultQ.slice(0, 1)[0]);
        } else {
          emptyDataset();
        }
      } else {
        // Jika search kosong, tampilkan semua data yang sudah difilter
        setData(result);
        setNumberData(result.length);
        if (result.length > 0) {
          setDataAktif(null, result.slice(0, 1)[0]);
        }
      }
    } catch (error) {
      console.error("Error in performSearch:", error);
      setData([]);
      setNumberData(0);
      emptyDataset();
    }
  }

  function resetToFilteredData() {
    if (!dataAll || dataAll.length === 0) {
      setData([]);
      setNumberData(0);
      return;
    }
  
    try {
      var organizations;
      var years;
      var keywords;
  
      // Filter berdasarkan Organization
      if (idOrganization === 0) {
        organizations = dataAll;
      } else {
        organizations = dataAll.filter(
          (p) => p.organizations && p.organizations.id === parseInt(idOrganization)
        );
      }
  
      // Filter berdasarkan Year
      if (idYear === "All") {
        years = organizations;
      } else {
        years = organizations.filter((p) => {
          if (p.publication_date && p.publication_date.length >= 4) {
            return parseInt(p.publication_date.substring(0, 4)) === parseInt(idYear);
          }
          return false;
        });
      }
  
      // Filter berdasarkan Keywords
      if (idKeywords === 0) {
        keywords = years;
      } else {
        var raw = listKeywords ? listKeywords.filter((x) => x.id === idKeywords) : [];
        if (raw.length > 0) {
          keywords = years.filter((p) => {
            if (p.keywords && typeof p.keywords === 'string') {
              return p.keywords.toLowerCase().includes(raw[0].name.toLowerCase());
            }
            return false;
          });
        } else {
          keywords = years;
        }
      }
  
      setData(keywords);
      setNumberData(keywords.length);
      
      if (keywords.length > 0) {
        setDataAktif(null, keywords.slice(0, 1)[0]);
      } else {
        emptyDataset();
      }
    } catch (error) {
      console.error("Error in resetToFilteredData:", error);
      setData([]);
      setNumberData(0);
    }
  }

  const clearSearch = () => {
    setQuery('');
    
    // Clear timeout jika ada
    if (searchTimeout) {
      clearTimeout(searchTimeout);
      setSearchTimeout(null);
    }
    
    // Clear input field jika menggunakan doSearch
    var q = document.getElementById("q");
    if (q) {
      q.value = '';
    }
    
    // Reset ke data yang sudah difilter
    resetToFilteredData();
  };
  

  function load_aktif(row) {
    if (!row) {
      console.warn("Row data is null or undefined");
      emptyDataset();
      return;
    }
  
    try {
      setMetadata({
        title: row?.title || "Tidak tersedia",
        abstract: row?.abstract || "Tidak tersedia", 
        identifier: row?.identifier || "Tidak tersedia",
        type: row?.type || "Tidak tersedia",
        organization: row?.organization || "Tidak tersedia",
        keywords: row?.keywords || "Tidak tersedia",
        links: row?.links || null,
        date_publication: row?.date_publication || "Tidak tersedia",
      });
  
      setIdentifier(row?.identifier || "");
      setLayerName(row?.title || "Untitled Layer");
      
      // Validasi links sebelum split
      if (!row?.links || typeof row.links !== 'string' || row.links.trim() === '') {
        console.warn("Links tidak valid atau kosong");
        setUrlThumb(no_thumb);
        setDataAttribute([]);
        return;
      }
  
      // Split by comma
      const parts = row.links.split(",");
      
      // Pastikan parts memiliki minimal 4 elemen
      if (parts.length < 4) {
        console.warn("Format links tidak lengkap, parts:", parts.length);
        setUrlThumb(no_thumb);
        setDataAttribute([]);
        return;
      }
  
      // Validasi setiap part tidak kosong
      for (let i = 0; i < 4; i++) {
        if (!parts[i] || parts[i].trim() === '') {
          console.warn(`Part ${i} dari links kosong`);
          setUrlThumb(no_thumb);
          setDataAttribute([]);
          return;
        }
      }
  
      var esri_wms = parts[2].includes("ESRI:ArcGIS:MapServer");
      var esri_image = parts[2].includes("ESRI:ArcGIS:ImageServer");
      var esri_feature = parts[2].includes("ESRI:ArcGIS:FeatureServer");
      var wms = parts[2].includes("OGC:WMS");
      var wfs = parts[2].includes("OGC:WFS");
      var link = parts[2].includes("WWW:LINK");
  
      var thumb;
  
      if (esri_wms > 0) {
        thumb = parts[3] + "/info/thumbnail";
        setServer("esri");
        setUrlWMS(parts[3]);
        setLayerWMS("");
      } else if (esri_image > 0) {
        thumb = parts[3] + "/info/thumbnail";
        setServer("esri");
        setUrlWMS(parts[3]);
        setLayerWMS("");
      } else if (esri_feature) {
        thumb = parts[3] + "/info/thumbnail";
        setServer("esri");
        setUrlWMS(parts[3]);
        setLayerWMS("");
      } else {
        if (wms) {
          thumb = parts[3] + "/reflect?layers=" + parts[0];
          setServer("geoserver");
          setUrlWMS(parts[3].replace("?", ""));
          setLayerWMS(parts[0]);
        }
      }
  
      // Validasi thumb sebelum set
      if (thumb && thumb.trim() !== '') {
        setUrlThumb(thumb);
      } else {
        console.warn("Thumbnail URL tidak valid");
        setUrlThumb(no_thumb);
      }
  
      setDataAttribute(undefined); // Set ke loading state
      
      // Load attribute info dengan error handling
      try {
        if (esri_wms > 0) {
          if (parts[3] && parts[3].trim() !== '') {
            load_info_attribute_esri(parts[3]);
          }
        } else if (esri_image) {
          if (parts[3] && parts[3].trim() !== '') {
            load_info_attribute_esri_image(parts[3]);
          }
        } else if (esri_feature) {
          if (parts[3] && parts[3].trim() !== '') {
            load_info_attribute_esri(parts[3]);
          }
        } else {
          if (wms && parts[3] && parts[3].trim() !== '' && parts[0] && parts[0].trim() !== '') {
            const wfsUrl = parts[3].replace("wms", "wfs");
            load_info_attribute(wfsUrl, parts[0]);
          }
        }
      } catch (error) {
        console.error("Error saat memuat info attribute:", error);
        setDataAttribute([]);
      }
  
    } catch (error) {
      console.error("Error in load_aktif:", error);
      emptyDataset();
      setDataAttribute([]);
    }
  }
  

  function viewSubject(subjects) {
    //console.log(subjects);
    return subjects;
    /*
    if (subjects) {
      var s = JSON.parse(subjects);
      if (s) {
        var list = [];
        s.forEach(function (x) {
          //console.log(x.keywords);
          x.keywords.forEach(function (y) {
            list.push(y);
          });
        });
        //console.log(s[0].keywords);
        //console.log(s[0].keywords.join(", "));
        //console.log(list)
        if (list) return list.join(", ");
        else return "";
      }
    }*/
  }

  function load_info_attribute_esri(url) {
    if (!url) {
      console.warn("URL kosong untuk load_info_attribute_esri");
      setDataAttribute([]);
      return;
    }
  
    const requestOptions = {
      method: "GET",
    };
    
    var url_replace = url + "/0?f=pjson";
    
    fetch(url_replace, requestOptions)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data && data.fields) {
          setDataAttribute(data.fields);
        } else {
          console.warn("ESRI fields tidak valid:", data);
          setDataAttribute([]);
        }
      })
      .catch((error) => {
        console.error("Error fetching ESRI attribute info:", error);
        setDataAttribute([]);
      });
  }
  function load_info_attribute_esri_image(url) {
    const requestOptions = {
      method: "GET",
    };
    var url_replace = url + "?f=pjson";
    //https://geoservices.big.go.id/raster/rest/services/IMAGERY/CTSRT_2019_SUMUT1/ImageServer?f=pjson

    fetch(url_replace, requestOptions)
      .then((res) => res.json())
      .then((data) => {
        //console.log(data.fields)
        setDataAttribute(data.fields);
      });
  }

  function load_info_attribute(url, name) {
    if (!url || !name) {
      console.warn("URL atau name kosong untuk load_info_attribute");
      setDataAttribute([]);
      return;
    }
  
    const requestOptions = {
      method: "GET",
    };
    
    var url_replace =
      url +
      "?SERVICE=WFS&REQUEST=DescribeFeatureType&VERSION=2.0.0&typeName=" +
      name +
      "&featureID=1&outputFormat=application/json";
  
    fetch(url_replace, requestOptions)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data && data.featureTypes && data.featureTypes[0] && data.featureTypes[0].properties) {
          setDataAttribute(data.featureTypes[0].properties);
        } else {
          console.warn("Data attribute tidak valid:", data);
          setDataAttribute([]);
        }
      })
      .catch((error) => {
        console.error("Error fetching attribute info:", error);
        setDataAttribute([]);
      });
  }
  

  function getRowsAttribute() {
    if (typeof dataAttribute === "undefined") {
      // Loading state - tampilkan skeleton rows
      return Array.from({ length: 5 }, (_, index) => (
        <TableRow key={`loading-${index}`}>
          <TableCell>
            <div style={{ 
              height: '20px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              animation: 'pulse 1.5s ease-in-out infinite'
            }} />
          </TableCell>
          <TableCell>
            <div style={{ 
              height: '20px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              animation: 'pulse 1.5s ease-in-out infinite'
            }} />
          </TableCell>
          <TableCell>
            <div style={{ 
              height: '20px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              animation: 'pulse 1.5s ease-in-out infinite'
            }} />
          </TableCell>
          <TableCell>
            <div style={{ 
              height: '20px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              animation: 'pulse 1.5s ease-in-out infinite'
            }} />
          </TableCell>
          <TableCell>
            <div style={{ 
              height: '20px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              animation: 'pulse 1.5s ease-in-out infinite'
            }} />
          </TableCell>
          <TableCell></TableCell>
        </TableRow>
      ));
    }
    
    if (dataAttribute !== null) {
      if (dataAttribute.length > 0) {
        return dataAttribute.map((row, index) => {
          // Cari deskripsi dari JSON berdasarkan nama atribut
          const descObj = kugiAtribut.find(item => item.name === row.name);
          const description = descObj ? descObj.description : '-';
          const alias = descObj ? descObj.alias : '-';

          return (
            <TableRow key={"att" + index}>
              <TableCell></TableCell>
              <TableCell>{row?.name}</TableCell>
              <TableCell>{alias}</TableCell>
              <TableCell>{row?.type}</TableCell>
              <TableCell>{description}</TableCell>
              <TableCell></TableCell>
            </TableRow>
          );
        });
      } else {
        return (
          <TableRow key={99}>
            <TableCell colSpan={6}>Atribut data tidak ditemukan</TableCell>
          </TableRow>
        );
      }
    } else {
      return (
        <TableRow key={99}>
          <TableCell colSpan={6}>Atribut data tidak ditemukan</TableCell>
        </TableRow>
      );
    }
  }

  return (
    <DContainer id="dataContainer">
      <Card>
        <Box
          sx={{
            width: "100%",
            minHeight: "auto",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "5px",
              padding: "10px 10px 0px 10px",
            }}
          >
            <Typography
              gutterBottom
              variant="h4"
              component="div"
              sx={{ color: "#000" }}
            >
              Penjelajah Data Geospasial
            </Typography>
            <IconButton size="small" onClick={handleCloseData}>
              <Close />
            </IconButton>
          </Box>
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Divider />
            <Wrapper>
              <LeftContent>
              {/* <Filter>
                <Title>Filtering</Title>
                <FormContainer
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-around",
                    minHeight: "35vh",
                  }}
                >
                  <FormInput>
                    <Label>Study Area</Label>
                    <EntryMiddle>
                      <BootstrapInput
                        defaultValue={labelArea}
                        disabled
                        fullWidth
                      />
                    </EntryMiddle>
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={() => setSelectArea(true)}
                    >
                      Change
                    </Button>
                  </FormInput>
                  <FormInput>
                    <Label>Organization</Label>
                    <Entry>
                      <TextField
                        id="outlined-select-currency"
                        select
                        value={idOrganization}
                        onChange={handleChangeOrganization}
                        variant="outlined"
                        size="small"
                        fullWidth
                      >
                        {getOrganizations()}
                      </TextField>
                    </Entry>
                  </FormInput>
                  <FormInput>
                    <Label>Year</Label>
                    <Entry>
                      <TextField
                        id="outlined-select-currency"
                        select
                        value={idYear}
                        onChange={handleChangeYear}
                        variant="outlined"
                        size="small"
                        fullWidth
                      >
                        {getYears()}
                      </TextField>
                    </Entry>
                  </FormInput>
                  <FormInput>
                    <Label>Keywords</Label>
                    <Entry>
                      <TextField
                        id="outlined-select-currency"
                        select
                        value={idKeywords}
                        onChange={handleChangeKeywords}
                        variant="outlined"
                        size="small"
                        fullWidth
                      >
                        {getKeywords()}
                      </TextField>
                    </Entry>
                  </FormInput>
                  <FormInput>
                    <Label>Title Search (Any text)</Label>
                    <Entry> 
                      <BootstrapInput 
                        placeholder="type title" 
                        id="q" 
                        fullWidth 
                        autoComplete="off"
                        value={query}
                        onChange={handleSearch}
                      />
                    </Entry>
                  </FormInput>
                  <FormInputRight>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      size="small" 
                      onClick={doSearch}
                      sx={{ mr: 1 }}
                    >
                      Search
                    </Button>
                    <Button 
                      variant="outlined" 
                      color="secondary" 
                      size="small" 
                      onClick={clearSearch}
                    >
                      Clear
                    </Button>
                  </FormInputRight>
                </FormContainer>
              </Filter> */}
                <AvailableDataset>
                  <Title>Dataset Tersedia ({numberData})</Title>
                  <Box sx={{ mb: 2 }}>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="cari berdasarkan judul, tahun, kata kunci, atau organisasi..."
                      value={query}
                      onChange={handleSearchInputChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon sx={{ color: 'text.secondary' }} />
                          </InputAdornment>
                        ),
                        endAdornment: query && (
                          <InputAdornment position="end">
                            <IconButton
                              size="small"
                              onClick={clearSearch}
                              edge="end"
                            >
                              <ClearIcon />
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          '&:hover fieldset': {
                            borderColor: 'primary.main',
                          },
                        },
                      }}
                    />
                  </Box>
                  <TableContainer 
                    style={{ 
                      maxHeight: window.innerWidth <= 768 ? 200 : 250 
                    }} 
                    className="pointer"
                    sx={{ 
                          border: '1px solid #e0e0e0', 
                          // borderRadius: 1 
                        }}
                  >
                    <Table stickyHeader size="small" aria-label="a dense table">
                      <TableHead color="#ddd">
                        <TableRow key={999}>
                          <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 'bold' }}>
                            Judul
                          </TableCell>
                          <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 'bold' }}>
                            Waktu Publikasi
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {getRowsData()}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {query && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        {data && data.length > 0 ? (
                          `Menampilkan ${data.length} hasil untuk "${query}"`
                        ) : (
                          `Tidak ditemukan hasil untuk "${query}"`
                        )}
                      </Typography>
                    </Box>
                  )}
                </AvailableDataset>
              </LeftContent>
              <RightContent>
                <Metadata>
                  <Description>
                    <Title>Metadata</Title>
                    <p style={{ margin: "0px 0px 5px 0px" }}>
                      Judul: {metadata.title}
                    </p>
                    <p style={{ margin: "0px 0px 5px 0px" }}>
                      Tipe: {metadata.type}
                    </p>
                    <p style={{ margin: "0px 0px 5px 0px" }}>
                      Organisasi: {metadata.organization}{" "}
                    </p>
                    <p style={{ margin: "0px 0px 5px 0px" }}>
                      Kata Kunci:
                      <br />
                      {
                        viewSubject(metadata.keywords)
                        //console.log(metadata)
                      }
                    </p>
                    {/*
                                    {
                                    whiteSpace: 'nowrap',
                                    width: '250px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                    }
                                    */}
                    <p
                      style={{
                        maxHeight: "80px",
                        overflowY: "auto",
                        margin: "0px 0px 5px 0px",
                      }}
                    >
                      Abstract:
                      <br />
                      {metadata.abstract}
                    </p>
                  </Description>
                  <Thumbnail>
                    <p style={{ fontWeight: "bold" }}>Map Preview</p>
                    <img
                      src={urlThumb}
                      alt="preview"
                      width="150"
                      height="80"
                      style={{ border: "1px solid #ccc" }}
                      onError={(e) => {
                        e.target.src = no_thumb;
                      }}
                    />
                  </Thumbnail>
                </Metadata>
                <Attribute>
                  <Title>Atribut Data ({dataAttribute?.length || 0})</Title>
                  <TableContainer 
                    style={{ 
                      maxHeight: window.innerWidth <= 768 ? 200 : 240,
                      minHeight: window.innerWidth <= 768 ? 200 : 240,
                      transition: 'none' // Disable transition untuk mencegah jumping
                    }}
                    sx={{ 
                          border: '1px solid #e0e0e0', 
                          // borderRadius: 1 
                        }}
                  >
                    <Table stickyHeader size="small" aria-label="a dense table">
                      <TableHead color="#ddd">
                        <TableRow key={999}>
                          <TableCell>#</TableCell>
                          <TableCell>Nama</TableCell>
                          <TableCell>Alias</TableCell>
                          <TableCell>Tipe</TableCell>
                          <TableCell>Deskripsi</TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {getRowsAttribute()}
                         {/*
                            attr.map((att) => (
                            <TableRow key={att.id}>
                                <TableCell> </TableCell>
                                <TableCell>{att.name}</TableCell>
                                <TableCell>{att.type}</TableCell>
                            </TableRow>
                            ))
                            */}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Attribute>
              </RightContent>
            </Wrapper>
            <Divider />
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", md: "row" },
                justifyContent: "end",
                alignItems: "center",
                padding: "10px",
                gap: "10px"
              }}
            >
              <Box sx={{ 
                width: { xs: "100%", md: "80%" }, 
                display: "flex",
                flexDirection: { xs: "column", md: "row" },
                gap: "10px"
              }}>
                <CustomButton
                  onClick={handleCloseData}
                  size="large"
                  variant="outlined"
                  sx={{ width: { xs: "100%", md: "auto" } }}
                >
                  Kembali
                </CustomButton>
                <CustomButton
                  onClick={addAndKeep}
                  size="large"
                  variant="outlined"
                  sx={{ width: { xs: "100%", md: "auto" } }}
                >
                  Tambahkan ke peta dan lanjutkan jelajah
                </CustomButton>
                <CustomButton
                  onClick={addAndGo}
                  size="large"
                  variant="outlined"
                  sx={{ width: { xs: "100%", md: "auto" } }}
                >
                  Tambahkan ke peta dan akhiri jelajah
                </CustomButton>
              </Box>
            </Box>
          </Box>
        </Box>
      </Card>
    </DContainer>
  );
};

export default DataContainer;
