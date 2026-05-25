import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { Delete } from 'lucide-react';

export default function PinLoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleKey = async (digit: string) => {
    if (digit === 'DEL') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    const newPin = pin + digit;
    setPin(newPin);
    if (newPin.length === 4) {
      setLoading(true);
      try {
        const res = await api.post('/auth/pin', { pin: newPin });
        setAuth(res.data.user, res.data.token);
        navigate('/empleado');
      } catch {
        toast.error('PIN incorrecto');
        setPin('');
      } finally {
        setLoading(false);
      }
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'DEL'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <span className="text-3xl">🚗</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Chocba</h1>
          <p className="text-blue-200 mt-1">Ingresa tu PIN de 4 dígitos</p>
        </div>

        <div className="card shadow-xl">
          {/* PIN dots */}
          <div className="flex justify-center gap-4 mb-8">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-5 h-5 rounded-full border-2 transition-all ${
                  i < pin.length ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
                }`}
              />
            ))}
          </div>

          {/* Teclado numérico */}
          <div className="grid grid-cols-3 gap-3">
            {keys.map((k, i) => (
              <button
                key={i}
                onClick={() => k && handleKey(k)}
                disabled={loading || !k}
                className={`
                  ${k ? 'btn bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-xl font-semibold h-14 rounded-xl active:scale-95' : 'invisible'}
                  ${k === 'DEL' ? 'flex items-center justify-center' : ''}
                `}
              >
                {k === 'DEL' ? <Delete size={20} /> : k}
              </button>
            ))}
          </div>

          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm text-blue-600 hover:underline">
              ← Volver al login con contraseña
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
