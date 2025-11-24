import React, { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink as RouterLink } from "react-router-dom";
import {
  Box,
  Typography,
  Card,
  Grid,
  Divider,
  Button,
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

import {
  retrieveAll,
} from "src/redux/actions/dataPemeriksaan";
import DataDialog from "./DataDialog";
import PerbaikanDataDialog from "./PerbaikanDataDialog";
import environment from "src/config/environment";

function KategoriTab() {
  const theme = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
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

  // Fetch data with pagination and search using retrieveAll
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      console.log('Fetching all data with parameters:', {
        page,
        rowsPerPage,
        keyword
      });
  
      const result = await dispatch(
        retrieveAll({
          page,
          size: rowsPerPage,
          keyword,
        })
      );
      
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
  }, [dispatch, page, rowsPerPage, keyword]);

  // Load data on component mount or when parameters change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
        size: rowsPerPage
      });
      
      dispatch(
        retrieveAll({
          page: 0,
          size: rowsPerPage,
          keyword: value,
        })
      );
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
                          dispatch(
                            retrieveAll({
                              page: 0,
                              size: rowsPerPage,
                              keyword: "",
                            })
                          );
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

            <Divider />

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
                        {keyword 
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