import { BrowserRouter, Routes, Route, Navigate, Link, useLocation,} from "react-router-dom";
import Login from "./pages/Login";
import KanbanOrders from "./pages/KanbanOrders";
import PrintersDashboard from "./pages/PrintersDashboard";
import MaterialsDashboard from "./pages/MaterialsDashboard";
import ClientsDashboard from "./pages/ClientsDashboard";
import AdminPanel from "./pages/AdminPanel";
import Register from "./pages/Register";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PrintIcon from "@mui/icons-material/Print";
import InventoryIcon from "@mui/icons-material/Inventory";
import PeopleIcon from "@mui/icons-material/People";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import LogoutIcon from "@mui/icons-material/Logout";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import { CssBaseline, AppBar, Toolbar, Typography, Box, Drawer, List, ListItemButton, ListItemText, Divider, IconButton, Avatar, Badge,} from "@mui/material";
import bullplastLogo from "./assets/bullplast-logo.png";

const drawerWidth = 260;

const NAVY = "#0B1F3B";
const NAVY_HOVER = "#102B52";
const PAGE_BG = "#F5F7FA";

function getPageTitle(pathname: string) {
  if (pathname.startsWith("/kanban")) return "Заказы";
  if (pathname.startsWith("/printers-dashboard")) return "Принтеры";
  if (pathname.startsWith("/materials-dashboard")) return "Склад";
  if (pathname.startsWith("/clients-dashboard")) return "Клиенты";
  if (pathname.startsWith("/admin")) return "Админ-панель";
  return "Bullplast";
}

function AppLayout() {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const navItemSx = {
    borderRadius: 2,
    mx: 1,
    my: 0.5,
    "&:hover": { bgcolor: NAVY_HOVER },
    "&.Mui-selected, &.Mui-selected:hover": { bgcolor: NAVY_HOVER },
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: PAGE_BG }}>
      {/* Header (white) */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          bgcolor: "#FFFFFF",
          color: "text.primary",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {pageTitle}
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <IconButton color="inherit">
              <Badge color="error" variant="dot">
                <NotificationsNoneIcon />
              </Badge>
            </IconButton>

            <Avatar sx={{ width: 32, height: 32 }}>U</Avatar>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar (dark navy) */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            bgcolor: NAVY,
            color: "#FFF",
            borderRight: 0,
          },
        }}
      >
        {/* to align content under AppBar */}
        <Toolbar />

        {/* Logo block */}
        <Box sx={{ px: 2, py: 2, display: "flex", alignItems: "center", gap: 1.2 }}>
          <Box
            component="img"
            src={bullplastLogo}
            alt="Bullplast logo"
            sx={{ height: 34, width: 48, objectFit: "contain" }}
          />
          <Box>
            <Typography sx={{ fontWeight: 800, lineHeight: 1.1 }}>
              Bullplast
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

        <Box sx={{ overflow: "auto", py: 1 }}>
          <List>
            <ListItemButton
              component={Link}
              to="/kanban"
              selected={location.pathname === "/kanban"}
              sx={navItemSx}
            >
              <DashboardIcon sx={{ mr: 2 }} />
              <ListItemText primary="Заказы" />
            </ListItemButton>

            <ListItemButton
              component={Link}
              to="/printers-dashboard"
              selected={location.pathname === "/printers-dashboard"}
              sx={navItemSx}
            >
              <PrintIcon sx={{ mr: 2 }} />
              <ListItemText primary="Принтеры" />
            </ListItemButton>

            <ListItemButton
              component={Link}
              to="/materials-dashboard"
              selected={location.pathname === "/materials-dashboard"}
              sx={navItemSx}
            >
              <InventoryIcon sx={{ mr: 2 }} />
              <ListItemText primary="Склад" />
            </ListItemButton>

            <ListItemButton
              component={Link}
              to="/clients-dashboard"
              selected={location.pathname === "/clients-dashboard"}
              sx={navItemSx}
            >
              <PeopleIcon sx={{ mr: 2 }} />
              <ListItemText primary="Клиенты" />
            </ListItemButton>

            <ListItemButton
              component={Link}
              to="/admin"
              selected={location.pathname === "/admin"}
              sx={navItemSx}
            >
              <AdminPanelSettingsIcon sx={{ mr: 2 }} />
              <ListItemText primary="Админ" />
            </ListItemButton>
          </List>

          <Divider sx={{ my: 1, borderColor: "rgba(255,255,255,0.12)" }} />

          <List>
            <ListItemButton onClick={handleLogout} sx={navItemSx}>
              <LogoutIcon sx={{ mr: 2 }} />
              <ListItemText primary="Выход" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          px: 3,
          py: 3,
          pt: 10, // space under AppBar
          bgcolor: PAGE_BG,
        }}
      >
        <Routes>
          <Route path="/kanban" element={<KanbanOrders />} />
          <Route path="/printers-dashboard" element={<PrintersDashboard />} />
          <Route path="/materials-dashboard" element={<MaterialsDashboard />} />
          <Route path="/clients-dashboard" element={<ClientsDashboard />} />
          <Route path="/admin" element={<AdminPanel />} />

          {/* запасной редирект */}
          <Route path="*" element={<Navigate to="/kanban" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default function App() {
  const token = localStorage.getItem("token");

  return (
    <BrowserRouter>
      <CssBaseline />

      {/* Без токена — только Login/Register, без боковой панели */}
      {!token ? (
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <AppLayout />
      )}
    </BrowserRouter>
  );
}