import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { Wallet, Lock, Unlock } from 'lucide-react';

export default function AdminCashRegister() {
  const qc = useQueryClient();
  const [openingAmount, setOpeningAmount] = useState('');
  const [closingAmount, setClosingAmount] = useState('');
  const [notes, setNotes] = useState('');

  const { data: current, isLoading } = useQuery({
    queryKey: ['cash-register', 'current'],
    queryFn: () => api.get('/cash-register/current').then((r) => r.data),
  });

  const openMutation = useMutation({
    mutationFn: () => api.post('/cash-register/open', { openingAmount: parseFloat(openingAmount), notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cash-register'] });
      toast.success('Caja abierta');
      setOpeningAmount('');
      setNotes('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Error'),
  });

  const closeMutation = useMutation({
    mutationFn: () =>
      api.post(`/cash-register/${current.id}/close`, { closingAmount: parseFloat(closingAmount), notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cash-register'] });
      toast.success('Caja cerrada correctamente');
      setClosingAmount('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Error'),
  });

  const { data: summary } = useQuery({
    queryKey: ['cash-register', 'summary', current?.id],
    queryFn: () => api.get(`/cash-register/${current.id}/summary`).then((r) => r.data),
    enabled: !!current?.id,
  });

  if (isLoading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div className="space-y-6 pb-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Control de Caja</h1>
        <p className="text-sm text-gray-500">Arqueo y control de caja chica diaria</p>
      </div>

      {!current ? (
        /* Apertura de caja */
        <div className="card space-y-4">
          <div className="flex items-center gap-3 text-green-600">
            <Unlock size={24} />
            <h2 className="text-lg font-semibold text-gray-800">Apertura de Caja</h2>
          </div>
          <div>
            <label className="label">Monto inicial en efectivo (Q)</label>
            <input
              type="number"
              step="0.50"
              className="input text-lg"
              placeholder="0.00"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">Dinero físico al iniciar el día</p>
          </div>
          <div>
            <label className="label">Observaciones</label>
            <textarea className="input resize-none" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button
            onClick={() => openMutation.mutate()}
            disabled={!openingAmount || openMutation.isPending}
            className="btn-primary btn-lg"
          >
            <Unlock size={16} /> Abrir Caja
          </button>
        </div>
      ) : (
        <>
          {/* Estado de caja abierta */}
          <div className="card bg-green-700 text-white">
            <div className="flex items-center gap-3 mb-3">
              <Wallet size={22} />
              <div>
                <p className="font-bold text-lg">Caja Abierta</p>
                <p className="text-green-200 text-sm">
                  Apertura: {format(new Date(current.openedAt), 'dd/MM/yyyy HH:mm')} · {current.openedBy?.name}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div>
                <p className="text-green-200 text-xs">Monto de apertura</p>
                <p className="text-2xl font-bold">{formatQ(current.openingAmount)}</p>
              </div>
            </div>
          </div>

          {/* Resumen por método de pago */}
          {summary?.ordersByMethod && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-3">Ventas por método de pago</h3>
              <div className="space-y-2">
                {summary.ordersByMethod.map((m: any) => (
                  <div key={m.paymentMethod} className="flex justify-between items-center py-2 border-b last:border-0">
                    <span className="text-gray-600 text-sm">{m.paymentMethod}</span>
                    <div className="text-right">
                      <span className="font-bold text-gray-800">{formatQ(m._sum?.total ?? 0)}</span>
                      <span className="text-xs text-gray-400 ml-2">({m._count} órdenes)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cierre de caja */}
          <div className="card border-2 border-red-100 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <Lock size={20} />
              <h2 className="text-lg font-semibold text-gray-800">Cierre de Caja</h2>
            </div>
            <div>
              <label className="label">Monto físico contado (Q)</label>
              <input
                type="number"
                step="0.50"
                className="input text-lg"
                placeholder="0.00"
                value={closingAmount}
                onChange={(e) => setClosingAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Observaciones del cierre</label>
              <textarea className="input resize-none" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <button
              onClick={() => {
                if (!window.confirm('¿Confirmar cierre de caja?')) return;
                closeMutation.mutate();
              }}
              disabled={!closingAmount || closeMutation.isPending}
              className="btn-danger"
            >
              <Lock size={16} /> Cerrar Caja
            </button>
          </div>
        </>
      )}
    </div>
  );
}
