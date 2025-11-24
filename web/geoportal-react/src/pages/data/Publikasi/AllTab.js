import React, { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink as RouterLink } from "react-router-dom";
import {
  Box,
  Typography,
  Card,
  Grid,
  Button,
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
  Tooltip,
} from "@mui/material";

import DoneTwoToneIcon from "@mui/icons-material/DoneTwoTone";
import EditTwoToneIcon from "@mui/icons-material/EditTwoTone";
import MapIcon from "@mui/icons-material/MapTwoTone";
import DeleteTwoToneIcon from "@mui/icons-material/DeleteTwoTone";
import { format, subHours, subWeeks, subDays, parseISO } from "date-fns";
import AddTwoToneIcon from "@mui/icons-material/AddTwoTone";
import DownloadTwoToneIcon from "@mui/icons-material/DownloadTwoTone";
import PublicTwoToneIcon from "@mui/icons-material/PublicTwoTone";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import RefreshIcon from "@mui/icons-material/Refresh";
import SyncIcon from "@mui/icons-material/Sync";
import PublicOffIcon from '@mui/icons-material/PublicOff';
import UnpublishedIcon from "@mui/icons-material/Unpublished";
import SearchIcon from '@mui/icons-material/Search';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';

import {
  retrieveAllData,
} from "src/redux/actions/dataPublikasi";
import UserDialog from "./DataDialog";
import EditDialog from "./EditDialog";

import environment from "src/config/environment";
import { unduh } from "src/redux/actions/dataEksternal";

const ButtonError = styled(Button)(
  ({ theme }) => `
     background: ${theme.colors.error.main};
     color: ${theme.palette.error.contrastText};

     &:hover {
        background: ${theme.colors.error.dark};
     }
    `
);

// const AvatarSuccess = styled(Avatar)(
//   ({ theme }) => `
//     background: ${theme.colors.success.light};
//     width: ${theme.spacing(5)};
//     height: ${theme.spacing(5)};
// `
// );

// const AvatarWrapper = styled(Avatar)(
//   ({ theme }) => `
//     width: ${theme.spacing(5)};
//     height: ${theme.spacing(5)};
// `
// );

function UserTab() {
  const theme = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState(null);

  const initialConfig = {
    data: null,
    title: "Tambah Tematik Baru",
    mode: "add",
    action: "Simpan",
    description: "Silahkan isi form berikut untuk menambahkan Tematik baru.",
  };
  const [config, setConfig] = useState(initialConfig);
  const [configEdit, setConfigEdit] = useState(initialConfig);
  const datas = useSelector((state) => state.data_publikasi);
  //console.log("DATAS", datas);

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
        retrieveAllData({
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
      console.log("Searching with:", {
        keyword: value,
        page: 0,
        size: rowsPerPage
      });
      
      dispatch(
        retrieveAllData({
          page: 0,
          size: rowsPerPage,
          keyword: value,
        })
      );
    }, 300);
    
    setSearchTimeout(timeoutId);
  };

  const handleClickPublish = (data) => {
    setConfig({
      data: data,
      title:
        "Proses Publikasi Data " +
        data.tematik?.name +
        " (" +
        data.deskripsi +
        ")",
      mode: "edit",
      action: "Proses Publikasi",
      description: "Silahkan klik untuk melakukan proses publikasi data",
    });
    setOpen(true);
  };

  const handleClickDelete = (data) => {
    setConfig({
      data: data,
      title:
        "Hapus Publish Data " +
        data.tematik?.name +
        " (" +
        data.deskripsi +
        ") ?",
      mode: "delete",
      action: "Hapus",
      description: "Silahkan klik untuk melakukan proses hapus data",
    });
    setOpen(true);
  };

  const handleClickUnpublish = (data) => {
    setConfig({
      data: data,
      title:
        "Batalkan publikasi Data " +
        data.tematik?.name +
        " (" +
        data.deskripsi +
        ")",
      mode: "unpublish",
      action: "Batalkan Publikasi",
      description: "Silahkan klik untuk melakukan proses batalkan publikasi data",
    });
    setOpen(true);
  };

  const handleEdit = (data) => {
    setConfigEdit({
      data: data,
      title:
        "Deactivate Data Publikasi " +
        data.tematik?.name +
        " (" +
        data.deskripsi +
        ")",
      mode: "edit",
      action: "Deactivate",
      description: "Silahkan klik untuk melakukan deactivate data",
    });
    setOpenEdit(true);
  };

  const handleClose = () => {
    setOpen(false);
    // Refresh data after closing dialog
    fetchData();
  };

  const handleCloseEdit = () => {
    setOpenEdit(false);
    // Refresh data after closing dialog
    fetchData();
  };

  const handleUnduh = (data) => {
    window.location.href = "publikasi/unduh/" + data.uuid;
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
                            retrieveAllData({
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
                    <TableCell align="center">Review Penilaian</TableCell>
                    <TableCell align="center">Klasifikasi Data</TableCell>
                    <TableCell align="center">Status Data</TableCell>
                    <TableCell align="center">SRS</TableCell>
                    <TableCell>Waktu Pemeriksaan</TableCell>
                    <TableCell>Waktu Publikasi</TableCell>
                    <TableCell>Lihat Data</TableCell>
                    <TableCell align="right">Aksi</TableCell>
                  </TableRow>
                </TableHead>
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
                        <TableCell>{data.tematik?.name}</TableCell>
                        <TableCell>{data.deskripsi}</TableCell>
                        <TableCell align="center">
                          {(() => {
                            const indikatorData = data.dataPemeriksaan?.dataPerbaikanProdusen?.length > 0
                              ? data.dataPemeriksaan?.dataPerbaikanProdusen[
                                  data.dataPemeriksaan?.dataPerbaikanProdusen.length - 1
                                ].indikator
                              : data.dataPemeriksaan?.indikator;
                            
                            if (indikatorData && typeof indikatorData === 'object' && Object.keys(indikatorData).length > 0) {
                              return (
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
                                      {Object.entries(indikatorData).map(([key, value]) => (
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
                              );
                            }
                            return '-';
                          })()}
                        </TableCell>

                        <TableCell align="center">
                          {data.tematik?.is_series ? "Series" : "Tidak Series"}
                        </TableCell>
                        <TableCell align="center">
                          {data.is_active ? "Aktif" : "Tidak Aktif"}
                        </TableCell>
                        <TableCell align="center">
                          {data.srs ? data.srs : "-"}
                        </TableCell>
                        <TableCell>
                          {format(
                            parseISO(data.createdAt),
                            "dd MMMM, yyyy - h:mm:ss a"
                          )}
                        </TableCell>
                        <TableCell>
                          {data.waktuPublish
                            ? format(
                                parseISO(data.waktuPublish),
                                "dd MMMM, yyyy - h:mm:ss a"
                              )
                            : ""}
                        </TableCell>
                        <TableCell align="center">
                          {data.waktuPublish ? (
                            data.urlGeoserver != null ? (
                              <Tooltip title="Lihat Data" arrow>
                                <IconButton
                                  sx={{
                                    "&:hover": {
                                      background: theme.colors.primary.lighter,
                                    },
                                    color: theme.palette.primary.main,
                                  }}
                                  color="inherit"
                                  size="small"
                                  component={RouterLink}
                                  to={data.urlGeoserver.replace(
                                    environment.geoserverLocal,
                                    environment.api + "/"
                                  )}
                                  target="_blank"
                                >
                                  <MapIcon />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <SyncIcon />
                            )
                          ) : (
                            ""
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {data.urlGeoserver == null || !data.is_active ? (
                            ""
                          ) : (
                            <Tooltip placement="top" title="Unduh Data Publikasi" arrow>
                              <IconButton
                                sx={{
                                  "&:hover": {
                                    background: theme.colors.error.lighter,
                                  },
                                  color: theme.palette.error.main,
                                }}
                                color="inherit"
                                size="small"
                                onClick={() => handleUnduh(data)}
                              >
                                <DownloadTwoToneIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          {!data.is_published &&
                          (currentUser.roles.includes("ROLE_ADMIN") ||
                            currentUser.roles.includes("ROLE_WALIDATA")) ? (
                            <Tooltip placement="top" title="Publish Data" arrow>
                              <IconButton
                                sx={{
                                  "&:hover": {
                                    background: theme.colors.error.lighter,
                                  },
                                  color: theme.palette.error.main,
                                }}
                                color="inherit"
                                size="small"
                                onClick={() => handleClickPublish(data)}
                              >
                                <PublicTwoToneIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
                          )}
                          
                          {data.is_published &&
                          data.is_active &&
                          (currentUser.roles.includes("ROLE_ADMIN") ||
                            currentUser.roles.includes("ROLE_WALIDATA")) ? (
                            <Tooltip placement="top" title="Unpublish Data" arrow>
                              <IconButton
                                sx={{
                                  "&:hover": {
                                    background: theme.colors.error.lighter,
                                  },
                                  color: theme.palette.error.main,
                                }}
                                color="inherit"
                                size="small"
                                onClick={() => handleClickUnpublish(data)}
                              >
                                <PublicOffIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
                          )}
                          
                          {(currentUser.roles.includes("ROLE_ADMIN") || currentUser.roles.includes("ROLE_WALIDATA")) ? (
                            <Tooltip placement="top" title="Hapus Data Publikasi" arrow>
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

          <UserDialog open={open} onClose={handleClose} config={config} />
          <EditDialog open={openEdit} onClose={handleCloseEdit} config={configEdit} />
        </Card>
      </Grid>
    </Grid>
  );
}

export default UserTab;