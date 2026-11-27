export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'driver' | 'manager' | 'branch_manager';
  status?: string;
  assigned_vehicle_id?: string;
  assigned_vehicle?: Vehicle;
  branch_id?: string;
}

export interface Vehicle {
  id: string;
  plate_number: string;
  type: string;
  model?: string;
  status: 'active' | 'maintenance' | 'out_of_service';
}

export interface TrackingUpdate {
  id: string;
  shipment_id: string;
  status: 'pending' | 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception' | 'warehouse' | 'delivering' | 'failed';
  location: string;
  description: string;
  timestamp: string;
}

export interface Shipment {
  id: string;
  tracking_number: string;
  sender_name: string;
  receiver_name: string;
  sender_phone?: string;
  receiver_phone?: string;
  origin: string;
  destination: string;
  province?: string;
  town?: string;
  parcel_size?: 'small' | 'medium' | 'large';
  weight: number;
  price?: number;
  delivery_cost?: number;
  profit?: number;
  status: TrackingUpdate['status'];
  estimated_delivery?: string;
  user_id?: string;
  driver_id?: string;
  branch_id?: string;
  product_description?: string;
  delivery_proof_image?: string;
  delivery_proof_signature?: string;
  dispatch_method?: 'motorbike' | 'car' | 'van' | 'bus';
  dispatch_company_driver?: string;
  dispatch_date?: string;
  created_at: string;
  updates?: TrackingUpdate[];
}

export interface AnalyticsSummary {
  total_revenue: number;
  total_profit: number;
  total_shipments: number;
  pending_deliveries: number;
  in_transit_deliveries: number;
  delivered_parcels: number;
  failed_deliveries: number;
}

export interface SavedAddress {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  address_line: string;
  city: string;
  country: string;
  is_default: boolean;
  created_at: string;
}

export interface PricingEntry {
  id: string;
  province: string;
  town: string;
  small_price: number;
  medium_price: number;
  large_price: number;
  fragile_extra: number;
  estimated_days: string;
}

export interface Branch {
  id: string;
  name: string;
  location: string;
  manager_id?: string;
  province?: string;
  created_at: string;
}
