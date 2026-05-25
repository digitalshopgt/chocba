import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { Order, OrderStatus, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, VEHICLE_TYPE_LABELS } from '../../types';
import { RefreshCw, Clock, Droplets, CheckCircle } from 'lucide-react';

const STATUS_TRANSITIONS: Record<OrderStatus, { next: OrderStatus; label: string; className: string } | null> = {
  IN_QUEUE: { next: 'WASHING', label: '▶ Iniciar lavado', className: 'btn-primary' },
  WASHING: { next: 'READY', label: '✓ Marcar listo', className: 'btn-success' },
  READY: { next: 'DELIVERED', label: '🚗 Entregar', className: 'btn-secondary' },
  DELIVERED: null,
  CANCELLED: null,
};

const STATUS_ICONS = {
  IN_QUEUE: <Clock size={16} className="text-yellow-600" />,
  WASHING: <Droplets size={16} className="text-blue-600" />,
  READY: <CheckCircle size={16} className="text-green-600" />,
  DELIVERED: null,
  CANCELLED: null,
};

export default function EmployeeQueue() {
  const qc = useQueryClient();

  const { data, isLoading, refetch } = useQuery<{ data: Order[] }>({
    queryKey: ['orders', 'queue'],
    queryFn: () =>
      api.get('/orders', { params: { status: ['IN_QUEUE', 'WASHING', 'READY'].join(',') } }).then((r) => r.data),
    refetchInterval: 30_000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Estado actualizado');
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Error'),
  });

  const active = data?.data.filter(
    (o) => o.status === 'IN_QUEUE' || o.status === 'WASHING' || o.status === 'READY'
  ) ?? [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-gray-800">Cola de Servicio</h2>
        <button onClick={() => refetch()} className="btn-secondary gap-1 text-xs">
          <RefreshCw size={14} /> Actualizar
        </button>
      </div>

      {/* Contadores */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: 'En Cola', count: active.filter((o) => o.status === 'IN_QUEUE').length, color: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
          { label: 'Lavándose', count: active.filter((o) => o.status === 'WASHING').length, color: 'bg-blue-50 border-blue-200 text-blue-700' },
          { label: 'Listos', count: active.filter((o) => o.status === 'READY').length, color: 'bg-green-50 border-green-200 text-green-700' },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border-2 p-3 text-center ${s.color}`}>
            <p className="text-2xl font-bold">{s.count}</p>
            <p className="text-xs font-medium mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {active.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🎉</p>
          <p className="font-medium">No hay vehículos en cola</p>
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((order) => {
            const transition = STATUS_TRANSITIONS[order.status];
            return (
              <div key={order.id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-gray-800 text-lg">{order.vehicle.plate}</span>
                      <span className={`badge ${ORDER_STATUS_COLORS[order.status]}`}>
                        {STATUS_ICONS[order.status]}
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {VEHICLE_TYPE_LABELS[order.vehicle.type]}
                      {order.vehicle.brand ? ` · ${order.vehicle.brand}` : ''}
                      {` · ${order.vehicle.color}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-blue-700">{formatQ(order.total)}</p>
                    <p className="text-xs text-gray-400">{order.orderNumber}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {order.items.map((item) => (
                    <span key={item.id} className="badge bg-gray-100 text-gray-700">
                      {item.service.name}
                    </span>
                  ))}
                </div>

                {order.employees.length > 0 && (
                  <p className="text-xs text-gray-400 mb-3">
                    Empleado: {order.employees.map((e) => e.employee.name).join(', ')}
                  </p>
                )}

                {transition && (
                  <button
                    onClick={() => statusMutation.mutate({ id: order.id, status: transition.next })}
                    disabled={statusMutation.isPending}
                    className={`${transition.className} w-full`}
                  >
                    {transition.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
