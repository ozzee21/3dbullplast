import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  Paper,
  Stack,
  IconButton,
} from "@mui/material";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { api } from "../api/client";
import { useIsAdmin } from "../hooks/useAuth";

interface Material {
  id: string; // uuid
  type: string;
  color: string;
  stock_grams: number;
  price_per_gram: number;
}

export default function MaterialsDashboard() {
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const { data: materials } = useQuery({
    queryKey: ["materials"],
    queryFn: async () => (await api.get("/materials")).data as Material[],
  });

  // создание
  const [createOpen, setCreateOpen] = useState(false);
  const [newType, setNewType] = useState("");
  const [newColor, setNewColor] = useState("");
  const [newStock, setNewStock] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  
  const createMaterialMutation = useMutation({
    mutationFn: () =>
      api.post("/materials", {
        type: newType,
        manufacturer: manufacturer.trim(),
        color: newColor,
        stock_grams: Number(newStock),
        price_per_gram: Number(newPrice),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["materials"] });
      setCreateOpen(false);
      setNewType("");
      setNewColor("");
      setNewStock("");
      setNewPrice("");
    },
  });

  const handleCreateMaterial = () => {
    if (!newType || !newColor || !newStock || !newPrice) return;
    createMaterialMutation.mutate();
  };

  // редактирование
  const [editOpen, setEditOpen] = useState(false);
  const [currentMaterial, setCurrentMaterial] = useState<Material | null>(null);
  const [editType, setEditType] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editPrice, setEditPrice] = useState("");

  const updateMaterialMutation = useMutation({
    mutationFn: (data: {
      id: string;
      type: string;
      color: string;
      stock_grams: number;
      price_per_gram: number;
    }) =>
      api.put(`/materials/${data.id}`, {
        type: data.type,
        color: data.color,
        stock_grams: data.stock_grams,
        price_per_gram: data.price_per_gram,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["materials"] });
      setEditOpen(false);
      setCurrentMaterial(null);
    },
  });

  const deleteMaterialMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/materials/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
  });

  const openEditMaterial = (m: Material) => {
    setCurrentMaterial(m);
    setEditType(m.type);
    setEditColor(m.color);
    setEditStock(String(m.stock_grams));
    setEditPrice(String(m.price_per_gram));
    setEditOpen(true);
  };

  const handleSaveEditMaterial = () => {
    if (!currentMaterial) return;
    updateMaterialMutation.mutate({
      id: currentMaterial.id,
      type: editType,
      color: editColor,
      stock_grams: Number(editStock),
      price_per_gram: Number(editPrice),
    });
  };

  const handleDeleteMaterial = (id: string) => {
    if (window.confirm("Удалить этот материал?")) {
      deleteMaterialMutation.mutate(id);
    }
  };

  if (!materials) return <div>Загрузка...</div>;

  return (
    <>
      <Box sx={{ p: 2 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          Склад материалов
        </Typography>

        <Stack spacing={2}>
          {materials.map((m) => (
            <Paper
              key={m.id}
              sx={{
                p: 2,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography variant="subtitle1">
                  {m.type} ({m.color})
                </Typography>
                <Typography variant="body2">
                  Остаток: {m.stock_grams} г
                </Typography>
                <Typography variant="body2">
                  Цена за грамм: {m.price_per_gram}₽
                </Typography>
              </Box>

              {isAdmin && (
                <Box>
                  <IconButton
                    color="primary"
                    onClick={() => openEditMaterial(m)}
                    size="small"
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    color="error"
                    onClick={() => handleDeleteMaterial(m.id)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              )}
            </Paper>
          ))}
        </Stack>
      </Box>

      {/* Фиксированная кнопка "Добавить материал" снизу по центру */}
      {isAdmin && (
        <Button
          variant="contained"
          color="primary"
          onClick={() => setCreateOpen(true)}
          sx={{
            position: "fixed",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: (theme) => theme.zIndex.drawer + 1,
          }}
        >
          Добавить материал
        </Button>
      )}

      {/* Диалог добавления материала */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>Добавить материал</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="Тип"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            fullWidth
          />
          <TextField
            label="Цвет"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            fullWidth
          />
          <TextField
            label="Остаток, г"
            type="number"
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            fullWidth
          />
          <TextField
            label="Цена за грамм"
            type="number"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            fullWidth
          />
          <TextField
            label="Производитель"
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            fullWidth
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleCreateMaterial}
            disabled={
              !newType ||
              !newColor ||
              !newStock ||
              !newPrice ||
              createMaterialMutation.isPending
            }
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог редактирования материала */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)}>
        <DialogTitle>Редактировать материал</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="Тип"
            value={editType}
            onChange={(e) => setEditType(e.target.value)}
            fullWidth
          />
          <TextField
            label="Цвет"
            value={editColor}
            onChange={(e) => setEditColor(e.target.value)}
            fullWidth
          />
          <TextField
            label="Остаток, г"
            type="number"
            value={editStock}
            onChange={(e) => setEditStock(e.target.value)}
            fullWidth
          />
          <TextField
            label="Цена за грамм"
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleSaveEditMaterial}
            disabled={updateMaterialMutation.isPending}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}