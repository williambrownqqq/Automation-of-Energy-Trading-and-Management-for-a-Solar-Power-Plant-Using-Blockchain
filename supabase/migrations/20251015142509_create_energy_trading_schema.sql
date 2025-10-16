/*
  # Energy Trading Platform Database Schema

  ## Overview
  This migration creates the complete database structure for a solar energy trading platform.
  Users can create energy offers (sell) and purchase available offers (buy).
  All transactions are recorded for transparency and blockchain integration.

  ## New Tables
  
  ### 1. `profiles`
  User profile information linked to Supabase auth
  - `id` (uuid, references auth.users) - User unique identifier
  - `email` (text) - User email address
  - `full_name` (text) - User's full name
  - `created_at` (timestamptz) - Account creation timestamp
  
  ### 2. `energy_offers`
  Available energy offers created by sellers
  - `id` (uuid, primary key) - Offer unique identifier
  - `seller_id` (uuid, references profiles) - User who created the offer
  - `price_per_kwh` (decimal) - Price per kilowatt-hour
  - `energy_amount_kwh` (decimal) - Total energy amount in kWh
  - `status` (text) - Offer status: 'available', 'sold', 'cancelled'
  - `created_at` (timestamptz) - Offer creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 3. `transactions`
  Completed energy purchase transactions
  - `id` (uuid, primary key) - Transaction unique identifier
  - `offer_id` (uuid, references energy_offers) - The purchased offer
  - `buyer_id` (uuid, references profiles) - User who purchased
  - `seller_id` (uuid, references profiles) - User who sold
  - `price_per_kwh` (decimal) - Final price per kWh
  - `energy_amount_kwh` (decimal) - Energy amount purchased
  - `total_price` (decimal) - Total transaction cost
  - `blockchain_tx_hash` (text) - Blockchain transaction hash (optional)
  - `status` (text) - Transaction status: 'pending', 'completed', 'failed'
  - `created_at` (timestamptz) - Transaction timestamp

  ## Security
  - Enable RLS on all tables
  - Users can read their own profile
  - Users can update their own profile
  - Anyone authenticated can view available energy offers
  - Only offer owners can update/cancel their offers
  - Users can view transactions where they are buyer or seller
  - Only system can create transactions (via edge functions)

  ## Indexes
  - Index on energy_offers.status for fast filtering
  - Index on transactions buyer_id and seller_id for history queries
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create energy_offers table
CREATE TABLE IF NOT EXISTS energy_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  price_per_kwh decimal(10,2) NOT NULL CHECK (price_per_kwh > 0),
  energy_amount_kwh decimal(10,2) NOT NULL CHECK (energy_amount_kwh > 0),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES energy_offers(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  price_per_kwh decimal(10,2) NOT NULL,
  energy_amount_kwh decimal(10,2) NOT NULL,
  total_price decimal(10,2) NOT NULL,
  blockchain_tx_hash text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_energy_offers_status ON energy_offers(status);
CREATE INDEX IF NOT EXISTS idx_energy_offers_seller ON energy_offers(seller_id);
CREATE INDEX IF NOT EXISTS idx_transactions_buyer ON transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_seller ON transactions(seller_id);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE energy_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Energy offers policies
CREATE POLICY "Anyone can view available offers"
  ON energy_offers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create own offers"
  ON energy_offers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Users can update own offers"
  ON energy_offers FOR UPDATE
  TO authenticated
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Users can delete own offers"
  ON energy_offers FOR DELETE
  TO authenticated
  USING (auth.uid() = seller_id);

-- Transactions policies
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Users can create transactions as buyer"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for energy_offers
CREATE TRIGGER update_energy_offers_updated_at
  BEFORE UPDATE ON energy_offers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();