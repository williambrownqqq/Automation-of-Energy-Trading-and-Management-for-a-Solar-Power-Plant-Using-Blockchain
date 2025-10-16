export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          created_at?: string;
        };
      };
      energy_offers: {
        Row: {
          id: string;
          seller_id: string;
          price_per_kwh: number;
          energy_amount_kwh: number;
          status: 'available' | 'sold' | 'cancelled';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          seller_id: string;
          price_per_kwh: number;
          energy_amount_kwh: number;
          status?: 'available' | 'sold' | 'cancelled';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          seller_id?: string;
          price_per_kwh?: number;
          energy_amount_kwh?: number;
          status?: 'available' | 'sold' | 'cancelled';
          created_at?: string;
          updated_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          offer_id: string;
          buyer_id: string;
          seller_id: string;
          price_per_kwh: number;
          energy_amount_kwh: number;
          total_price: number;
          blockchain_tx_hash: string;
          status: 'pending' | 'completed' | 'failed';
          created_at: string;
        };
        Insert: {
          id?: string;
          offer_id: string;
          buyer_id: string;
          seller_id: string;
          price_per_kwh: number;
          energy_amount_kwh: number;
          total_price: number;
          blockchain_tx_hash?: string;
          status?: 'pending' | 'completed' | 'failed';
          created_at?: string;
        };
        Update: {
          id?: string;
          offer_id?: string;
          buyer_id?: string;
          seller_id?: string;
          price_per_kwh?: number;
          energy_amount_kwh?: number;
          total_price?: number;
          blockchain_tx_hash?: string;
          status?: 'pending' | 'completed' | 'failed';
          created_at?: string;
        };
      };
    };
  };
};
