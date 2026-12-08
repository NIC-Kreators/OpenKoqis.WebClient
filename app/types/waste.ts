// Re-export clean dashboard domain DTOs from the API layer.
// Embedded physics (sonar distance, blind zone, speed of sound) and
// API-side signal processing (Hampel filter) are intentionally excluded.
export type {
  AlertDto as SmartAlert,
  AlertSeverity,
  AlertType,
  BinDto as Container,
  BinForecastDto,
  BinStatus as ContainerStatus,
  BinTelemetryDto as Reading,
  BinType as ContainerType,
  DashboardSummaryDto,
  DepotDto,
  ForecastOverviewDto,
  PickupDto as Pickup,
  RouteStopDto as RouteStop,
  SensorInfoDto as SensorNode,
  TruckDto as Truck,
  WasteRouteDto as WasteRoute
} from '~/api/types'
