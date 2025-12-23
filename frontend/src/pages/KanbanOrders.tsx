import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { DragDropContext, Droppable, Draggable, type DropResult,} from "@hello-pangea/dnd";
import { Box, Paper, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControl, InputLabel, Select,
  MenuItem, Divider, IconButton, Stack,} from "@mui/material";
import type { OrderStatus } from "../types";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const columns: Record<OrderStatus, string> = {
  new: "Новые",
  in_progress: "В работе",
  ready: "Готовы",
  shipped: "Отгружены",
};

type Material = {
  id: string;
  type: string;
  color: string;
  stock_grams: number;
};

type Client = {
  id: string;
  full_name: string;
};

type Printer = {
  id: string;
  name: string;
  status: string; // "idle" | "printing" | ...
};

type Order = {
  id: string | number;
  status: OrderStatus;

  price?: number | null;

  client?: Client | null;
  printer?: Printer | null;

  material?: { id: string; type?: string; color?: string } | null;

  weight_grams?: number;
  print_time_hours?: number;
  deadline?: string | null;
  comment?: string | null;
};

const ORDERS_KEY = ["orders"] as const;

function reorder(list: string[], startIndex: number, endIndex: number) {
  const result = Array.from(list);
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);
  return result;
}

export default function KanbanOrders() {
  const queryClient = useQueryClient();

  // ----- данные -----
  const { data: orders } = useQuery({
    queryKey: ORDERS_KEY,
    queryFn: async () => (await api.get("/orders")).data as Order[],
    refetchOnWindowFocus: false,
    staleTime: 5_000,
  });

  const { data: materials } = useQuery({
    queryKey: ["materials"],
    queryFn: async () => (await api.get("/materials")).data as Material[],
  });

  const { data: clients } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => (await api.get("/clients")).data as Client[],
  });

  const { data: printers } = useQuery({
    queryKey: ["printers"],
    queryFn: async () => (await api.get("/printers")).data as Printer[],
  });

  // ----- порядок карточек в колонках (для drag внутри колонки) -----
  const [columnOrder, setColumnOrder] = useState<Record<OrderStatus, string[]>>({
    new: [],
    in_progress: [],
    ready: [],
    shipped: [],
  });

  // Инициализация порядка (один раз, когда появились orders)
  useEffect(() => {
    if (!orders) return;

setColumnOrder((prev) => {
    const next: Record<OrderStatus, string[]> = {
      new: [...prev.new],
      in_progress: [...prev.in_progress],
      ready: [...prev.ready],
      shipped: [...prev.shipped],
    };

    const present = new Set<string>([
      ...next.new,
      ...next.in_progress,
      ...next.ready,
      ...next.shipped,
    ]);

    // 1) добавляем новые заказы (которых ещё нет в columnOrder)
    for (const o of orders) {
      const id = String(o.id);
      if (!present.has(id)) {
        next[o.status].push(id);
        present.add(id);
      }
    }

    // 2) чистим удалённые (которых уже нет в orders)
    const existing = new Set(orders.map((o) => String(o.id)));
    (Object.keys(next) as OrderStatus[]).forEach((s) => {
      next[s] = next[s].filter((id) => existing.has(id));
    });

    return next;
  });
}, [orders]);

  // ----- изменение статуса при перетаскивании (OPTIMISTIC) -----
      const updateStatusMutation = useMutation({
        mutationFn: async (payload: { id: string; status: OrderStatus; printer_id?: string }) => {
          const { data } = await api.patch(`/orders/${payload.id}/status`, payload);
          return data as Order;
        },

        onMutate: async (vars) => {
          await queryClient.cancelQueries({ queryKey: ORDERS_KEY });
          await queryClient.cancelQueries({ queryKey: ["printers"] });

          const previousOrders = queryClient.getQueryData<Order[]>(ORDERS_KEY);
          const previousPrinters = queryClient.getQueryData<Printer[]>(["printers"]);

          // оптимистично обновляем orders (как и раньше)
          queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
            if (!old) return old;
            return old.map((o) => {
              if (String(o.id) !== String(vars.id)) return o;
              return {
                ...o,
                status: vars.status,
                ...(vars.printer_id
                  ? { printer: { ...(o.printer ?? {}), id: vars.printer_id } as any }
                  : null),
              };
            });
          });

          // ОПТИМИСТИЧНО обновляем printers (чтобы статус принтера менялся сразу)
          queryClient.setQueryData<Printer[]>(["printers"], (old) => {
            if (!old) return old;
            if (!vars.printer_id) return old;

            // подстрой под свои реальные значения статусов принтера
            const nextPrinterStatus =
              vars.status === "in_progress" ? "printing" : "idle";

            return old.map((p) =>
              String(p.id) === String(vars.printer_id)
                ? { ...p, status: nextPrinterStatus }
                : p
            );
          });

          return { previousOrders, previousPrinters };
        },

        onError: (_err, _vars, ctx) => {
          if (ctx?.previousOrders) queryClient.setQueryData(ORDERS_KEY, ctx.previousOrders);
          if (ctx?.previousPrinters) queryClient.setQueryData(["printers"], ctx.previousPrinters);
        },

        onSuccess: (serverOrder) => {
          // применяем точный заказ с сервера
          queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
            if (!old) return old;
            return old.map((o) => (String(o.id) === String(serverOrder.id) ? serverOrder : o));
          });

          // гарантированно подтягиваем актуальные принтеры
          queryClient.invalidateQueries({ queryKey: ["printers"] });
        },

        onSettled: () => {
          queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
        },
      });

  const deleteOrderMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/orders/${id}`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ORDERS_KEY });
      const prev = queryClient.getQueryData<Order[]>(ORDERS_KEY);

      queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
        if (!old) return old;
        return old.filter((o) => String(o.id) !== String(id));
      });

      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(ORDERS_KEY, ctx.prev);
    },
  });

  // Универсальный update (частичный): для селектов в карточке + диалога редактирования
  const updateOrderMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      client_id?: string;
      printer_id?: string | null;
      material_id?: string;
      weight_grams?: number;
      print_time_hours?: number;
      deadline?: string | null;
      comment?: string | null;
    }) => {
      const { id, ...body } = payload;
      const { data } = await api.put(`/orders/${id}`, body);
      return data as Order;
    },
    onSuccess: (serverOrder) => {
      queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
        if (!old) return old;
        return old.map((o) =>
          String(o.id) === String(serverOrder.id) ? serverOrder : o
        );
      });
      queryClient.invalidateQueries({ queryKey: ["printers"] });
    },
  });

  // ----- состояние формы нового заказа -----
  const [open, setOpen] = useState(false);

  const [clientId, setClientId] = useState("");
  const [printerId, setPrinterId] = useState("");

  const [materialId, setMaterialId] = useState<string>("");
  const [weightGrams, setWeightGrams] = useState<string>("");
  const [printTimeHours, setPrintTimeHours] = useState<string>("");
  const [deadline, setDeadline] = useState<string>("");
  const [comment, setComment] = useState<string>("");

  // ----- состояние редактирования -----
  const [editOpen, setEditOpen] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<string>("");

  const [editClientId, setEditClientId] = useState("");
  const [editPrinterId, setEditPrinterId] = useState("");

  const [editMaterialId, setEditMaterialId] = useState<string>("");
  const [editWeightGrams, setEditWeightGrams] = useState<string>("");
  const [editPrintTimeHours, setEditPrintTimeHours] = useState<string>("");
  const [editDeadline, setEditDeadline] = useState<string>("");
  const [editComment, setEditComment] = useState<string>("");

  const openEdit = (order: Order) => {
    setEditingOrderId(String(order.id));

    setEditClientId(order.client?.id ?? "");
    setEditPrinterId(order.printer?.id ?? "");

    setEditMaterialId(order.material?.id ?? "");
    setEditWeightGrams(String(order.weight_grams ?? ""));
    setEditPrintTimeHours(String(order.print_time_hours ?? ""));
    setEditDeadline(order.deadline ? String(order.deadline).slice(0, 16) : "");
    setEditComment(order.comment ?? "");

    setEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingOrderId) return;
    if (
      !editClientId ||
      !editMaterialId ||
      !editWeightGrams ||
      !editPrintTimeHours
    )
      return;

    updateOrderMutation.mutate({
      id: editingOrderId,
      client_id: editClientId,
      printer_id: editPrinterId ? editPrinterId : null,
      material_id: editMaterialId,
      weight_grams: Number(editWeightGrams),
      print_time_hours: Number(editPrintTimeHours),
      deadline: editDeadline ? new Date(editDeadline).toISOString() : null,
      comment: editComment.trim() ? editComment.trim() : null,
    });

    setEditOpen(false);
  };

  const createOrderMutation = useMutation({
  mutationFn: async () => {
    const { data } = await api.post("/orders", {
      client_id: clientId,
      printer_id: printerId || undefined,
      material_id: materialId,
      weight_grams: Number(weightGrams),
      print_time_hours: Number(printTimeHours),
      ...(deadline ? { deadline: new Date(deadline).toISOString() } : {}),
      ...(comment.trim() ? { comment: comment.trim() } : {}),
    });
    return data as Order; // важно
  },

  onSuccess: (createdOrder) => {
    // 1) обновить кэш orders
    queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
      const prev = old ?? [];
      // если вдруг уже есть — не дублим
      if (prev.some((o) => String(o.id) === String(createdOrder.id))) return prev;
      return [createdOrder, ...prev];
    });

    // 2) добавить id в порядок нужной колонки
    setColumnOrder((prev) => ({
      ...prev,
      [createdOrder.status]: [String(createdOrder.id), ...prev[createdOrder.status]],
    }));

    // 3) принтеры можно подтянуть (если при создании заказ занимает принтер — по твоей логике)
    queryClient.invalidateQueries({ queryKey: ["printers"] });

    setOpen(false);
    setClientId("");
    setPrinterId("");
    setMaterialId("");
    setWeightGrams("");
    setPrintTimeHours("");
    setDeadline("");
    setComment("");
  },
});

  const handleCreateOrder = () => {
    if (!clientId || !materialId || !weightGrams || !printTimeHours) return;
    createOrderMutation.mutate();
  };

  if (!orders) return <div>Загрузка...</div>;

  // ----- drag & drop -----
  const onDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;

    const from = source.droppableId as OrderStatus;
    const to = destination.droppableId as OrderStatus;

    // 1) reorder внутри одной колонки
    if (from === to) {
      if (source.index === destination.index) return;

      setColumnOrder((prev) => ({
        ...prev,
        [from]: reorder(prev[from], source.index, destination.index),
      }));

      // Если хочешь сохранять порядок на сервере — нужен отдельный endpoint/mutation
      return;
    }

    // 2) move между колонками: сначала обновляем порядок локально (чтобы не "прыгало")
    setColumnOrder((prev) => {
      const sourceIds = Array.from(prev[from]);
      const destIds = Array.from(prev[to]);

      sourceIds.splice(source.index, 1);
      destIds.splice(destination.index, 0, String(draggableId));

      return {
        ...prev,
        [from]: sourceIds,
        [to]: destIds,
      };
    });

    // 3) затем обновляем статус на сервере (у тебя уже optimistic через React Query)
    const nextStatus = to;

    // Если тащим в "В работе" — принтер должен быть выбран
    if (nextStatus === "in_progress") {
      const order = orders.find((o) => String(o.id) === String(draggableId));
      const pid = order?.printer?.id;

      if (!pid) {
        alert("Перед запуском выберите принтер в карточке заказа.");
        // простой откат: перезагрузим orders и порядок (можно сделать аккуратнее через сохранение prev)
        queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
        // также можно сбросить порядок, чтобы useEffect построил заново:
        setColumnOrder({ new: [], in_progress: [], ready: [], shipped: [] });
        return;
      }

      updateStatusMutation.mutate({
        id: String(draggableId),
        status: nextStatus,
        printer_id: pid,
      });
      return;
    }

    updateStatusMutation.mutate({
      id: String(draggableId),
      status: nextStatus,
    });
  };

  const PRINTER_STATUS_LABEL: Record<string, string> = {
    idle: "Свободен",
    printing: "Печатает",
    error: "Ошибка",
  };

  function formatPrinterStatus(status?: string | null) {
    if (!status) return "—";
    return PRINTER_STATUS_LABEL[status] ?? status;
  }

  return (
    <>
      {/* Заголовок и кнопка "Новый заказ" */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          p: 2,
          pb: 0,
        }}
      >
        <Typography variant="h5">Заказы</Typography>
        <Button
          variant="contained"
          onClick={() => {
            setEditOpen(false);
            setOpen(true);
          }}
        >
          Новый заказ
        </Button>
      </Box>

      {/* Канбан-доска */}
      <DragDropContext onDragEnd={onDragEnd}>
        <Box
          sx={{
            display: "flex",
            gap: 2,
            p: 2,
            pt: 1,
            alignItems: "flex-start",
            overflowX: "auto",
          }}
        >
          {(Object.keys(columns) as OrderStatus[]).map((statusKey) => (
            <Paper
              key={statusKey}
              elevation={1}
              sx={{
                width: 340,
                minWidth: 340,
                borderRadius: 3,
                bgcolor: "#F4F6F8",
              }}
            >
              <Box sx={{ p: 2, pb: 1.5 }}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {columns[statusKey]}
                </Typography>
              </Box>

              <Divider />

              <Droppable droppableId={statusKey}>
                {(provided, snapshot) => (
                  <Box
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    sx={{
                      p: 1.5,
                      minHeight: "70vh",
                      borderRadius: 3,
                      bgcolor: snapshot.isDraggingOver
                        ? "rgba(25,118,210,0.06)"
                        : "transparent",
                      transition: "background-color 120ms ease",
                    }}
                  >
                    {columnOrder[statusKey]
                      .map((id) =>
                        orders.find((o) => String(o.id) === String(id))
                      )
                      .filter((o): o is Order => Boolean(o))
                      .map((order, index) => (
                        <Draggable
                          key={String(order.id)}
                          draggableId={String(order.id)}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <Paper
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              style={provided.draggableProps.style}
                              sx={{
                                p: 2,
                                mb: 1,
                                borderRadius: 3,
                                boxShadow: snapshot.isDragging ? 6 : 1,
                                userSelect: "none",
                              }}
                            >
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="flex-start"
                                spacing={1}
                              >
                                {/* drag-handle только тут */}
                                <Box
                                  {...provided.dragHandleProps}
                                  sx={{ minWidth: 0, cursor: "grab" }}
                                >
                                  <Typography
                                    variant="subtitle1"
                                    sx={{ fontWeight: 700 }}
                                    noWrap
                                  >
                                    {order.client?.full_name || "Без клиента"}
                                  </Typography>

                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Материал: {order.material?.type || "—"} (
                                    {order.material?.color || "—"})
                                  </Typography>

                                  <Typography variant="body2">
                                    Цена: {order.price ?? "—"}₽
                                  </Typography>
                                </Box>

                                <Stack direction="row" spacing={0.5}>
                                  <IconButton
                                    size="small"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={() => openEdit(order)}
                                  >
                                    <EditIcon fontSize="small" />
                                  </IconButton>

                                  <IconButton
                                    size="small"
                                    color="error"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={() => {
                                      if (window.confirm("Удалить заказ?")) {
                                        deleteOrderMutation.mutate(
                                          String(order.id)
                                        );
                                      }
                                    }}
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Stack>
                              </Stack>

                              {/* Выбор клиента / принтера прямо в карточке */}
                              <Box
                                sx={{
                                  mt: 1.5,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 1,
                                }}
                              >
                                <FormControl fullWidth size="small">
                                  <InputLabel id={`card-client-${order.id}`}>
                                    Клиент
                                  </InputLabel>
                                  <Select
                                    labelId={`card-client-${order.id}`}
                                    label="Клиент"
                                    value={order.client?.id ?? ""}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                      const newClientId = e.target
                                        .value as string;
                                      updateOrderMutation.mutate({
                                        id: String(order.id),
                                        client_id: newClientId,
                                      });
                                    }}
                                  >
                                    {clients?.map((c) => (
                                      <MenuItem key={c.id} value={c.id}>
                                        {c.full_name}
                                      </MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>

                                <FormControl fullWidth size="small">
                                  <InputLabel id={`card-printer-${order.id}`}>
                                    Принтер
                                  </InputLabel>
                                  <Select
                                    labelId={`card-printer-${order.id}`}
                                    label="Принтер"
                                    value={order.printer?.id ?? ""}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                      const newPrinterId = e.target
                                        .value as string;
                                      updateOrderMutation.mutate({
                                        id: String(order.id),
                                        printer_id: newPrinterId || null,
                                      });
                                    }}
                                  >
                                    <MenuItem value="">— не выбран —</MenuItem>
                                    {printers?.map((p) => (
                                      <MenuItem key={p.id} value={p.id}>
                                        {p.name} -{" "}
                                        {formatPrinterStatus(p.status)}
                                      </MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
                              </Box>
                            </Paper>
                          )}
                        </Draggable>
                      ))}

                    {provided.placeholder}
                  </Box>
                )}
              </Droppable>
            </Paper>
          ))}
        </Box>
      </DragDropContext>

      {/* Диалог "Новый заказ" */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Новый заказ</DialogTitle>

        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <FormControl fullWidth>
            <InputLabel id="client-label">Клиент</InputLabel>
            <Select
              labelId="client-label"
              label="Клиент"
              value={clientId}
              onChange={(e) => setClientId(e.target.value as string)}
            >
              {clients?.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.full_name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="printer-label">Принтер</InputLabel>
            <Select
              labelId="printer-label"
              label="Принтер"
              value={printerId}
              onChange={(e) => setPrinterId(e.target.value as string)}
            >
              <MenuItem value="">— не выбран —</MenuItem>
              {printers?.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="material-label">Материал</InputLabel>
            <Select
              labelId="material-label"
              label="Материал"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value as string)}
            >
              {materials?.map((m) => (
                <MenuItem key={m.id} value={String(m.id)}>
                  {m.type} ({m.color}) — остаток: {m.stock_grams} г
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Вес, граммы"
            type="number"
            value={weightGrams}
            onChange={(e) => setWeightGrams(e.target.value)}
            fullWidth
          />

          <TextField
            label="Время печати, часов"
            type="number"
            value={printTimeHours}
            onChange={(e) => setPrintTimeHours(e.target.value)}
            fullWidth
          />

          <TextField
            label="Дедлайн"
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            fullWidth
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            label="Комментарий"
            multiline
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            fullWidth
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleCreateOrder}
            disabled={
              !clientId ||
              !materialId ||
              !weightGrams ||
              !printTimeHours ||
              createOrderMutation.isPending
            }
          >
            Создать
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог "Редактировать заказ" */}
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Редактировать заказ</DialogTitle>

        <DialogContent
          sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <FormControl fullWidth>
            <InputLabel id="edit-client-label">Клиент</InputLabel>
            <Select
              labelId="edit-client-label"
              label="Клиент"
              value={editClientId}
              onChange={(e) => setEditClientId(e.target.value as string)}
            >
              {clients?.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.full_name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="edit-printer-label">Принтер</InputLabel>
            <Select
              labelId="edit-printer-label"
              label="Принтер"
              value={editPrinterId}
              onChange={(e) => setEditPrinterId(e.target.value as string)}
            >
              <MenuItem value="">— не выбран —</MenuItem>
              {printers?.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="edit-material-label">Материал</InputLabel>
            <Select
              labelId="edit-material-label"
              label="Материал"
              value={editMaterialId}
              onChange={(e) => setEditMaterialId(e.target.value as string)}
            >
              {materials?.map((m) => (
                <MenuItem key={m.id} value={String(m.id)}>
                  {m.type} ({m.color}) — остаток: {m.stock_grams} г
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Вес, граммы"
            type="number"
            value={editWeightGrams}
            onChange={(e) => setEditWeightGrams(e.target.value)}
            fullWidth
          />

          <TextField
            label="Время печати, часов"
            type="number"
            value={editPrintTimeHours}
            onChange={(e) => setEditPrintTimeHours(e.target.value)}
            fullWidth
          />

          <TextField
            label="Дедлайн"
            type="datetime-local"
            value={editDeadline}
            onChange={(e) => setEditDeadline(e.target.value)}
            fullWidth
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            label="Комментарий"
            multiline
            rows={3}
            value={editComment}
            onChange={(e) => setEditComment(e.target.value)}
            fullWidth
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleSaveEdit}
            disabled={
              !editClientId ||
              !editMaterialId ||
              !editWeightGrams ||
              !editPrintTimeHours ||
              updateOrderMutation.isPending
            }
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}