import React, { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink as RouterLink } from "react-router-dom";
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  Grid,
  ListItem,
  List,
  ListItemText,
  Divider,
  Button,
  ListItemAvatar,
  Avatar,
  Switch,
  CardHeader,
  Tooltip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TableContainer,
  useTheme,
  styled,
  CardContent,
  TextField, 
  InputAdornment, 
  CircularProgress,
  Chip,
} from "@mui/material";

import DoneTwoToneIcon from "@mui/icons-material/DoneTwoTone";
import EditTwoToneIcon from "@mui/icons-material/EditTwoTone";
import DeleteTwoToneIcon from "@mui/icons-material/DeleteTwoTone";
import { format, subHours, subWeeks, subDays, parseISO } from "date-fns";
import AddTwoToneIcon from "@mui/icons-material/AddTwoTone";
import DownloadTwoToneIcon from "@mui/icons-material/DownloadTwoTone";
import RefreshIcon from "@mui/icons-material/Refresh";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import SearchIcon from '@mui/icons-material/Search';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';

import { retrieve } from "src/redux/actions/kategoriTematik";
import { retrieveProdusenKategori } from "src/redux/actions/produsen";
import {
  retrieveAllProdusen,
  retrieveAllProdusenUser,
  retrieveAllProdusenUserPaginated,
  retrieveAllProdusenPaginated,
} from "src/redux/actions/dataPemeriksaan";
import DataDialog from "./DataDialog";
import PerbaikanDataDialog from "./PerbaikanDataDialog";
import environment from "src/config/environment";

function KategoriTab() {
  const theme = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
  const [openPerbaikan, setOpenPerbaikan] = useState(false);
  const [openPerbaikanData, setOpenPerbaikanData] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);

  const initialConfig = {
    data: null,
    produsen: null,
    title: "Tambah Data Produsen Baru",
    mode: "add",
    action: "Simpan",
    description:
      "Silahkan isi form berikut untuk menambahkan Data Produsen baru.",
  };

  const initialConfigPerbaikanData = {
    data: null,
    title: "Perbaikan Data Produsen",
  };
  const [config, setConfig] = useState(initialConfig);

  const [configPerbaikanData, setConfigPerbaikanData] = useState(
    initialConfigPerbaikanData
  );

  const dispatch = useDispatch();

  const datas = useSelector((state) => state.data_pemeriksaan);
  const { user: currentUser } = useSelector((state) => state.auth);
  const kategoris = useSelector((state) => state.kategoriTematik);
  //console.log("datas", datas);

  const [listKategori, setListKategori] = useState([]);
  const [selectedKategori, setSelectedKategori] = useState(
    "Pilih Kategori Unsur"
  );
  const [listProdusen, setListProdusen] = useState([]);
  const [selectedProdusen, setSelectedProdusen] = useState(
    "Pilih Produsen Data Geospasial"
  );
  const [produsen, setProdusen] = useState(null);

  // Fetch data with pagination and search
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Safe access to produsen UUID and currentUser
      const produsenUuid = produsen?.uuid !== "0" ? produsen?.uuid : "0";
      const userUuid = currentUser?.uuid || "";
      
      console.log('Fetching data with parameters:', {
        userUuid,
        page,
        rowsPerPage,
        keyword,
        produsenUuid
      });
  
      let result;
      if (currentUser?.roles?.includes("ROLE_PRODUSEN")) {
        // For produsen role, use user's UUID
        result = await dispatch(
          retrieveAllProdusenUserPaginated(userUuid, {
            page,
            size: rowsPerPage,
            keyword,
          })
        );
      } else if (
        currentUser?.roles?.includes("ROLE_ADMIN") ||
        currentUser?.roles?.includes("ROLE_WALIDATA")
      ) {
        // For admin/walidata, use selected produsen UUID
        result = await dispatch(
          retrieveAllProdusenPaginated(produsenUuid, {
            page,
            size: rowsPerPage,
            keyword,
          })
        );
      }
      
      if (result) {
        console.log('Fetch successful. Records count:', result.records?.length || 0);
      } else {
        console.warn('Fetch completed but no result returned');
      }
      
      return result;
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, [dispatch, page, rowsPerPage, keyword, currentUser, produsen]);

  // Load data on component mount or when parameters change
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Initial data load and filter options
  useEffect(() => {
    if (
      currentUser.roles.includes("ROLE_ADMIN") ||
      currentUser.roles.includes("ROLE_WALIDATA")
    ) {
      dispatch(retrieve());
      dispatch(retrieveProdusenKategori("0"));

      var list = [];
      list.push({ uuid: "0", name: "Pilih Produsen Data Geospasial" });
      setListProdusen(list);
    } else if (currentUser.roles.includes("ROLE_PRODUSEN")) {
      fetchData();
    }
  }, []);

  useEffect(() => {
    if (kategoris.length > 0) {
      var list = [];
      list.push({ uuid: "0", name: "Pilih Kategori Unsur" });
      kategoris.map((provinsi) => {
        list.push(provinsi);
      });
      setListKategori(list);
    }
  }, [kategoris]);

  const handleKategoriChange = (e) => {
    let value = null;
    value = e.target.value;

    if (value !== "Pilih Kategori Unsur") {
      // Find the selected kategori object
      const selectedKategoriObj = kategoris.find(el => el.name === value);
      
      if (!selectedKategoriObj) {
        console.error("Selected kategori not found in list");
        return;
      }
      
      setSelectedKategori(value);
      
      // Clear existing data while loading
      setLoading(true);
      
      // Reset search and pagination
      setKeyword("");
      setPage(0);

      dispatch(retrieveProdusenKategori(selectedKategoriObj.uuid))
        .then((datas) => {
          var list = [];
          list.push({ uuid: "0", name: "Pilih Produsen Data Geospasial" });
          
          if (datas && Array.isArray(datas)) {
            datas.forEach((data) => {
              list.push(data);
            });
          }
          
          setListProdusen(list);
          
          // Clear produsen selection
          setProdusen(null);
          setConfig(prevConfig => ({ ...prevConfig, produsen: null }));
          setSelectedProdusen("Pilih Produsen Data Geospasial");
          
          // Clear the data display until a produsen is selected
          dispatch({
            type: "RETRIEVE_DATA_PEMERIKSAAN_SUCCESS",
            payload: { records: [], totalItems: 0, totalPages: 0, currentPage: 0 }
          });
          
          setLoading(false);
        })
        .catch((e) => {
          console.error("Error fetching produsen for kategori:", e);
          setLoading(false);
        });
    } else {
      // Clear kategori selection
      setSelectedKategori(value);
      
      // Reset search and pagination
      setKeyword("");
      setPage(0);
      
      // Clear existing data while loading
      setLoading(true);
      
      dispatch(retrieveProdusenKategori("0"))
        .then(() => {
          var list = [];
          list.push({ uuid: "0", name: "Pilih Produsen Data Geospasial" });
          setListProdusen(list);
          setProdusen(null);
          setConfig(prevConfig => ({ ...prevConfig, produsen: null }));
          setSelectedProdusen("Pilih Produsen Data Geospasial");
          
          // Clear the data display
          dispatch({
            type: "RETRIEVE_DATA_PEMERIKSAAN_SUCCESS",
            payload: { records: [], totalItems: 0, totalPages: 0, currentPage: 0 }
          });
          
          setLoading(false);
        })
        .catch((e) => {
          console.error("Error clearing produsen list:", e);
          setLoading(false);
        });
    }
  };

  const handleProdusenChange = (e) => {
    let value = null;
    value = e.target.value;

    if (value !== "Pilih Produsen Data Geospasial") {
      // Find the selected produsen object
      const selectedProdusenObj = listProdusen.find(el => el.name === value);
      
      if (!selectedProdusenObj) {
        console.error("Selected produsen not found in list");
        return;
      }
      
      // Update state in a single batch to prevent race conditions
      setSelectedProdusen(value);
      setConfig(prevConfig => ({ ...prevConfig, produsen: selectedProdusenObj }));
      
      // Important: set produsen first, then fetch data directly
      // This ensures we're using the correct produsen UUID
      setProdusen(selectedProdusenObj);
      
      // Reset pagination and search when changing filters
      setKeyword("");
      setPage(0);
      
      console.log("Selected produsen:", selectedProdusenObj);
      
      // Directly fetch data with the new produsen UUID
      dispatch(
        retrieveAllProdusenPaginated(selectedProdusenObj.uuid, {
          page: 0,
          size: rowsPerPage,
          keyword: "",
        })
      ).then(result => {
        console.log("Fetched data for produsen:", result);
      }).catch(error => {
        console.error("Error fetching data for produsen:", error);
      });
      
    } else {
      // Clear produsen selection
      setSelectedProdusen(value);
      setConfig(prevConfig => ({ ...prevConfig, produsen: null }));
      setProdusen(null);
      
      // Reset pagination and search when clearing filters
      setKeyword("");
      setPage(0);
      
      // Directly fetch data with default UUID "0"
      dispatch(
        retrieveAllProdusenPaginated("0", {
          page: 0,
          size: rowsPerPage,
          keyword: "",
        })
      ).then(result => {
        console.log("Fetched data with cleared filters:", result);
      }).catch(error => {
        console.error("Error fetching data with cleared filters:", error);
      });
    }
  };

  const handleClickAdd = () => {
    setConfig(initialConfig);
    setOpen(true);
  };

  const handleClickPerbaikanData = (data) => {
    console.log(data);
    setConfigPerbaikanData({
      data: data,
      title:
        "Perbaikan Data Produsen " +
        data.dataProdusen.tematik.name +
        " (" +
        data.dataProdusen.deskripsi +
        ")",
    });
    setOpenPerbaikanData(true);
  };

  const handleClickDelete = (data) => {
    setConfig({
      data: data,
      title: "Hapus Kategori",
      mode: "delete",
      action: "Hapus",
      description: "Anda yakin akan menghapus Kategori?",
    });
    setOpen(true);
  };

  const handleClickPeriksa = (data) => {
    setConfig({
      data: data,
      title: "Periksa Data Produsen (" + data.dataProdusen.deskripsi + ")",
      mode: "periksa",
      action: "Simpan",
      description:
        "Silahkan isi form berikut untuk mengubah status Data Produsen.",
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    // Refresh data after closing dialog
    fetchData();
  };

  const handleClosePerbaikanData = () => {
    setOpenPerbaikanData(false);
    // Refresh data after closing dialog
    fetchData();
  };

  // Search handler with debounce
  const [searchTimeout, setSearchTimeout] = useState(null);
  
  const handleSearchChange = (event) => {
    const value = event.target.value;
    
    // Update the search keyword state
    setKeyword(value);
    
    // Reset to first page when searching
    setPage(0);
    
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Set a new timeout to trigger the search
    const timeoutId = setTimeout(() => {
      // Log the search parameters for debugging
      console.log("Searching with:", {
        keyword: value,
        page: 0,
        size: rowsPerPage,
        produsenUuid: produsen?.uuid || "0"
      });
      
      // Determine which API to call based on user role
      if (currentUser?.roles?.includes("ROLE_PRODUSEN")) {
        dispatch(
          retrieveAllProdusenUserPaginated(currentUser.uuid, {
            page: 0,
            size: rowsPerPage,
            keyword: value,
          })
        );
      } else if (
        currentUser?.roles?.includes("ROLE_ADMIN") ||
        currentUser?.roles?.includes("ROLE_WALIDATA")
      ) {
        const produsenUuid = produsen?.uuid !== "0" ? produsen?.uuid : "0";
        
        dispatch(
          retrieveAllProdusenPaginated(produsenUuid, {
            page: 0,
            size: rowsPerPage,
            keyword: value,
          })
        );
      }
    }, 300);
    
    setSearchTimeout(timeoutId);
  };

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
    // fetchData will be triggered by useEffect due to page dependency
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0); // Reset to first page when changing rows per page
    // fetchData will be triggered by useEffect due to rowsPerPage dependency
  };

  // Handle refresh button click
  const handleRefresh = () => {
    fetchData();
  };
  
  return (
    <Grid container spacing={3}>
      {currentUser.roles.includes("ROLE_ADMIN") ||
      currentUser.roles.includes("ROLE_WALIDATA") ? (
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography
                sx={{ fontSize: 14 }}
                color="text.secondary"
                gutterBottom
              >
                Filter
              </Typography>
              <FormControl fullWidth variant="outlined" sx={{ mt: 1 }}>
                <InputLabel>Kategori</InputLabel>
                <Select
                  value={selectedKategori ?? ""}
                  onChange={handleKategoriChange}
                  label="Provinsi"
                  autoWidth
                >
                  {listKategori.length > 0 ? (
                    listKategori.map((provinsi) => (
                      <MenuItem key={provinsi.uuid} value={provinsi.name}>
                        {provinsi.name}
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem key={0} value={"Pilih Kategori Unsur"}>
                      {"Pilih Kategori Unsur"}
                    </MenuItem>
                  )}
                </Select>
              </FormControl>
              <FormControl fullWidth variant="outlined" sx={{ mt: 1 }}>
                <InputLabel>Produsen</InputLabel>
                <Select
                  value={selectedProdusen ?? ""}
                  onChange={handleProdusenChange}
                  label="Produsen"
                  autoWidth
                >
                  {listProdusen.length > 0 ? (
                    listProdusen.map((eksternal) => (
                      <MenuItem key={eksternal.uuid} value={eksternal.name}>
                        {eksternal.name}
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem key={0} value={"Pilih Produsen Data Geospasial"}>
                      {"Pilih Produsen Data Geospasial"}
                    </MenuItem>
                  )}
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>
      ) : (
        ""
      )}
      <Grid item xs={12}>
        <Card>
          <CardContent>
  {/* Search and Refresh Controls */}
  <Box sx={{ 
    display: 'flex', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    mb: 2 
  }}>
    <TextField
      placeholder="Cari berdasarkan deskripsi atau nama tematik..."
      variant="outlined"
      size="small"
      value={keyword}
      onChange={handleSearchChange}
      sx={{ minWidth: 300 }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon />
          </InputAdornment>
        ),
        endAdornment: keyword && (
          <InputAdornment position="end">
            <IconButton
              aria-label="clear search"
              onClick={() => {
                // Clear the search field
                setKeyword("");
                setPage(0);
                
                // Explicitly fetch data with empty keyword
                if (currentUser?.roles?.includes("ROLE_PRODUSEN")) {
                  dispatch(
                    retrieveAllProdusenUserPaginated(currentUser.uuid, {
                      page: 0,
                      size: rowsPerPage,
                      keyword: "",
                    })
                  );
                } else if (
                  currentUser?.roles?.includes("ROLE_ADMIN") ||
                  currentUser?.roles?.includes("ROLE_WALIDATA")
                ) {
                  const produsenUuid = produsen?.uuid !== "0" ? produsen?.uuid : "0";
                  
                  dispatch(
                    retrieveAllProdusenPaginated(produsenUuid, {
                      page: 0,
                      size: rowsPerPage,
                      keyword: "",
                    })
                  );
                }
              }}
              edge="end"
              size="small"
            >
              <Typography variant="caption">×</Typography>
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
    <Button
      variant="outlined"
      startIcon={<RefreshIcon />}
      onClick={handleRefresh}
    >
      Refresh
    </Button>
  </Box>

            {/* Table Container with Loading */}
            <TableContainer sx={{ position: 'relative', minHeight: 200 }}>
              {loading && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(255, 255, 255, 0.7)',
                    zIndex: 1,
                  }}
                >
                  <CircularProgress />
                </Box>
              )}
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Nama Data</TableCell>
                    <TableCell>Deskripsi</TableCell>
                    <TableCell>Waktu Upload</TableCell>
                    <TableCell align="center">Keterangan Referensi</TableCell>
                    <TableCell align="center">Metadata</TableCell>
                    <TableCell align="center">File</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell align="center">Dokumen Penjaminan Kualitas</TableCell>
                    <TableCell align="center">Review Penilaian</TableCell>
                    
                    {currentUser.roles.includes("ROLE_ADMIN") ||
                    currentUser.roles.includes("ROLE_WALIDATA") ||
                    currentUser.roles.includes("ROLE_PRODUSEN") ? (
                      <TableCell align="center">Aksi</TableCell>
                    ) : (
                      ""
                    )}
                  </TableRow>
                </TableHead>
                {/* Table Body */}
                <TableBody>
                  {!loading && (!datas.records || datas.records.length === 0) ? (
                    <TableRow key={0}>
                      <TableCell colSpan={9} align="center">
                        {currentUser.roles.includes("ROLE_ADMIN") ||
                        currentUser.roles.includes("ROLE_WALIDATA")
                          ? selectedProdusen === "Pilih Produsen Data Geospasial" && !keyword
                            ? "Silakan pilih filter terlebih dahulu"
                            : keyword 
                              ? `Tidak ada data yang cocok dengan pencarian "${keyword}"`
                              : "Data tidak ditemukan"
                          : keyword
                            ? `Tidak ada data yang cocok dengan pencarian "${keyword}"`
                            : "Data tidak ditemukan"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    datas.records && datas.records.map((data) => (
                      <TableRow key={data.id} hover>
                        <TableCell>
                          {data.dataProdusen?.tematik?.name}
                        </TableCell>
                        <TableCell>{data.dataProdusen?.deskripsi}</TableCell>

                        <TableCell>
                          {format(
                            parseISO(data.createdAt),
                            "dd MMMM, yyyy - h:mm:ss a"
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip placement="top" title="Unduh Dokumen" arrow>
                            <IconButton
                              sx={{
                                "&:hover": {
                                  background: theme.colors.error.lighter,
                                },
                                color: theme.palette.error.main,
                              }}
                              color="inherit"
                              size="small"
                              component={RouterLink}
                              to={
                                environment.api +
                                "/data-produsen/unduhReferensi/" +
                                data.dataProdusen.uuid
                              }
                            >
                              <DownloadTwoToneIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip placement="top" title="Unduh Metadata" arrow>
                            <IconButton
                              sx={{
                                "&:hover": {
                                  background: theme.colors.error.lighter,
                                },
                                color: theme.palette.error.main,
                              }}
                              color="inherit"
                              size="small"
                              component={RouterLink}
                              to={
                                environment.api +
                                "/data-produsen/unduhMetadata/" +
                                data.dataProdusen.uuid
                              }
                            >
                              <DownloadTwoToneIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip placement="top" title="Unduh File" arrow>
                            <IconButton
                              sx={{
                                "&:hover": {
                                  background: theme.colors.error.lighter,
                                },
                                color: theme.palette.error.main,
                              }}
                              color="inherit"
                              size="small"
                              component={RouterLink}
                              to={
                                environment.api +
                                "/data-produsen/unduhFile/" +
                                data.dataProdusen.uuid
                              }
                            >
                              <DownloadTwoToneIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell>{data.statusPemeriksaan.name}</TableCell>
                        <TableCell align="center">
                          {(currentUser.roles.includes("ROLE_ADMIN") ||
                            currentUser.roles.includes("ROLE_WALIDATA") ||
                            currentUser.roles.includes("ROLE_PRODUSEN")) &&
                          data.statusPemeriksaan.id > 1 ? (
                            <Tooltip placement="top" title="Unduh Dokumen Penjaminan Kualitas" arrow>
                              <IconButton
                                sx={{
                                  "&:hover": {
                                    background: theme.colors.error.lighter,
                                  },
                                  color: theme.palette.error.main,
                                }}
                                color="inherit"
                                size="small"
                                component={RouterLink}
                                to={
                                  environment.api +
                                  "/data-pemeriksaan/unduhFile/" +
                                  data.uuid
                                }
                              >
                                <DownloadTwoToneIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
                          )}
                        </TableCell>
                        
                        <TableCell align="center">
                          {data?.indikator && Object.keys(data.indikator).length > 0 ? (
                            <Tooltip
                              arrow
                              placement="top"
                              componentsProps={{
                                tooltip: {
                                  sx: {
                                    bgcolor: 'background.paper',
                                    color: 'text.primary',
                                    boxShadow: 1,
                                    p: 1,
                                    fontSize: '0.8rem',
                                    width: 'auto',
                                    maxWidth: 'none',
                                    whiteSpace: 'nowrap'
                                  }
                                }
                              }}
                              title={
                                <Box>
                                  {Object.entries(data.indikator).map(([key, value]) => (
                                    <div key={key}>
                                      <strong>{key}</strong>: {value}
                                    </div>
                                  ))}
                                </Box>
                              }
                            >
                              <Chip 
                                label="Lihat Indikator" 
                                size="small" 
                                color="primary" 
                                variant="outlined"
                              />
                            </Tooltip>
                          ) : (
                            ""
                          )}
                        </TableCell>

                        <TableCell align="center">
                          {data.statusPemeriksaan.id == 1 ? (
                            currentUser.roles.includes("ROLE_ADMIN") ||
                            currentUser.roles.includes("ROLE_WALIDATA") ? (
                              <Tooltip
                                placement="top"
                                title="Periksa Data Produsen"
                                arrow
                              >
                                <IconButton
                                  sx={{
                                    "&:hover": {
                                      background: theme.colors.error.lighter,
                                    },
                                    color: theme.palette.error.main,
                                  }}
                                  color="inherit"
                                  size="small"
                                  onClick={() => handleClickPeriksa(data)}
                                >
                                  <FactCheckIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              ""
                            )
                          ) : data.statusPemeriksaan.id == 2 ? (
                            <Tooltip
                              placement="top"
                              title="Lihat Data Perbaikan"
                              arrow
                            >
                              <Button
                                sx={{ mt: { xs: 2, md: 0 }, mr: 1 }}
                                variant="outlined"
                                onClick={() => handleClickPerbaikanData(data)}
                              >
                                Data Perbaikan
                              </Button>
                            </Tooltip>
                          ) : (
                            "OK"
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            
            {/* Pagination */}
            <TablePagination
              component="div"
              count={datas.totalItems || 0}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[10, 25, 50, 100]}
              labelRowsPerPage="Baris per halaman:"
              labelDisplayedRows={({ from, to, count }) => 
                `${from}-${to} dari ${count !== -1 ? count : `lebih dari ${to}`}`
              }
            />
          </CardContent>
          <DataDialog open={open} onClose={handleClose} config={config} />
          <PerbaikanDataDialog
            open={openPerbaikanData}
            onClose={handleClosePerbaikanData}
            config={configPerbaikanData}
          />
        </Card>
      </Grid>
    </Grid>
  );
}

export default KategoriTab;