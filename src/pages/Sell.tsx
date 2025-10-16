import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Zap, DollarSign, Battery, X } from 'lucide-react';

interface MyOffer {
  id: string;
  price_per_kwh: number;
  energy_amount_kwh: number;
  status: string;
  created_at: string;
}

export function Sell() {
  const [myOffers, setMyOffers] = useState<MyOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [pricePerKwh, setPricePerKwh] = useState('');
  const [energyAmount, setEnergyAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadMyOffers();
  }, [user]);

  const loadMyOffers = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('energy_offers')
        .select('*')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyOffers(data || []);
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('energy_offers')
        .insert({
          seller_id: user.id,
          price_per_kwh: parseFloat(pricePerKwh),
          energy_amount_kwh: parseFloat(energyAmount),
          status: 'available',
        });

      if (error) throw error;

      setPricePerKwh('');
      setEnergyAmount('');
      setShowForm(false);
      await loadMyOffers();
      alert('Offer created successfully!');
    } catch (error) {
      console.error('Error creating offer:', error);
      alert('Failed to create offer. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (offerId: string) => {
    try {
      const { error } = await supabase
        .from('energy_offers')
        .update({ status: 'cancelled' })
        .eq('id', offerId);

      if (error) throw error;
      await loadMyOffers();
    } catch (error) {
      console.error('Error cancelling offer:', error);
      alert('Failed to cancel offer. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Sell Energy</h1>
          <p className="text-slate-600">Create offers to sell your solar energy</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-6 py-2.5 rounded-lg transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New Offer
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Create New Offer</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <DollarSign className="w-4 h-4 inline mr-1" />
                  Price per kWh ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={pricePerKwh}
                  onChange={(e) => setPricePerKwh(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                  required
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <Battery className="w-4 h-4 inline mr-1" />
                  Energy Amount (kWh)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={energyAmount}
                  onChange={(e) => setEnergyAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                  required
                  placeholder="0.00"
                />
              </div>
            </div>

            {pricePerKwh && energyAmount && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <p className="text-sm text-slate-600">Total Value</p>
                <p className="text-2xl font-bold text-emerald-600">
                  ${(parseFloat(pricePerKwh) * parseFloat(energyAmount)).toFixed(2)}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Creating...' : 'Create Offer'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2.5 border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">My Offers</h2>

        {myOffers.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <Zap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No offers yet</h3>
            <p className="text-slate-600 mb-4">Create your first energy offer to get started</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-6 py-2.5 rounded-lg transition inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Offer
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myOffers.map((offer) => {
              const totalValue = offer.price_per_kwh * offer.energy_amount_kwh;
              const statusColors = {
                available: 'bg-emerald-100 text-emerald-700',
                sold: 'bg-blue-100 text-blue-700',
                cancelled: 'bg-slate-100 text-slate-700',
              };

              return (
                <div
                  key={offer.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
                >
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[offer.status as keyof typeof statusColors]}`}>
                        {offer.status.charAt(0).toUpperCase() + offer.status.slice(1)}
                      </span>
                      {offer.status === 'available' && (
                        <button
                          onClick={() => handleCancel(offer.id)}
                          className="text-slate-400 hover:text-red-500 transition"
                          title="Cancel offer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    <h3 className="text-2xl font-bold text-slate-900 mb-1">
                      {offer.energy_amount_kwh} kWh
                    </h3>
                    <p className="text-slate-600 text-sm mb-4">
                      ${offer.price_per_kwh.toFixed(2)} per kWh
                    </p>

                    <div className="pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-slate-600 text-sm">Total Value</span>
                        <span className="font-bold text-emerald-600">
                          ${totalValue.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Created {new Date(offer.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
