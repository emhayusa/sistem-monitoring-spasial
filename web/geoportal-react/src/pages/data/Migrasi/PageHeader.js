import { Typography, Button, Grid } from "@mui/material";

function PageHeader() {
  return (
    <Grid container justifyContent="space-between" alignItems="center">
      <Grid item>
        <Typography variant="h3" component="h3" gutterBottom>
          Migrasi Data
        </Typography>
        <Typography variant="subtitle2">Migrasi Data Awal dari Palapa 3.4 ke Palapa 5.0</Typography>
      </Grid>
    </Grid>
  );
}

export default PageHeader;
