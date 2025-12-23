import { useState } from "react";
import { Box, TextField, Button, Typography, Select, MenuItem, Paper } from "@mui/material";
import { api } from "../api/client";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const [form, setForm] = useState({
    username: "",
    password: "",
    role: "manager",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (field: string, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/auth/register", form);
      alert("Пользователь успешно зарегистрирован!");
      navigate("/"); 
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Ошибка регистрации");
    }
  };

  return (
    <Box
      sx={{
        width: 400,
        mx: "auto",
        mt: 10,
        p: 3,
      }}
    >
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          Регистрация
        </Typography>

        <form onSubmit={handleSubmit}>
          <TextField
            label="Имя пользователя"
            fullWidth
            required
            value={form.username}
            onChange={(e) => handleChange("username", e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Пароль"
            fullWidth
            type="password"
            required
            value={form.password}
            onChange={(e) => handleChange("password", e.target.value)}
            sx={{ mb: 2 }}
          />
          <Select
            fullWidth
            value={form.role}
            onChange={(e) => handleChange("role", e.target.value)}
            sx={{ mb: 2 }}
          >
            <MenuItem value="admin">admin</MenuItem>
            <MenuItem value="operator">operator</MenuItem>
            <MenuItem value="manager">manager</MenuItem>
          </Select>

          {error && (
            <Typography color="error" sx={{ mb: 2 }}>
              {error}
            </Typography>
          )}

          <Button type="submit" variant="contained" fullWidth>
            Зарегистрировать
          </Button>
        </form>
      </Paper>
    </Box>
  );
}