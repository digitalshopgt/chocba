import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { api, formatQ } from '../../lib/api';
import { DashboardSummary, ORDER_STATUS_COLORS, ORDER_STATUS_LABELS, VEHICLE_TYPE_LABELS } from '../../types';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery<DashboardSummary>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard/summary').then((r) => r.data),
    refetchInterval: 60_000,
  });

  const { data: salesData } = useQuery({
    queryKey: ['dashboard', 'sales'],
    queryFn: () => api.get('/dashboard/sales').then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  const s = data!;

  const salesCards = [
    { label: 'Ingresos del día', value: s.sales.today.total, count: s.sales.today.count, color: 'bg-blue-600' },
    { label: 'Esta semana', value: s.sales.week.total, count: s.sales.week.count, color: 'bg-indigo-600' },
    { label: 'Este mes', value: s.sales.month.total, count: s.sales.month.count, color: 'bg-violet-600' },
  ];

  const liveCards = [
    { label: 'En Cola', count: s.live.inQueue, color: 'border-yellow-400 bg-yellow-50 text-yellow-700' },
    { label: 'Lavándose', count: s.live.washing, color: 'border-blue-400 bg-blue-50 text-blue-700' },
    { label: 'Listos', count: s.live.ready, color: 'border-green-400 bg-green-50 text-green-700' },
    { label: 'Total hoy', count: s.live.totalToday, color: 'border-gray-300 bg-white text-gray-700' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm">
          {format(new Date(), "EEEE, d 'de' MMMM yyyy", { locale: es })}
        </p>
      </div>

      {/* Ventas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {salesCards.map((c) => (
          <div key={c.label} className={`${c.color} rounded-xl p-5 text-white`}>
            <p className="text-sm opacity-90">{c.label}</p>
            <p className="text-3xl font-bold mt-1">{formatQ(c.value)}</p>
            <p className="text-sm opacity-80 mt-1">{c.count} vehículos</p>
          </div>
        ))}
      </div>

      {/* Estado en vivo */}
      <div>
        <h2 className="font-semibold text-gray-700 mb-3">Estado en tiempo real</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {liveCards.map((c) => (
            <div key={c.label} className={`rounded-xl border-2 p-4 text-center ${c.color}`}>
              <p className="text-3xl font-bold">{c.count}</p>
              <p className="text-xs font-medium mt-1">{c.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Gráfica de ventas del mes */}
      {salesData?.dailyBreakdown?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4">Ventas diarias del mes (Q)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={salesData.dailyBreakdown} barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => format(new Date(d + 'T00:00'), 'd/M')}
                tick={{ fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `Q${v}`} />
              <Tooltip
                formatter={(v: number) => [formatQ(v), 'Total']}
                labelFormatter={(l) => format(new Date(l + 'T00:00'), 'd/MM/yyyy')}
              />
              <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top servicios */}
        {s.topServices.length > 0 && (
          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4">Top servicios del mes</h2>
            <div className="space-y-3">
              {s.topServices.map((svc, i) => (
                <div key={svc.serviceName} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">{svc.serviceName}</p>
                    <p className="text-xs text-gray-400">{svc.count} servicios</p>
                  </div>
                  <span className="font-semibold text-blue-700">{formatQ(svc.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Órdenes recientes */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4">Órdenes recientes</h2>
          <div className="space-y-2">
            {s.recentOrders.slice(0, 6).map((order) => (
              <div key={order.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-gray-800">{order.vehicle.plate}</span>
                    <span className={`badge ${ORDER_STATUS_COLORS[order.status]} text-xs`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate">
                    {VEHICLE_TYPE_LABELS[order.vehicle.type]} · {order.items.map((i) => i.service.name).join(', ')}
                  </p>
                </div>
                <span className="font-bold text-blue-700 text-sm shrink-0">{formatQ(order.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
