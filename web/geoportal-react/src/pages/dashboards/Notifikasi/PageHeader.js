import { Typography, Button, Grid } from "@mui/material";
import { useSelector } from "react-redux";

import AddTwoToneIcon from "@mui/icons-material/AddTwoTone";

function PageHeader() {
   const { user: currentUser } = useSelector((state) => state.auth);
  return (
    <Grid container justifyContent="space-between" alignItems="center">
      <Grid item>
        <Typography variant="h3" component="h3" gutterBottom>
          Notifikasi
        </Typography>
        <Typography variant="subtitle2">{currentUser.username}, ini adalah halaman notifikasi anda.</Typography>
      </Grid>
    </Grid>
  );
}

export default PageHeader;
