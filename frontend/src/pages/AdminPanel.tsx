import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { Box, Grid, Card, CardContent, Typography, Button, Select, MenuItem} from "@mui/material";

export default function AdminPanel() {
  const queryClient = useQueryClient();

  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get("/users")).data,
  });

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: async () => (await api.get("/admin/stats")).data,
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      api.put(`/users/${id}/role`, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  if (!users || !stats) return <div>Загрузка...</div>;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Admin Panel
      </Typography>

      {/* Статистика */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography>Всего заказов</Typography>
              <Typography variant="h5">{stats.totalOrders}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography>Доход</Typography>
              <Typography variant="h5">{stats.totalRevenue}₽</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography>Принтеры заняты</Typography>
              <Typography variant="h5">{stats.printersBusy}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Управление пользователями */}
      <Typography variant="h5" sx={{ mb: 2 }}>
        Пользователи
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
        {users.map((u: any) => (
          <Card key={u.id} sx={{ width: 280 }}>
            <CardContent>
              <Typography variant="h6">{u.username}</Typography>
              <Typography>Email: {u.email}</Typography>
              <Select
                fullWidth
                size="small"
                value={u.role}
                sx={{ mt: 1 }}
                onChange={(e) =>
                  roleMutation.mutate({ id: u.id, role: e.target.value })
                }
              >
                <MenuItem value="admin">admin</MenuItem>
                <MenuItem value="operator">operator</MenuItem>
                <MenuItem value="manager">manager</MenuItem>
              </Select>

              <Button
                color="error"
                sx={{ mt: 1 }}
                variant="outlined"
                onClick={() => deleteMutation.mutate(u.id)}
              >
                Удалить
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
}