export interface TransactionLedger {
  source_node: string;
  destination_node: string;
  allocated_asset_volume: number;
  infrastructure_maintenance_fee: number;
  validation_status: string;
}

export interface PulseResponse {
  status: string;
  frequency_hz: number;
}
