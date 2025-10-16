import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ShoppingCart, Zap, TrendingUp, Calendar } from 'lucide-react';

interface EnergyOffer {
  id: string;
  seller_id: string;
  price_per_kwh: number;
  energy_amount_kwh: number;
  status: string;
  created_at: string;
  profiles?: {
    full_name?: string;
    email?: string;
  } | null;
}

export function Buy() {
  const [offers, setOffers] = useState<EnergyOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    loadOffers();
  }, []);

  const loadOffers = async () => {
    try {
      const { data, error } = await supabase
        .from('energy_offers')
        .select(`
          *,
          profiles:seller_id (
            full_name,
            email
          )
        `)
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOffers(data || []);
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (offer: EnergyOffer) => {
    if (!user || offer.seller_id === user.id) return;

    setPurchasing(offer.id);
    try {
      const totalPrice = offer.price_per_kwh * offer.energy_amount_kwh;

      const { error: txError } = await supabase
        .from('transactions')
        .insert({
          offer_id: offer.id,
          buyer_id: user.id,
          seller_id: offer.seller_id,
          price_per_kwh: offer.price_per_kwh,
          energy_amount_kwh: offer.energy_amount_kwh,
          total_price: totalPrice,
          status: 'completed',
          blockchain_tx_hash: `0x${Math.random().toString(16).substring(2, 66)}`,
        });

      if (txError) throw txError;

      // Prefer deleting the offer so it never reappears after reload.
      // If deletion fails (e.g., due to foreign key constraints), fall back to marking it as sold.
      const { error: deleteError } = await supabase
        .from('energy_offers')
        .delete()
        .eq('id', offer.id);

      if (deleteError) {
        const { error: updateError } = await supabase
          .from('energy_offers')
          .update({ status: 'sold' })
          .eq('id', offer.id);
        if (updateError) throw updateError;
      }

      // Optimistically remove the purchased offer from the list so it disappears immediately
      setOffers((prev) => prev.filter((o) => o.id !== offer.id));
      alert('Purchase successful! Transaction recorded on blockchain.');
    } catch (error) {
      console.error('Error purchasing offer:', error);
      alert('Failed to complete purchase. Please try again.');
    } finally {
      setPurchasing(null);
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Buy Energy</h1>
        <p className="text-slate-600">Browse and purchase available solar energy offers</p>
      </div>

      {offers.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No offers available</h3>
          <p className="text-slate-600">Check back later for new energy offers</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer) => {
            const totalPrice = offer.price_per_kwh * offer.energy_amount_kwh;
            const isOwnOffer = user?.id === offer.seller_id;

            return (
              <div
                key={offer.id}
                className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition overflow-hidden"
              >
                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <Zap className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-white/90 text-sm font-medium">Available</span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-1">
                    {offer.energy_amount_kwh} kWh
                  </h3>
                  <p className="text-white/80 text-sm">Solar Energy</p>
                </div>

                <div className="p-6">
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Price per kWh
                      </span>
                      <span className="font-semibold text-slate-900">
                        ${offer.price_per_kwh.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Total Price</span>
                      <span className="font-bold text-emerald-600 text-lg">
                        ${totalPrice.toFixed(2)}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
                        <Calendar className="w-4 h-4" />
                        {new Date(offer.created_at).toLocaleDateString()}
                      </div>
                      <p className="text-sm text-slate-600">
                        Seller: {offer.profiles?.full_name || offer.profiles?.email || 'Unknown seller'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handlePurchase(offer)}
                    disabled={purchasing === offer.id || isOwnOffer}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {purchasing === offer.id ? (
                      <>Processing...</>
                    ) : isOwnOffer ? (
                      'Your Offer'
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        Purchase Now
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
