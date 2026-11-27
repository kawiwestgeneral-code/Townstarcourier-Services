import React, { useMemo, useState } from 'react';
import {
  Truck,
  Clock,
  Users,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { Shipment } from '../types';

export interface FleetVehicleSummary {
  id: string;
  plate_number: string;
  type: string;
  make?: string | null;
  model?: string | null;
  mileage?: number;
  status: 'active' | 'maintenance' | 'out_of_service' | string;
  last_maintenance?: string | null;
  next_maintenance_date?: string | null;
  driver_name?: string | null;
  branch_name?: string | null;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  status?: string;
  branch_id?: string | null;
  assigned_vehicle_id?: string | null;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  read: number;
  created_at: string;
}

interface AlertItem {
  id: string;
  source: 'Fleet' | 'Orders' | 'System';
  severity: 'critical' | 'warning';
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
  notificationId?: string;
}

interface KpiSummaryProps {
  shipments: Shipment[];
  vehicles: FleetVehicleSummary[];
  users: AdminUserSummary[];
  notifications: SystemNotification[];
  loading: boolean;
  onFilterShipments: (status: string) => void;
  onOpenFleet: () => void;
  onDismissNotification: (notificationId: string) => void;
}

export default function KpiSummary({
  shipments,
  vehicles,
  users,
  notifications,
  loading,
  onFilterShipments,
  onOpenFleet,
  onDismissNotification,
}: KpiSummaryProps) {
  const [alertsExpanded, setAlertsExpanded] = useState(false);

  const metrics = useMemo(() => {
    const activeStatuses = ['picked_up', 'in_transit', 'out_for_delivery', 'delivering'];
    const pendingStatuses = ['pending', 'warehouse'];

    const activeDeliveries = shipments.filter((s) => activeStatuses.includes(s.status));
    const inTransitCount = shipments.filter((s) => s.status === 'in_transit').length;
    const outForDeliveryCount = shipments.filter((s) =>
      ['out_for_delivery', 'delivering'].includes(s.status)
    ).length;

    const pendingOrders = shipments.filter((s) => pendingStatuses.includes(s.status));
    const unassignedPendingCount = pendingOrders.filter((s) => !s.driver_id).length;

    const activeDrivers = users.filter(
      (u) => u.role === 'driver' && u.status !== 'suspended'
    );
    const activeVehicleIds = new Set(
      vehicles.filter((v) => v.status === 'active').map((v) => v.id)
    );

    const engagedDriverIds = new Set<string>();
    activeDeliveries.forEach((s) => {
      if (s.driver_id) engagedDriverIds.add(s.driver_id);
    });
    pendingOrders.forEach((s) => {
      if (s.driver_id) engagedDriverIds.add(s.driver_id);
    });

    const vehicleAssignedCount = activeDrivers.filter(
      (d) => d.assigned_vehicle_id && activeVehicleIds.has(d.assigned_vehicle_id)
    ).length;

    const utilizedDriversCount = engagedDriverIds.size;
    const utilizationPct =
      activeDrivers.length > 0
        ? Math.round((utilizedDriversCount / activeDrivers.length) * 100)
        : 0;

    const activeVehiclesCount = activeVehicleIds.size;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const alertItems: AlertItem[] = [];

    vehicles.forEach((v) => {
      if (v.status === 'out_of_service') {
        alertItems.push({
          id: `veh-oos-${v.id}`,
          source: 'Fleet',
          severity: 'critical',
          title: `${v.plate_number} out of service`,
          detail: `${v.make || ''} ${v.model || v.type} requires immediate fleet review.`.trim(),
          actionLabel: 'Inspect Fleet',
          onAction: onOpenFleet,
        });
      } else if (v.status === 'maintenance') {
        alertItems.push({
          id: `veh-maint-${v.id}`,
          source: 'Fleet',
          severity: 'warning',
          title: `${v.plate_number} in maintenance`,
          detail: `${v.make || ''} ${v.model || v.type} is offline for scheduled service.`.trim(),
          actionLabel: 'Inspect Fleet',
          onAction: onOpenFleet,
        });
      } else if (v.next_maintenance_date) {
        const dueDate = new Date(v.next_maintenance_date);
        if (!Number.isNaN(dueDate.getTime()) && dueDate < today) {
          alertItems.push({
            id: `veh-due-${v.id}`,
            source: 'Fleet',
            severity: 'warning',
            title: `${v.plate_number} service overdue`,
            detail: `Scheduled maintenance date (${v.next_maintenance_date}) has passed.`,
            actionLabel: 'Inspect Fleet',
            onAction: onOpenFleet,
          });
        }
      }
    });

    shipments.forEach((s) => {
      if (s.status === 'exception' || s.status === 'failed') {
        alertItems.push({
          id: `ship-exc-${s.id}`,
          source: 'Orders',
          severity: 'critical',
          title: `${s.tracking_number} delivery exception`,
          detail: `Route ${s.origin} to ${s.destination} requires dispatcher intervention.`,
          actionLabel: 'View Exceptions',
          onAction: () => onFilterShipments('exception'),
        });
      }
    });

    if (unassignedPendingCount > 0) {
      alertItems.push({
        id: 'orders-unassigned',
        source: 'Orders',
        severity: 'warning',
        title: `${unassignedPendingCount} unassigned pending ${unassignedPendingCount === 1 ? 'order' : 'orders'}`,
        detail: 'Pending shipments are waiting in the queue for driver assignment.',
        actionLabel: 'View Pending',
        onAction: () => onFilterShipments('pending'),
      });
    }

    notifications
      .filter((n) => n.read === 0)
      .forEach((n) => {
        alertItems.push({
          id: `notif-${n.id}`,
          source: 'System',
          severity: n.type === 'alert' ? 'critical' : 'warning',
          title: n.title,
          detail: n.message,
          notificationId: n.id,
        });
      });

    const criticalCount = alertItems.filter((a) => a.severity === 'critical').length;

    return {
      activeDeliveriesCount: activeDeliveries.length,
      inTransitCount,
      outForDeliveryCount,
      pendingOrdersCount: pendingOrders.length,
      unassignedPendingCount,
      utilizedDriversCount,
      totalDriversCount: activeDrivers.length,
      utilizationPct,
      vehicleAssignedCount,
      activeVehiclesCount,
      totalVehiclesCount: vehicles.length,
      alertItems,
      criticalCount,
    };
  }, [shipments, vehicles, users, notifications, onFilterShipments, onOpenFleet]);

  if (loading) {
    return (
      <section aria-label="KPI Summary" className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="h-5 w-32 bg-[#D5E0E2]/40 rounded animate-pulse" />
          <div className="h-4 w-48 bg-[#D5E0E2]/30 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#D5E0E2]/40 p-6 space-y-4 animate-pulse"
            >
              <div className="h-4 w-28 bg-[#EEF4F5] rounded" />
              <div className="h-9 w-20 bg-[#EEF4F5] rounded" />
              <div className="h-3.5 w-40 bg-[#EEF4F5] rounded" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="KPI Summary" className="mb-8">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <h2 className="text-[15px] font-semibold text-[#1F292B] tracking-tight">
          KPI Summary
        </h2>
        <p className="text-[12px] font-medium text-[#5A6B6E] tabular-nums">
          {shipments.length} total shipments · {metrics.activeVehiclesCount}/{metrics.totalVehiclesCount} fleet active
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Active Deliveries */}
        <button
          type="button"
          onClick={() => onFilterShipments('active')}
          className="text-left bg-white rounded-2xl border border-[#D5E0E2]/40 p-5 sm:p-6 hover:border-[#F26D0E]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26D0E] transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-[#5A6B6E]">Active Deliveries</span>
            <Truck className="h-4 w-4 text-[#F26D0E]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-[#1F292B] tracking-tight tabular-nums">
              {metrics.activeDeliveriesCount}
            </span>
            <span className="inline-flex items-center text-[12px] font-medium text-[#F26D0E] group-hover:underline whitespace-nowrap shrink-0">
              Filter <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 pt-3 border-t border-[#D5E0E2]/25 text-[12px] font-medium text-[#5A6B6E] tabular-nums">
            {metrics.inTransitCount} in transit · {metrics.outForDeliveryCount} out for delivery
          </p>
        </button>

        {/* Pending Orders */}
        <button
          type="button"
          onClick={() => onFilterShipments('pending')}
          className="text-left bg-white rounded-2xl border border-[#D5E0E2]/40 p-5 sm:p-6 hover:border-[#F26D0E]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26D0E] transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-[#5A6B6E]">Pending Orders</span>
            <Clock
              className={`h-4 w-4 ${
                metrics.unassignedPendingCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-[#1F292B] tracking-tight tabular-nums">
              {metrics.pendingOrdersCount}
            </span>
            <span
              className={`text-[12px] font-semibold whitespace-nowrap shrink-0 ${
                metrics.unassignedPendingCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
            >
              {metrics.unassignedPendingCount > 0 ? 'Needs dispatch' : 'Queue clear'}
            </span>
          </div>
          <p className="mt-3 pt-3 border-t border-[#D5E0E2]/25 text-[12px] font-medium text-[#5A6B6E] tabular-nums">
            {metrics.unassignedPendingCount} awaiting driver · {metrics.pendingOrdersCount - metrics.unassignedPendingCount} assigned
          </p>
        </button>

        {/* Driver Utilization */}
        <button
          type="button"
          onClick={onOpenFleet}
          className="text-left bg-white rounded-2xl border border-[#D5E0E2]/40 p-5 sm:p-6 hover:border-[#F26D0E]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26D0E] transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-[#5A6B6E]">Driver Utilization</span>
            <Users className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-[#1F292B] tracking-tight tabular-nums">
              {metrics.utilizationPct}%
            </span>
            <span className="inline-flex items-center text-[12px] font-medium text-[#F26D0E] group-hover:underline whitespace-nowrap shrink-0">
              Fleet <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 pt-3 border-t border-[#D5E0E2]/25 text-[12px] font-medium text-[#5A6B6E] tabular-nums">
            {metrics.utilizedDriversCount} of {metrics.totalDriversCount} drivers on route · {metrics.vehicleAssignedCount} paired
          </p>
        </button>

        {/* System Alerts */}
        <button
          type="button"
          onClick={() => setAlertsExpanded((prev) => !prev)}
          aria-expanded={alertsExpanded}
          className="text-left bg-white rounded-2xl border border-[#D5E0E2]/40 p-5 sm:p-6 hover:border-[#F26D0E]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26D0E] transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-[#5A6B6E]">System Alerts</span>
            {metrics.alertItems.length > 0 ? (
              <AlertTriangle
                className={`h-4 w-4 ${
                  metrics.criticalCount > 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                }`}
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-[#1F292B] tracking-tight tabular-nums">
              {metrics.alertItems.length}
            </span>
            <span
              className={`inline-flex items-center text-[12px] font-semibold whitespace-nowrap shrink-0 ${
                metrics.criticalCount > 0
                  ? 'text-[#DC2626]'
                  : metrics.alertItems.length > 0
                  ? 'text-[#D97706]'
                  : 'text-[#16A34A]'
              }`}
            >
              {metrics.criticalCount > 0
                ? 'Critical'
                : metrics.alertItems.length > 0
                ? 'Attention'
                : 'Nominal'}
              {alertsExpanded ? (
                <ChevronUp className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
              )}
            </span>
          </div>
          <p className="mt-3 pt-3 border-t border-[#D5E0E2]/25 text-[12px] font-medium text-[#5A6B6E] tabular-nums">
            {metrics.criticalCount} critical · {metrics.alertItems.length - metrics.criticalCount} warnings
          </p>
        </button>
      </div>

      {/* Expandable System Alerts Breakdown */}
      {alertsExpanded && (
        <div className="mt-4 bg-white rounded-2xl border border-[#D5E0E2]/40 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-[#D5E0E2]/25 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] min-w-0">
              <span className="font-semibold text-[#1F292B] truncate">Active System & Fleet Alerts</span>
              <span aria-hidden="true" className="text-[#5A6B6E]">·</span>
              <span className="text-[#5A6B6E] tabular-nums shrink-0">{metrics.alertItems.length} items</span>
            </div>
            <button
              type="button"
              onClick={() => setAlertsExpanded(false)}
              className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#5A6B6E] hover:text-[#1F292B] rounded-lg transition-colors shrink-0"
              aria-label="Close alerts panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {metrics.alertItems.length === 0 ? (
            <div className="px-5 sm:px-6 py-8 text-center text-[13px] text-[#5A6B6E] font-medium">
              All fleet vehicles, order queues, and system feeds are operating normally.
            </div>
          ) : (
            <div className="divide-y divide-[#D5E0E2]/25">
              {metrics.alertItems.map((alert) => (
                <div
                  key={alert.id}
                  className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EEF4F5]/60 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[12px] font-medium">
                      <span
                        className={`font-semibold ${
                          alert.severity === 'critical' ? 'text-[#DC2626]' : 'text-[#D97706]'
                        }`}
                      >
                        {alert.severity === 'critical' ? 'Critical' : 'Warning'}
                      </span>
                      <span aria-hidden="true" className="text-[#5A6B6E]">·</span>
                      <span className="text-[#5A6B6E]">{alert.source}</span>
                    </div>
                    <p className="text-[14px] font-semibold text-[#1F292B]">{alert.title}</p>
                    <p className="text-[13px] text-[#5A6B6E]">{alert.detail}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                    {alert.onAction && alert.actionLabel && (
                      <button
                        type="button"
                        onClick={alert.onAction}
                        className="px-4 py-2.5 min-h-[40px] bg-[#EEF4F5] hover:bg-[#0B3033] hover:text-white text-[#1F292B] rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        {alert.actionLabel}
                      </button>
                    )}
                    {alert.notificationId && (
                      <button
                        type="button"
                        onClick={() => onDismissNotification(alert.notificationId!)}
                        className="px-4 py-2.5 min-h-[40px] bg-[#EEF4F5] hover:bg-[#e5e5ea] text-[#1F292B] rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
