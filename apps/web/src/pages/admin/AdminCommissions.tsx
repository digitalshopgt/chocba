import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth } from 'date-fns';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { CheckCircle } from 'lucide-react';

export default function AdminCommissions() {
  const qc = useQueryClient();
  const [from, setFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const { data, isLoading } = useQuery({
    queryKey: ['commissions', from, to],
    queryFn: () => api.get('/commissions', { params: { from, to } }).then((r) => r.data),
  });

  const markPaidMutation = useMutation({
    mutationFn: ({ employeeId }: { employeeId: string }) =>
      api.patch('/commissions/mark-paid', { employeeId, from, to }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['commissions'] });
      toast.success('Comisiones marcadas como pagadas');
    },
  });

  const report = data?.report ?? [];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Comisiones</h1>
        <p className="text-sm text-gray-500">Reporte de vehículos lavados y comisiones por empleado</p>
      </div>

      {/* Filtro de período */}
      <div className="card flex flex-wrap gap-4 items-end">
        <div>
          <label className="label text-xs">Desde</label>
          <input type="date" className="input w-auto" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label text-xs">Hasta</label>
          <input type="date" className="input w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : report.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          No hay comisiones en este período
        </div>
      ) : (
        <div className="space-y-4">
          {report.map((emp: any) => (
            <div key={emp.employee?.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-gray-800 text-lg">{emp.employee?.name}</h3>
                  <p className="text-gray-500 text-sm">{emp.employee?.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Vehículos lavados</p>
                    <p className="text-2xl font-bold text-gray-800">{emp.vehiclesWashed}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-yellow-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-yellow-600 font-medium">Pendiente</p>
                  <p className="text-lg font-bold text-yellow-700 mt-1">{formatQ(emp.pendingCommission)}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-green-600 font-medium">Pagado</p>
                  <p className="text-lg font-bold text-green-700 mt-1">{formatQ(emp.paidCommission)}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-blue-600 font-medium">Total</p>
                  <p className="text-lg font-bold text-blue-700 mt-1">{formatQ(emp.totalCommission)}</p>
                </div>
              </div>

              {Number(emp.pendingCommission) > 0 && (
                <button
                  onClick={() => markPaidMutation.mutate({ employeeId: emp.employee.id })}
                  disabled={markPaidMutation.isPending}
                  className="btn-success mt-4 gap-2"
                >
                  <CheckCircle size={16} /> Marcar {formatQ(emp.pendingCommission)} como pagado
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
