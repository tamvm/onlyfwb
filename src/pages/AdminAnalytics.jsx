import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export default function AdminAnalytics() {
  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Analytics</h1>
          <p className="text-[--text-secondary]">Performance data across all models</p>
        </div>

        <Card className="rounded-2xl">
          <CardContent className="py-12 text-center">
            <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-[--text-secondary]">Analytics coming soon</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}