import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, formatQ } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { Service, VehicleType, VEHICLE_TYPE_LABELS } from '../../types';
import { CheckSquare, Square } from 'lucide-react';

interface ReceptionForm {
  plate: string;
  type: VehicleType;
  brand: string;
  color: string;
  ownerName: string;
  ownerPhone: string;
  notes: string;
}

const PLATE_REGEX = /^[A-Z0-9]-\d{3}[A-Z]{3}$/i;

export default function EmployeeReception() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  const { register, handleSubmit, watch, control, formState: { errors } } = useForm<ReceptionForm>({
    defaultValues: { type: 'SEDAN' },
  });

  const vehicleType = watch('type');

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => api.get('/services').then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (payload: any) => api.post('/orders', payload),
    onSuccess: (res) => {
      toast.success(`Orden ${res.data.orderNumber} creada`);
      navigate('/empleado');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error ?? 'Error al crear la orden');
    },
  });

  const toggleService = (id: string) =>
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  const getPriceForVehicle = (service: Service) =>
    service.prices.find((p) => p.vehicleType === vehicleType && p.isActive);

  const total = services
    .filter((s) => selectedServices.includes(s.id))
    .reduce((sum, s) => sum + Number(getPriceForVehicle(s)?.priceWithTax ?? 0), 0);

  const onSubmit = (data: ReceptionForm) => {
    if (selectedServices.length === 0) {
      toast.error('Selecciona al menos un servicio');
      return;
    }
    mutation.mutate({
      vehicle: {
        plate: data.plate.toUpperCase(),
        type: data.type,
        brand: data.brand,
        color: data.color,
        ownerName: data.ownerName,
        ownerPhone: data.ownerPhone,
      },
      serviceIds: selectedServices,
      employeeIds: [user!.id],
      notes: data.notes,
    });
  };

  return (
    <div className="pb-8">
      <h2 className="text-xl font-bold text-gray-800 mb-5">Recibir Vehículo</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Datos del vehículo */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-700 border-b pb-2">Datos del vehículo</h3>

          <div>
            <label className="label">Placa *</label>
            <input
              className="input uppercase"
              placeholder="P-123ABC"
              {...register('plate', {
                required: 'La placa es obligatoria',
                pattern: { value: PLATE_REGEX, message: 'Formato: P-123ABC' },
              })}
            />
            {errors.plate && <p className="text-red-500 text-xs mt-1">{errors.plate.message}</p>}
          </div>

          <div>
            <label className="label">Tipo de vehículo *</label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((vt) => (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => field.onChange(vt)}
                      className={`rounded-lg border-2 py-2.5 px-3 text-sm font-medium transition
                        ${field.value === vt
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:border-blue-300'
                        }`}
                    >
                      {VEHICLE_TYPE_LABELS[vt]}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Marca</label>
              <input className="input" placeholder="Toyota, Honda..." {...register('brand')} />
            </div>
            <div>
              <label className="label">Color *</label>
              <input
                className="input"
                placeholder="Blanco"
                {...register('color', { required: 'El color es obligatorio' })}
              />
              {errors.color && <p className="text-red-500 text-xs mt-1">{errors.color.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Nombre del dueño</label>
              <input className="input" placeholder="Juan García" {...register('ownerName')} />
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input className="input" placeholder="5555-0000" {...register('ownerPhone')} />
            </div>
          </div>
        </div>

        {/* Selección de servicios */}
        <div className="card space-y-3">
          <h3 className="font-semibold text-gray-700 border-b pb-2">Servicios</h3>
          {services.map((service) => {
            const price = getPriceForVehicle(service);
            const selected = selectedServices.includes(service.id);
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => price && toggleService(service.id)}
                disabled={!price}
                className={`w-full flex items-center justify-between rounded-xl border-2 p-3.5 transition
                  ${selected
                    ? 'border-blue-600 bg-blue-50'
                    : price
                    ? 'border-gray-200 hover:border-blue-300'
                    : 'border-gray-100 opacity-40 cursor-not-allowed'
                  }`}
              >
                <div className="flex items-center gap-3">
                  {selected
                    ? <CheckSquare size={20} className="text-blue-600 shrink-0" />
                    : <Square size={20} className="text-gray-400 shrink-0" />
                  }
                  <div className="text-left">
                    <p className="font-medium text-sm text-gray-800">{service.name}</p>
                    {service.description && (
                      <p className="text-xs text-gray-500">{service.description}</p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  {price
                    ? <span className="font-bold text-blue-700">{formatQ(price.priceWithTax)}</span>
                    : <span className="text-xs text-gray-400">No disponible</span>
                  }
                  <p className="text-xs text-gray-400">con IVA</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Notas */}
        <div className="card">
          <label className="label">Observaciones</label>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="Rayones, estado especial del vehículo..."
            {...register('notes')}
          />
        </div>

        {/* Total y botón */}
        {selectedServices.length > 0 && (
          <div className="card bg-blue-700 text-white">
            <div className="flex justify-between items-center">
              <span className="text-blue-100">Total con IVA (12%)</span>
              <span className="text-2xl font-bold">{formatQ(total)}</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="btn-primary btn-lg w-full"
        >
          {mutation.isPending ? 'Creando orden...' : '✓ Crear Orden de Servicio'}
        </button>
      </form>
    </div>
  );
}
