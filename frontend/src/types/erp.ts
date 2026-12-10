export type Role = "ADMIN" | "OPERATIONS_MANAGER" | "BIOMEDICAL_ENGINEER";

export type AssetStatus =
  | "IN_STOCK"
  | "QC_PASSED"
  | "OUT_ON_RENT"
  | "RETURNED_QUARANTINE"
  | "SANITIZED_READY"
  | "UNDER_REPAIR"
  | "SOLD"
  | "SCRAPPED";

export interface EquipmentModel {
  id: number;
  category: string;
  brand: string;
  model_name: string;
  hsn_code: string;
  gst_rate: number;
  daily_rate: number;
  weekly_rate: number;
  monthly_rate: number;
  security_deposit: number;
  sale_price: number;
}

export interface SerializedAsset {
  id: number;
  asset_tag: string;
  qr_code_payload: string;
  serial_number: string;
  model_id: number;
  purchase_date: string;
  warranty_expiry?: string;
  calibration_due_date?: string;
  status: AssetStatus;
  lifecycle_logs: Array<{ date: string; event: string; by: string }>;
}

export interface Customer {
  id: number;
  customer_type: "B2B_HOSPITAL" | "B2C_PATIENT";
  name: string;
  contact_phone: string;
  address: string;
  state_code: string;
  gstin?: string;
  credit_deposit_balance: number;
}
