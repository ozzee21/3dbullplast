import { useMemo, useState } from "react";
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Typography, Paper,
  Stack, IconButton, Chip, LinearProgress, Divider,} from "@mui/material";
import Grid from "@mui/material/Grid";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { api } from "../api/client";
import { useIsAdmin } from "../hooks/useAuth";

type PrinterStatus = "свободен" | "PRINTING" | "ERROR" | string;

interface Printer {
  id: string;
  name: string;
  model: string;
  status: PrinterStatus;
  location?: string;

  // если позже добавишь на бэке — будет работать автоматически
  progress?: number | null; // 0..100
}

function statusUi(status: PrinterStatus) {
  const s = String(status).toUpperCase();
  if (s === "IDLE")
    return {
      label: "свободен",
      chipColor: "success" as const,
      border: "rgba(46,125,50,0.25)",
    };
  if (s === "PRINTING")
    return {
      label: "В работе",
      chipColor: "warning" as const,
      border: "rgba(237,108,2,0.25)",
    };
  if (s === "ERROR")
    return {
      label: "Ошибка",
      chipColor: "error" as const,
      border: "rgba(211,47,47,0.55)",
    };

  return {
    label: s,
    chipColor: "default" as const,
    border: "rgba(0,0,0,0.10)",
  };
}

export default function PrintersDashboard() {
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const { data: printers, isLoading } = useQuery({
    queryKey: ["printers"],
    queryFn: async () => (await api.get("/printers")).data as Printer[],
  });

  const printersSafe = printers ?? [];

  const stats = useMemo(() => {
    const idle = printersSafe.filter(
      (p) => String(p.status).toUpperCase() === "IDLE"
    ).length;
    const printing = printersSafe.filter(
      (p) => String(p.status).toUpperCase() === "PRINTING"
    ).length;
    const error = printersSafe.filter(
      (p) => String(p.status).toUpperCase() === "ERROR"
    ).length;
    return { idle, printing, error };
  }, [printersSafe]);

  // ====== Создание ======
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newModel, setNewModel] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const createPrinterMutation = useMutation({
    mutationFn: (data: { name: string; model: string; location?: string }) =>
      api.post("/printers", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["printers"] });
      setCreateOpen(false);
      setNewName("");
      setNewModel("");
      setNewLocation("");
    },
    onError: (err) => {
    console.error("Ошибка создания принтера:", err);
    alert("Не удалось создать принтер. Проверь консоль/Network (F12).");
  },
  });

  const handleCreatePrinter = () => {
  const name = newName.trim();
  const model = newModel.trim();
  const location = newLocation.trim();

  if (!name || !model) return;

  createPrinterMutation.mutate({
    name,
    model,
    ...(location ? { location } : {}), // <-- НЕ отправляем пустую строку
  });
};

  // ====== Редактирование ======
  const [editOpen, setEditOpen] = useState(false);
  const [currentPrinter, setCurrentPrinter] = useState<Printer | null>(null);
  const [editName, setEditName] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editLocation, setEditLocation] = useState("");

  // добавили status как опциональный — чтобы кнопки могли менять статус
  const updatePrinterMutation = useMutation({
    mutationFn: (data: {
      id: string;
      name: string;
      model: string;
      location?: string;
      status?: PrinterStatus;
    }) =>
      api.put(`/printers/${data.id}`, {
        name: data.name,
        model: data.model,
        location: data.location,
        status: data.status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["printers"] });
      setEditOpen(false);
      setCurrentPrinter(null);
    },
  });

  const openEdit = (p: Printer) => {
    setCurrentPrinter(p);
    setEditName(p.name);
    setEditModel(p.model);
    setEditLocation(p.location || "");
    setEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!currentPrinter) return;
    updatePrinterMutation.mutate({
      id: currentPrinter.id,
      name: editName,
      model: editModel,
      location: editLocation,
      status: currentPrinter.status,
    });
  };

  // ====== Удаление ======
  const deletePrinterMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/printers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["printers"] });
    },
  });

  const handleDeletePrinter = (id: string) => {
    if (window.confirm("Удалить этот принтер?")) {
      deletePrinterMutation.mutate(id);
    }
  };

  // ====== Кнопки действий по статусу ======
  const setStatus = (p: Printer, status: PrinterStatus) => {
    updatePrinterMutation.mutate({
      id: p.id,
      name: p.name,
      model: p.model,
      location: p.location,
      status,
    });
  };

  if (isLoading) return <div>Загрузка...</div>;

  return (
    <>
      <Box sx={{ p: 0 }}>
        {/* Статистика */}
        <Paper
          elevation={0}
          sx={{
            bgcolor: "#c6cdd3ff",
            borderRadius: 3,
            p: 3,
            mb: 3,
          }}
        >
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Paper
              elevation={1}
              sx={{
                borderRadius: 5,
                height: 110, // чтобы было "по центру всего бокса"
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
    >
              <Stack direction="row" spacing={1.2} alignItems="center">
                <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 700 }}>
                  🟢 Свободно:
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 900, lineHeight: 1 }}>
                  {stats.idle}
                </Typography>
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Paper
              elevation={1}
              sx={{
                borderRadius: 5,
                height: 110,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Stack direction="row" spacing={1.2} alignItems="center">
                <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 700 }}>
                  🟡 В работе:
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1 }}>
                  {stats.printing}
                </Typography>
              </Stack>
            </Paper>
          </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            elevation={1}
            sx={{
              borderRadius: 5,
              height: 110,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
       <Stack direction="row" spacing={1.2} alignItems="center">
        <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 700 }}>
          🔴 Ошибок
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 900, lineHeight: 1 }}>
          {stats.error}
        </Typography>
      </Stack>
    </Paper>
  </Grid>
</Grid>
        </Paper>

        {/* Карточки принтеров */}
        <Grid container spacing={2}>
          {printersSafe.map((p) => {
            const ui = statusUi(p.status);
            const isPrinting = String(p.status).toUpperCase() === "PRINTING";
            const isError = String(p.status).toUpperCase() === "ERROR";

            const determinate =
              typeof p.progress === "number" &&
              p.progress >= 0 &&
              p.progress <= 100;

            return (
              <Grid key={p.id} size={{ xs: 12, sm: 4, md:4, lg:3 }}>
                <Paper
                  elevation={1}
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    bgcolor: "#FFFFFF",
                    border: "1px solid",
                    borderColor: isError
                      ? ui.border
                      : "rgba(0,0,0,0.08)",
                  }}
                >
                  <Stack spacing={1.25}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      spacing={1}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 800 }} noWrap title={p.name}>
                          {p.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {p.model}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {p.location
                            ? `Расположение: ${p.location}`
                            : "Расположение: —"}
                        </Typography>
                      </Box>

                      <Stack spacing={1} alignItems="flex-end">
                        <Chip
                          size="small"
                          color={ui.chipColor}
                          label={ui.label}
                          sx={{ fontWeight: 800 }}
                        />

                        {isAdmin && (
                          <Stack direction="row" spacing={0.5}>
                            <IconButton
                              color="primary"
                              onClick={() => openEdit(p)}
                              size="small"
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              color="error"
                              onClick={() => handleDeletePrinter(p.id)}
                              size="small"
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        )}
                      </Stack>
                    </Stack>

                    {isPrinting && (
                      <Box>
                        <LinearProgress
                          variant={determinate ? "determinate" : "indeterminate"}
                          value={determinate ? p.progress ?? 0 : undefined}
                          sx={{ height: 8, borderRadius: 999 }}
                        />
                        {determinate && (
                          <Typography variant="caption" color="text.secondary">
                            {Math.round(p.progress ?? 0)}%
                          </Typography>
                        )}
                      </Box>
                    )}

                    {(isPrinting || isError) && <Divider />}
                    
                    {isError && (
                      <Button
                        size="small"
                        variant="contained"
                        color="error"
                        onClick={() => setStatus(p, "IDLE")}
                        disabled={!isAdmin || updatePrinterMutation.isPending}
                        sx={{ borderRadius: 2, textTransform: "none" }}
                      >
                        В ремонт
                      </Button>
                    )}
                  </Stack>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Добавить принтер */}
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
            borderRadius: 999,
            px: 3,
            textTransform: "none",
          }}
        >
          Добавить принтер
        </Button>
      )}

      {/* Диалог добавления */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>Добавить принтер</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="Имя принтера"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Модель"
            value={newModel}
            onChange={(e) => setNewModel(e.target.value)}
            fullWidth
          />
          <TextField
            label="Расположение"
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleCreatePrinter}
            disabled={!newName || !newModel || createPrinterMutation.isPending}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог редактирования */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)}>
        <DialogTitle>Редактировать принтер</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="Имя принтера"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Модель"
            value={editModel}
            onChange={(e) => setEditModel(e.target.value)}
            fullWidth
          />
          <TextField
            label="Расположение"
            value={editLocation}
            onChange={(e) => setEditLocation(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleSaveEdit}
            disabled={updatePrinterMutation.isPending}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}