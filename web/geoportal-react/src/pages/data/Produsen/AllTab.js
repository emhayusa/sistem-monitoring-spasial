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
} from "@mui/material";

import DoneTwoToneIcon from "@mui/icons-material/DoneTwoTone";
import EditTwoToneIcon from "@mui/icons-material/EditTwoTone";
import DeleteTwoToneIcon from "@mui/icons-material/DeleteTwoTone";
import { format, subHours, subWeeks, subDays, parseISO } from "date-fns";
import AddTwoToneIcon from "@mui/icons-material/AddTwoTone";
import DownloadTwoToneIcon from "@mui/icons-material/DownloadTwoTone";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from '@mui/icons-material/Search';

import {
  retrieveAll,
} from "src/redux/actions/dataProdusen";
import environment from "src/config/environment";

import DataDialog from "./DataDialog";

function KategoriTab() {
  const theme = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState(null);

  const label = "Produsen";
  const initialConfig = {
    data: null,
    produsen: null,
    title: `Tambah Data ${label} baru`,
    mode: "add",
    action: "Simpan",
    description: "Silahkan isi form berikut untuk menambahkan Data Produsen baru.",
  };
  const [config, setConfig] = useState(initialConfig);
  
  const datas = useSelector((state) => state.data_produsen);
  const { user: currentUser } = useSelector((state) => state.auth);
  
  const dispatch = useDispatch();

  // Fetch all data with pagination and search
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

  // Search handler with debounce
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

  const handleClickAdd = () => {
    setConfig(initialConfig);
    setOpen(true);
  };

  const handleClickDelete = (data) => {
    setConfig({
      data: data,
      title: `Delete Data ${label}`,
      mode: "delete",
      action: "Delete",
      description: `Anda yakin akan menghapus Data ${label}?`,
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    // Refresh data after closing dialog
    fetchData();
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
            {/* Search and Action Controls */}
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

              <Box>
                {currentUser?.roles?.includes("ROLE_ADMIN") || currentUser?.roles?.includes("ROLE_WALIDATA") ||
                currentUser?.roles?.includes("ROLE_PRODUSEN") ? (
                  <Tooltip placement="top" title="Unggah Data" arrow>
                    <Button
                      sx={{ mt: { xs: 2, md: 0 }, mr: 1 }}
                      variant="outlined"
                      startIcon={<AddTwoToneIcon fontSize="small" />}
                      onClick={handleClickAdd}
                    >
                      Unggah Data
                    </Button>
                  </Tooltip>
                ) : (
                  ""
                )}
                
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={handleRefresh}
                >
                  Refresh
                </Button>
              </Box>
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
                    <TableCell>Klasifikasi Data</TableCell>
                    <TableCell>Deskripsi</TableCell>
                    <TableCell>Produsen DG</TableCell>
                    <TableCell>Pengguna</TableCell>
                    <TableCell>Waktu Upload</TableCell>
                    <TableCell>Keterangan Referensi</TableCell>
                    <TableCell>Metadata</TableCell>
                    <TableCell>File</TableCell>
                    {currentUser?.roles?.includes("ROLE_ADMIN") || currentUser?.roles?.includes("ROLE_WALIDATA") ||
                    currentUser?.roles?.includes("ROLE_PRODUSEN") ? (
                      <TableCell align="right">Aksi</TableCell>
                    ) : (
                      ""
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!loading && (!datas.records || datas.records.length === 0) ? (
                    <TableRow key={0}>
                      <TableCell colSpan={10} align="center">
                        {keyword 
                          ? `Tidak ada data yang cocok dengan pencarian "${keyword}"`
                          : "Data tidak ditemukan"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    datas.records && datas.records.map((data) => (
                      <TableRow key={data.id} hover>
                        <TableCell>{data.tematik?.name}</TableCell>
                        <TableCell>
                          {data.tematik?.is_series ? "Series" : "Tidak Series"}
                        </TableCell>
                        <TableCell>{data.deskripsi}</TableCell>
                        <TableCell>{data.tematik?.produsen?.name}</TableCell>
                        <TableCell>{data.user?.username}</TableCell>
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
                                data.uuid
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
                                data.uuid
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
                                data.uuid
                              }
                            >
                              <DownloadTwoToneIcon fontSize="small" />
                              </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="center">
                          {currentUser?.roles?.includes("ROLE_ADMIN") || currentUser?.roles?.includes("ROLE_WALIDATA") ||
                          currentUser?.roles?.includes("ROLE_PRODUSEN") ? (
                            <Tooltip
                              placement="top"
                              title="Hapus Data Produsen"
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
                                onClick={() => handleClickDelete(data)}
                              >
                                <DeleteTwoToneIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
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
        </Card>
      </Grid>
    </Grid>
  );
}

export default KategoriTab;