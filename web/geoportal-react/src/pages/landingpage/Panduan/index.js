import Paper from "@mui/material/Paper";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import environment from "src/config/environment";
import { useState, useEffect, useRef } from "react";
import TopMenu from "src/components/TopMenu";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import { retrievePanduanPublic } from "src/redux/actions/panduan";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";

function Panduan() {
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const publicPanduan = useSelector((state) => state.panduan || { publicPanduan: [] });
  
  const [windowY, setWindowY] = useState(0);
  const [activeMenu, setActiveMenu] = useState(null);
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainContentRef = useRef(null);

  // Fetch public panduan data on component mount
  useEffect(() => {
    dispatch(retrievePanduanPublic());
  }, [dispatch]);

  // Scroll event listener
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setWindowY(currentScrollY);
      setShowScrollToTop(currentScrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Filter and sort active panduan by order property
  const activePanduan = [...publicPanduan]
    .filter(item => item.is_active === true)
    .sort((a, b) => a.order - b.order);

  // Create menu items dynamically from active panduan data
  const menuItems = [
    { title: "PANDUAN", id: "guidelines", isHeader: true },
    ...activePanduan.map(item => ({
      title: item.title,
      id: `section-${item.uuid}`,
      isHeader: false
    }))
  ];

  const handleScroll = (id) => {
    if (id === "guidelines") {
      // Scroll to the top of the main content
      if (mainContentRef.current) {
        mainContentRef.current.scrollTop = 0;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
    setActiveMenu(id);
    // Close mobile menu after clicking
    if (isMobile) {
      setMobileMenuOpen(false);
    }
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveMenu(null);
    if (isMobile) {
      setMobileMenuOpen(false);
    }
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  // Sidebar Content Component
  const SidebarContent = () => (
    <List sx={{ padding: isMobile ? "20px" : "40px", paddingBottom: 0 }}>
      {menuItems.map((item) => (
        <ListItem
          key={item.id}
          disablePadding
          sx={{
            bgcolor: item.isHeader ? "#1e4620" : "#00260c",
            "&:hover": {
              bgcolor: !item.isHeader && "#2e562f",
            },
            color: activeMenu === item.id ? "#b0b0b0" : "inherit",
            mb: 0.5,
          }}
        >
          {item.isHeader ? (
            <ListItemText
              primary={item.title}
              sx={{
                pl: 2,
                pb: 2,
                "& .MuiListItemText-primary": {
                  fontWeight: "bold",
                  fontSize: isMobile ? "1.1rem" : "1rem",
                },
              }}
            />
          ) : (
            <ListItemButton
              onClick={() => {
                handleScroll(item.id);
              }}
              sx={{
                pl: 2,
                "&:hover": {
                  bgcolor: "#4d8b4f",
                },
              }}
            >
              <ListItemText 
                primary={item.title}
                primaryTypographyProps={{
                  sx: {
                    fontSize: isMobile ? "0.9rem" : "1rem",
                  }
                }}
              />
            </ListItemButton>
          )}
        </ListItem>
      ))}

      {/* Scroll to Top Menu Item - Conditional Rendering */}
      {showScrollToTop && (
        <ListItem
          disablePadding
          sx={{
            mt: 2,
            mb: 2,
          }}
        >
          <ListItemButton
            onClick={handleScrollToTop}
            sx={{
              pl: 2,
              bgcolor: "#00260c",
              "&:hover": {
                bgcolor: "#2e562f",
              },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <ListItemText 
              primary="Scroll to Top" 
              primaryTypographyProps={{
                sx: {
                  color: 'white',
                  fontWeight: 'medium',
                  fontSize: isMobile ? "0.9rem" : "1rem",
                }
              }}
            />
            <ArrowUpwardIcon sx={{ color: 'white' }} />
          </ListItemButton>
        </ListItem>
      )}
    </List>
  );

  return (
    <>
      <Helmet>
        <title>Panduan Pengguna</title>
      </Helmet>
      
      {/* Mobile Menu Button */}
      {isMobile && (
        <Box
          sx={{
            position: 'fixed',
            top: '50%',
            left: 16,
            transform: 'translateY(-50%)',
            zIndex: 1300,
            bgcolor: '#1e4620',
            borderRadius: '50%',
            boxShadow: 2,
          }}
        >
          <IconButton
            onClick={toggleMobileMenu}
            sx={{
              color: 'white',
              '&:hover': {
                bgcolor: '#2e562f',
              },
            }}
          >
            <MenuIcon />
          </IconButton>
        </Box>
      )}

      {/* Mobile Drawer */}
      {isMobile && (
        <Drawer
          anchor="left"
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          PaperProps={{
            sx: {
              width: '280px',
              bgcolor: '#1e4620',
              color: 'white',
            }
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
            <IconButton
              onClick={() => setMobileMenuOpen(false)}
              sx={{ color: 'white' }}
            >
              <CloseIcon />
            </IconButton>
          </Box>
          <SidebarContent />
        </Drawer>
      )}

      <Grid container sx={{ height: "92vh", backgroundColor: "#fff" }}>
        {/* Desktop Sidebar */}
        {!isMobile && (
          <Grid item xs={3} id="sidebar">
            <Paper
              sx={{
                height: "100%",
                bgcolor: "#1e4620",
                borderRadius: 0,
                color: "white",
                overflowY: "auto",
                paddingTop: windowY + "px", // menu tetap ikut scroll
              }}
            >
              <SidebarContent />
            </Paper>
          </Grid>
        )}

        {/* Main Content */}
        <Grid item xs={isMobile ? 12 : 9}>
          <Box 
            ref={mainContentRef}
            sx={{ 
              p: isMobile ? 2 : 4, 
              pl: isMobile ? 6 : 4, // Extra padding left for mobile to avoid menu button
              position: 'relative', 
              height: '100%', 
              overflowY: 'auto' 
            }}
          >
            {activePanduan.length === 0 ? (
              <Typography 
                variant={isMobile ? "h6" : "h5"} 
                sx={{ textAlign: "center", mt: 4 }}
              >
                Tidak ada panduan yang tersedia.
              </Typography>
            ) : (
              activePanduan.map((item) => (
                <section key={item.uuid} id={`section-${item.uuid}`} style={{ marginBottom: '2rem' }}>
                  <Typography 
                    variant={isMobile ? "h4" : "h3"} 
                    component="h1" 
                    gutterBottom
                    sx={{
                      fontSize: isMobile ? '1.5rem' : '2rem',
                      lineHeight: 1.3,
                    }}
                  >
                    {item.title}
                  </Typography>
                  <Typography 
                    paragraph 
                    sx={{ 
                      fontSize: isMobile ? "10pt" : "11pt",
                      lineHeight: 1.6,
                      '& img': {
                        maxWidth: '100%',
                        height: 'auto',
                      },
                      '& table': {
                        width: '100%',
                        overflowX: 'auto',
                        display: 'block',
                        whiteSpace: 'nowrap',
                      },
                      '& pre': {
                        overflowX: 'auto',
                        fontSize: isMobile ? '0.8rem' : '0.9rem',
                      }
                    }}
                    dangerouslySetInnerHTML={{ __html: item.content }}
                  />
                </section>
              ))
            )}
          </Box>
        </Grid>
      </Grid>

      {/* Mobile Scroll to Top Button */}
      {isMobile && showScrollToTop && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1000,
          }}
        >
          <IconButton
            onClick={handleScrollToTop}
            sx={{
              bgcolor: '#1e4620',
              color: 'white',
              '&:hover': {
                bgcolor: '#2e562f',
              },
              boxShadow: 2,
            }}
          >
            <ArrowUpwardIcon />
          </IconButton>
        </Box>
      )}
    </>
  );
}

export default Panduan;