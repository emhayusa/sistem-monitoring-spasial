import { Typography } from "@mui/material";

import { useSelector } from "react-redux";
function PageHeader() {
  const { user: currentUser } = useSelector((state) => state.auth);
  return (
    <>
      <Typography variant="h3" component="h3" gutterBottom>
        Pengaturan Akun
      </Typography>
      <Typography variant="subtitle2">
        {currentUser.username}, ini adalah halaman pengaturan akun anda.
      </Typography>
    </>
  );
}

export default PageHeader;
