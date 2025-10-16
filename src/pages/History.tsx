import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { History as HistoryIcon, ArrowDownLeft, ArrowUpRight, ExternalLink } from 'lucide-react';

interface Transaction {
  id: string;
  offer_id: string;
  buyer_id: string;
  seller_id: string;
  price_per_kwh: number;
  energy_amount_kwh: number;
  total_price: number;
  blockchain_tx_hash: string;
  status: string;
  created_at: string;
  buyer?: {
    full_name?: string;
    email?: string;
  } | null;
  seller?: {
    full_name?: string;
    email?: string;
  } | null;
}

export function History() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    loadTransactions();
  }, [user]);

  const loadTransactions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          *,
          buyer:buyer_id (
            full_name,
            email
          ),
          seller:seller_id (
            full_name,
            email
          )
        `)
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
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
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Transaction History</h1>
        <p className="text-slate-600">View all your energy trading transactions</p>
      </div>

      {transactions.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <HistoryIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No transactions yet</h3>
          <p className="text-slate-600">Your transaction history will appear here</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Type</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Party</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Energy</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Price/kWh</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Total</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Blockchain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {transactions.map((tx) => {
                  const isBuyer = tx.buyer_id === user?.id;
                  const otherParty = isBuyer ? tx.seller : tx.buyer;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {isBuyer ? (
                            <>
                              <ArrowDownLeft className="w-5 h-5 text-red-500" />
                              <span className="font-medium text-slate-900">Purchase</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-5 h-5 text-emerald-500" />
                              <span className="font-medium text-slate-900">Sale</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-slate-900">{otherParty?.full_name || otherParty?.email || 'Unknown user'}</p>
                          <p className="text-sm text-slate-500">{otherParty?.email || ''}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-slate-900">
                          {tx.energy_amount_kwh} kWh
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-900">${tx.price_per_kwh.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-slate-900">
                          ${tx.total_price.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            tx.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : tx.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-600 text-sm">
                          {new Date(tx.created_at).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {tx.blockchain_tx_hash && (
                          <button
                            onClick={() => alert(`Blockchain TX: ${tx.blockchain_tx_hash}`)}
                            className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 text-sm font-medium transition"
                            title={tx.blockchain_tx_hash}
                          >
                            <ExternalLink className="w-4 h-4" />
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
