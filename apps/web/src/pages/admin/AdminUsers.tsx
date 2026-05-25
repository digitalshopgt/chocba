import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { User } from '../../types';
import { Plus, X, UserCheck, UserX } from 'lucide-react';

interface UserForm {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'EMPLOYEE';
  phone: string;
  pin: string;
}

export default function AdminUsers() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UserForm>({
    defaultValues: { role: 'EMPLOYEE' },
  });

  const createMutation = useMutation({
    mutationFn: (data: UserForm) => api.post('/users', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      setShowForm(false);
      reset();
      toast.success('Usuario creado');
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Error al crear usuario'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.put(`/users/${id}`, { isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Usuario actualizado'); },
  });

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-sm text-gray-500">Administra empleados y administradores</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nuevo usuario
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="card border-2 border-blue-200 bg-blue-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Nuevo usuario</h3>
            <button onClick={() => { setShowForm(false); reset(); }}><X size={20} className="text-gray-400" /></button>
          </div>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Nombre *</label>
              <input className="input" {...register('name', { required: 'Requerido' })} />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Correo *</label>
              <input type="email" className="input" {...register('email', { required: 'Requerido' })} />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">Contraseña *</label>
              <input type="password" className="input" {...register('password', { required: 'Requerido', minLength: { value: 6, message: 'Mínimo 6 caracteres' } })} />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input className="input" placeholder="5555-0000" {...register('phone')} />
            </div>
            <div>
              <label className="label">Rol</label>
              <select className="input" {...register('role')}>
                <option value="EMPLOYEE">Empleado</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
            <div>
              <label className="label">PIN (4 dígitos para tablet)</label>
              <input className="input" maxLength={4} placeholder="0000" {...register('pin')} />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button type="submit" disabled={createMutation.isPending} className="btn-primary">
                Crear usuario
              </button>
              <button type="button" onClick={() => { setShowForm(false); reset(); }} className="btn-secondary">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="grid gap-3">
          {users.map((user) => (
            <div key={user.id} className={`card flex items-center gap-4 ${!user.isActive ? 'opacity-60' : ''}`}>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-800">{user.name}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
                {user.phone && <p className="text-xs text-gray-400">{user.phone}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {user.role === 'ADMIN' ? 'Admin' : 'Empleado'}
                </span>
                <button
                  onClick={() => toggleMutation.mutate({ id: user.id, isActive: !user.isActive })}
                  title={user.isActive ? 'Desactivar' : 'Activar'}
                  className="p-1.5 rounded-lg hover:bg-gray-100 transition"
                >
                  {user.isActive
                    ? <UserCheck size={18} className="text-green-600" />
                    : <UserX size={18} className="text-gray-400" />
                  }
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
