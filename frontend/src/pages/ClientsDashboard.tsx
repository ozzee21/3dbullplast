import { useMemo, useState } from "react";
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Typography,
  Paper, Stack, IconButton,} from "@mui/material";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { api } from "../api/client";
import { useIsAdmin } from "../hooks/useAuth";


interface Client {
  id: string;
  full_name: string;
  phone?: string;
  email?: string;
}

export default function ClientsDashboard() {
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();



  // создание
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const createClientMutation = useMutation({
    mutationFn: () =>
      api.post("/clients", {
        full_name: newFullName,
        phone: newPhone,
        email: newEmail,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      setCreateOpen(false);
      setNewFullName("");
      setNewPhone("");
      setNewEmail("");
    },
  });

  const handleCreateClient = () => {
    if (!newFullName) return;
    createClientMutation.mutate();
  };
  

  // редактирование
  const [editOpen, setEditOpen] = useState(false);
  const [currentClient, setCurrentClient] = useState<Client | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const updateClientMutation = useMutation({
    mutationFn: (data: {
      id: string;
      full_name: string;
      phone?: string;
      email?: string;
    }) =>
      api.put(`/clients/${data.id}`, {
        full_name: data.full_name,
        phone: data.phone,
        email: data.email,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      setEditOpen(false);
      setCurrentClient(null);
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const openEditClient = (c: Client) => {
    setCurrentClient(c);
    setEditFullName(c.full_name);
    setEditPhone(c.phone || "");
    setEditEmail(c.email || "");
    setEditOpen(true);
  };

  const handleSaveEditClient = () => {
    if (!currentClient) return;
    updateClientMutation.mutate({
      id: currentClient.id,
      full_name: editFullName,
      phone: editPhone,
      email: editEmail,
    });
  };

  const handleDeleteClient = (id: string) => {
    if (window.confirm("Удалить этого клиента?")) {
      deleteClientMutation.mutate(id);
    }
  };

  const { data: clients, isLoading } = useQuery({
  queryKey: ["clients"],
  queryFn: async () => (await api.get("/clients")).data as Client[],
});

const [search, setSearch] = useState("");

const filteredClients = useMemo(() => {
  const list = clients ?? [];
  const q = search.trim().toLowerCase();
  if (!q) return list;

  return list.filter((c) => {
    const fullName = (c.full_name || "").toLowerCase();
    const phone = (c.phone || "").toLowerCase();
    const email = (c.email || "").toLowerCase();
    return fullName.includes(q) || phone.includes(q) || email.includes(q);
  });
}, [clients, search]);

if (isLoading) return <div>Загрузка...</div>;

  return (
    <>
      <Box sx={{ p: 2 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          Клиенты
        </Typography>

        <TextField
       label="Поиск (ФИО / телефон / email)"
       value={search}
       onChange={(e) => setSearch(e.target.value)}
       fullWidth
      sx={{ mb: 2 }}
      />

        <Stack spacing={2}>
          {filteredClients.map((c) => (
            <Paper
              key={c.id}
              sx={{
                p: 2,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography variant="subtitle1">{c.full_name}</Typography>
                <Typography variant="body2">
                  Тел: {c.phone || "—"}
                </Typography>
                <Typography variant="body2">
                  Email: {c.email || "—"}
                </Typography>
              </Box>

              {isAdmin && (
                <Box>
                  <IconButton
                    color="primary"
                    onClick={() => openEditClient(c)}
                    size="small"
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    color="error"
                    onClick={() => handleDeleteClient(c.id)}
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

      {/* Фиксированная кнопка "Добавить клиента" снизу по центру */}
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
          Добавить клиента
        </Button>
      )}

      {/* Диалог добавления клиента */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>Добавить клиента</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="ФИО"
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Телефон"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            fullWidth
          />
          <TextField
            label="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleCreateClient}
            disabled={!newFullName || createClientMutation.isPending}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог редактирования клиента */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)}>
        <DialogTitle>Редактировать клиента</DialogTitle>
        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <TextField
            label="ФИО"
            value={editFullName}
            onChange={(e) => setEditFullName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Телефон"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            fullWidth
          />
          <TextField
            label="Email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleSaveEditClient}
            disabled={updateClientMutation.isPending}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}