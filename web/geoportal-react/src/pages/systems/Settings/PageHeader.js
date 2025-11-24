import { Typography, Button, Grid } from "@mui/material";

import AddTwoToneIcon from "@mui/icons-material/AddTwoTone";

function PageHeader() {
  return (
    <Grid container justifyContent="space-between" alignItems="center">
      <Grid item>
        <Typography variant="h3" component="h3" gutterBottom>
          Pengaturan Sistem
        </Typography>
        <Typography variant="subtitle2">
          Pengaturan Konfigurasi Sistem Geoportal
        </Typography>
      </Grid>
    </Grid>
  );
}

export default PageHeader;
