import { useState } from "react";
import { api } from "../api/client";
import {  Button, TextField, Box, Typography, Paper, AppBar, Toolbar, Stack} from "@mui/material";
import { useNavigate } from "react-router-dom";
import bullplastLogo from "../assets/bullplast-logo.png";


export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const res = await api.post("/auth/login", { username, password });
      localStorage.setItem("token", res.data.access_token);
      window.location.href = "/kanban";
    } catch (e) {
      alert("Ошибка входа");
    }
  };

  return (
    <>
      {/* Верхняя синяя панель */}
      <AppBar position="static" sx={{ mb: 0 }}>
        <Toolbar>
          {/* Логотип + название слева */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              component="img"
              src={bullplastLogo}
              alt="Bullplast logo"
              sx={{ height: 48 }}
            />
            <Typography variant="h6" component="div">
              Bullplast
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1 }} />
        </Toolbar>
      </AppBar>

      {/* Центрирование панели логина по экрану */}
      <Box
        sx={{
          minHeight: "calc(100vh - 64px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          p: 2,
        }}
      >
        <Paper
          elevation={3}
          sx={{
            width: 320,
            p: 3,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <Typography variant="h5" align="center">
            Вход
          </Typography>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
            >
              <Stack spacing={2}>
                <TextField
                  label="Логин"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  fullWidth
                />

                <TextField
                  label="Пароль"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  fullWidth
                />

                <Button variant="contained" type="submit" fullWidth>
                  Войти
                </Button>
              </Stack>
            </form>

          <Button
            color="secondary"
            fullWidth
            onClick={() => navigate("/register")}
          >
            Зарегистрироваться
          </Button>
        </Paper>
      </Box>
    </>
  );
}