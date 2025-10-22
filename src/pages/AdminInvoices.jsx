import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Receipt, Calendar, DollarSign } from "lucide-react";
import { format } from "date-fns";

export default function AdminInvoices() {
  const { data: invoices, isLoading } = useQuery({
    queryKey: ["allInvoices"],
    queryFn: () => base44.entities.Invoice.list("-issued_at"),
    initialData: []
  });

  const { data: models } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list(),
    initialData: []
  });

  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800 border-green-200";
      case "overdue":
        return "bg-red-100 text-red-800 border-red-200";
      case "due":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getModelName = (modelId) => {
    const model = models.find(m => m.id === modelId);
    return model?.display_name || "Unknown Model";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Invoices</h1>
          <p className="text-[--text-secondary]">All model invoices across the platform</p>
        </div>

        <div className="grid gap-4">
          {invoices.length === 0 ? (
            <Card className="rounded-2xl">
              <CardContent className="py-12 text-center">
                <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-[--text-secondary]">No invoices yet</p>
              </CardContent>
            </Card>
          ) : (
            invoices.map((invoice) => (
              <Card key={invoice.id} className="rounded-2xl shadow-sm border border-[--border]">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                        <Receipt className="w-6 h-6 text-[--primary]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-[--text-primary]">
                            {getModelName(invoice.model_id)}
                          </h3>
                          <Badge className={`${getStatusColor(invoice.status)} border`}>
                            {invoice.status.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-[--text-secondary]">Invoice #:</span>
                            <span className="font-medium text-[--text-primary]">
                              {invoice.external_id || invoice.id.slice(0, 8)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                            <DollarSign className="w-4 h-4" />
                            <span className="font-medium text-[--text-primary]">
                              ${(invoice.amount_cents / 100).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                            <Calendar className="w-4 h-4" />
                            <span>
                              Issued: {format(new Date(invoice.issued_at), "dd MMM yyyy")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                            <Calendar className="w-4 h-4" />
                            <span>
                              Due: {format(new Date(invoice.due_at), "dd MMM yyyy")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {invoice.public_url && (
                      <Button
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => window.open(invoice.public_url, "_blank")}
                      >
                        View Invoice
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}