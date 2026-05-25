import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { Service, VehicleType, VEHICLE_TYPE_LABELS } from '../../types';
import { Plus, Edit2, Trash2, X } from 'lucide-react';

interface PriceRow { vehicleType: VehicleType; priceWithTax: number }
interface ServiceForm { name: string; description: string }
interface PriceForm { vehicleType: VehicleType; priceWithTax: string }

const VEHICLE_TYPES = Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[];

export default function AdminServices() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingPrice, setEditingPrice] = useState<{ serviceId: string; vehicleType: VehicleType } | null>(null);

  const { data: services = [], isLoading } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => api.get('/services').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ServiceForm>();
  const { register: regPrice, handleSubmit: handlePrice, reset: resetPrice } = useForm<PriceForm>();

  const createMutation = useMutation({
    mutationFn: (data: ServiceForm) => api.post('/services', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['services'] }); setShowForm(false); reset(); toast.success('Servicio creado'); },
    onError: () => toast.error('Error al crear servicio'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/services/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['services'] }); toast.success('Servicio desactivado'); },
  });

  const priceMutation = useMutation({
    mutationFn: ({ serviceId, vehicleType, priceWithTax }: { serviceId: string; vehicleType: VehicleType; priceWithTax: number }) =>
      api.put(`/services/${serviceId}/prices`, { vehicleType, priceWithTax }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['services'] });
      setEditingPrice(null);
      resetPrice();
      toast.success('Precio actualizado');
    },
  });

  const onSubmitPrice = (data: PriceForm) => {
    if (!editingPrice) return;
    priceMutation.mutate({
      serviceId: editingPrice.serviceId,
      vehicleType: editingPrice.vehicleType,
      priceWithTax: parseFloat(data.priceWithTax),
    });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Servicios y Precios</h1>
          <p className="text-sm text-gray-500">Gestiona el catálogo de lavados. Precios en Q con IVA incluido.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nuevo servicio
        </button>
      </div>

      {/* Formulario nuevo servicio */}
      {showForm && (
        <div className="card border-2 border-blue-200 bg-blue-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Nuevo servicio</h3>
            <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-3">
            <div>
              <label className="label">Nombre del servicio *</label>
              <input className="input" placeholder="Lavado Express" {...register('name', { required: 'Requerido' })} />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Descripción</label>
              <input className="input" placeholder="Descripción breve..." {...register('description')} />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={createMutation.isPending} className="btn-primary">
                Crear servicio
              </button>
              <button type="button" onClick={() => { setShowForm(false); reset(); }} className="btn-secondary">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de precios */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="px-4 py-3 text-xs font-semibold text-gray-600 uppercase rounded-tl-lg">Servicio</th>
                {VEHICLE_TYPES.map((vt) => (
                  <th key={vt} className="px-3 py-3 text-xs font-semibold text-gray-600 uppercase text-center whitespace-nowrap">
                    {VEHICLE_TYPE_LABELS[vt]}
                  </th>
                ))}
                <th className="px-4 py-3 rounded-tr-lg" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {services.map((svc) => (
                <tr key={svc.id} className="bg-white hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{svc.name}</p>
                    {svc.description && <p className="text-xs text-gray-400">{svc.description}</p>}
                  </td>
                  {VEHICLE_TYPES.map((vt) => {
                    const price = svc.prices.find((p) => p.vehicleType === vt);
                    const isEditing = editingPrice?.serviceId === svc.id && editingPrice?.vehicleType === vt;
                    return (
                      <td key={vt} className="px-3 py-3 text-center">
                        {isEditing ? (
                          <form onSubmit={handlePrice(onSubmitPrice)} className="flex gap-1 items-center">
                            <input
                              type="number"
                              step="0.01"
                              className="input text-center w-20 py-1 text-sm"
                              defaultValue={price?.priceWithTax}
                              {...regPrice('priceWithTax', { required: true })}
                            />
                            <button type="submit" className="text-green-600 hover:text-green-700 text-xs font-bold">✓</button>
                            <button type="button" onClick={() => setEditingPrice(null)} className="text-red-400 hover:text-red-500 text-xs">✕</button>
                          </form>
                        ) : (
                          <button
                            onClick={() => setEditingPrice({ serviceId: svc.id, vehicleType: vt })}
                            className={`text-sm font-medium rounded px-2 py-1 hover:bg-blue-50 transition ${
                              price ? 'text-blue-700 hover:text-blue-800' : 'text-gray-300 hover:text-gray-500'
                            }`}
                          >
                            {price ? formatQ(price.priceWithTax) : '—'}
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3">
                    <button
                      onClick={() => {
                        if (window.confirm(`¿Desactivar "${svc.name}"?`)) deleteMutation.mutate(svc.id);
                      }}
                      className="text-red-400 hover:text-red-600 p-1 rounded transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-gray-400 mt-3 px-1">Haz clic en cualquier precio para editarlo. Todos los precios incluyen IVA 12%.</p>
        </div>
      )}
    </div>
  );
}
