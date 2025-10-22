
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, AlertCircle, Calendar } from "lucide-react";
import WeeklyUpdateManager from "../components/admin/WeeklyUpdateManager";
import NotificationCenter from "../components/admin/NotificationCenter";
import TicketManager from "../components/admin/TicketManager";

export default function AdminDashboard() {
  const { data: models } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list(),
    initialData: []
  });

  const { data: invoices } = useQuery({
    queryKey: ["allInvoices"],
    queryFn: () => base44.entities.Invoice.list(),
    initialData: []
  });

  const totalMRR = invoices
    .filter(inv => inv.status === "paid")
    .reduce((sum, inv) => sum + inv.amount_cents, 0) / 100;

  const overdueInvoices = invoices.filter(inv => inv.status === "overdue").length;

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Admin Dashboard</h1>
          <p className="text-[--text-secondary]">Manage your model portal</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-[--text-secondary]">
                Total Models
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-[--primary]" />
                </div>
                <p className="text-3xl font-bold text-[--text-primary]">{models.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-[--text-secondary]">
                MRR Estimate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
                <p className="text-3xl font-bold text-[--text-primary]">
                  ${totalMRR.toFixed(0)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-[--text-secondary]">
                Overdue Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
                <p className="text-3xl font-bold text-[--text-primary]">{overdueInvoices}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-[--text-secondary]">
                Active Models
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-3xl font-bold text-[--text-primary]">
                  {models.filter(m => m.status === "active").length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <WeeklyUpdateManager />
            <TicketManager />
          </div>
          <div>
            <NotificationCenter />
          </div>
        </div>
      </div>
    </div>
  );
}
