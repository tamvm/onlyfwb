
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, DollarSign, MousePointerClick, Clock } from "lucide-react";

export default function WeeklySnapshotCard({ metrics }) {
  const formatCurrency = (cents) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatTime = (seconds) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  };

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-white rounded-2xl shadow-sm border border-purple-100">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold text-[--text-primary]">
              Weekly Snapshot
            </CardTitle>
            <p className="text-xs text-[--text-secondary]">Last 7 days</p>
          </div>
          {metrics && (
            <p className="text-[10px] text-[--text-secondary]">
              Updated {new Date(metrics.updated_date || metrics.created_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[--text-secondary]">
              <TrendingUp className="w-4 h-4" />
              <p className="text-xs">Subs Δ</p>
            </div>
            <p className="text-2xl font-bold text-[--primary]">
              {metrics?.subs_delta > 0 ? '+' : ''}{metrics?.subs_delta || 0}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[--text-secondary]">
              <DollarSign className="w-4 h-4" />
              <p className="text-xs">Earnings</p>
            </div>
            <p className="text-2xl font-bold text-[--primary]">
              {formatCurrency(metrics?.earnings_cents || 0)}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[--text-secondary]">
              <MousePointerClick className="w-4 h-4" />
              <p className="text-xs">PPV CTR</p>
            </div>
            <p className="text-2xl font-bold text-[--primary]">
              {((metrics?.ppv_ctr || 0) * 100).toFixed(1)}%
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[--text-secondary]">
              <Clock className="w-4 h-4" />
              <p className="text-xs">Reply Time</p>
            </div>
            <p className="text-2xl font-bold text-[--primary]">
              {formatTime(metrics?.reply_time_sec || 0)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
