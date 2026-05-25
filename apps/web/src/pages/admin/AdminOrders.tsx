import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { Order, OrderStatus, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, PAYMENT_METHOD_LABELS, VEHICLE_TYPE_LABELS } from '../../types';
import { CreditCard, RefreshCw } from 'lucide-react';

const STATUS_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'IN_QUEUE', label: 'En Cola' },
  { value: 'WASHING', label: 'Lavándose' },
  { value: 'READY', label: 'Listos' },
  { value: 'DELIVERED', label: 'Entregados' },
];

export default function AdminOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState('CASH');
  const [amountPaid, setAmountPaid] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['orders', statusFilter, dateFilter],
    queryFn: () =>
      api.get('/orders', {
        params: { ...(statusFilter && { status: statusFilter }), ...(dateFilter && { date: dateFilter }) },
      }).then((r) => r.data),
  });

  const payMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.post(`/orders/${id}/pay`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pago registrado correctamente');
      setPayingOrder(null);
      setAmountPaid('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Error al registrar pago'),
  });

  const handlePay = () => {
    if (!payingOrder) return;
    payMutation.mutate({
      id: payingOrder.id,
      payload: { paymentMethod: payMethod, amountPaid: parseFloat(amountPaid || String(payingOrder.total)) },
    });
  };

  const orders: Order[] = data?.data ?? [];

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Órdenes</h1>
        <button onClick={() => refetch()} className="btn-secondary gap-1">
          <RefreshCw size={14} /> Actualizar
        </button>
      </div>

      {/* Filtros */}
      <div className="card flex flex-wrap gap-3">
        <div>
          <label className="label text-xs">Fecha</label>
          <input
            type="date"
            className="input w-auto"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
        <div>
          <label className="label text-xs">Estado</label>
          <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {STATUS_FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 text-left">
                {['#Orden', 'Placa', 'Tipo', 'Servicios', 'Total', 'Estado', 'Pago', 'Acciones'].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-600 uppercase first:rounded-tl-lg last:rounded-tr-lg">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id} className="bg-white hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{order.orderNumber}</td>
                  <td className="px-4 py-3 font-bold text-gray-800">{order.vehicle.plate}</td>
                  <td className="px-4 py-3 text-gray-600">{VEHICLE_TYPE_LABELS[order.vehicle.type]}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs">
                    {order.items.map((i) => i.service.name).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-bold text-blue-700">{formatQ(order.total)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${ORDER_STATUS_COLORS[order.status]}`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {order.paymentStatus === 'PAID'
                      ? <span className="badge bg-green-100 text-green-700">
                          {order.paymentMethod ? PAYMENT_METHOD_LABELS[order.paymentMethod] : 'Pagado'}
                        </span>
                      : <span className="badge bg-red-100 text-red-700">Pendiente</span>
                    }
                  </td>
                  <td className="px-4 py-3">
                    {order.paymentStatus !== 'PAID' && (
                      <button
                        onClick={() => { setPayingOrder(order); setAmountPaid(String(order.total)); }}
                        className="btn-success gap-1 text-xs py-1.5"
                      >
                        <CreditCard size={13} /> Cobrar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400">
                    No hay órdenes para este filtro
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de cobro */}
      {payingOrder && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h3 className="font-bold text-lg text-gray-800">Registrar Pago</h3>
            <div className="bg-blue-50 rounded-xl p-4 text-center">
              <p className="text-sm text-gray-600">{payingOrder.vehicle.plate} · {payingOrder.orderNumber}</p>
              <p className="text-3xl font-bold text-blue-700 mt-1">{formatQ(payingOrder.total)}</p>
              <p className="text-xs text-gray-400 mt-0.5">incluye IVA 12%</p>
            </div>

            <div>
              <label className="label">Método de pago</label>
              <select className="input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option value="CASH">Efectivo</option>
                <option value="BANK_TRANSFER">Transferencia (BI / Banrural / G&T)</option>
                <option value="CARD_VISA">Tarjeta Visa</option>
                <option value="CARD_MASTERCARD">Tarjeta Mastercard</option>
              </select>
            </div>

            {payMethod === 'CASH' && (
              <div>
                <label className="label">Monto recibido (Q)</label>
                <input
                  type="number"
                  step="0.50"
                  className="input text-lg font-bold"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                />
                {parseFloat(amountPaid) >= Number(payingOrder.total) && (
                  <p className="text-green-600 text-sm mt-1 font-medium">
                    Vuelto: {formatQ(parseFloat(amountPaid) - Number(payingOrder.total))}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button onClick={handlePay} disabled={payMutation.isPending} className="btn-success flex-1 btn-lg">
                {payMutation.isPending ? 'Procesando...' : '✓ Confirmar Pago'}
              </button>
              <button onClick={() => setPayingOrder(null)} className="btn-secondary flex-1">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
