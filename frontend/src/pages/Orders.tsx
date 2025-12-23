import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Table, TableHead, TableRow, TableCell, TableBody, Typography } from "@mui/material";

export default function Orders() {
  const { data: orders } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => (await api.get("/orders")).data,
  });

  if (!orders) return <div>Загрузка...</div>;

  return (
    <>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Заказы
      </Typography>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Клиент</TableCell>
            <TableCell>Материал</TableCell>
            <TableCell>Статус</TableCell>
            <TableCell>Цена</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((o: any) => (
            <TableRow key={o.id}>
              <TableCell>{o.client?.full_name}</TableCell>
              <TableCell>{o.material?.type} {o.material?.color}</TableCell>
              <TableCell>{o.status}</TableCell>
              <TableCell>{o.price}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}