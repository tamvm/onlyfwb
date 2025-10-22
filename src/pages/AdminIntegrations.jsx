
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Settings, CheckCircle, AlertCircle, Key, Link as LinkIcon, BarChart3, Clock } from "lucide-react"; // Added Clock icon for pending
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminIntegrations() {
  const [showXeroDialog, setShowXeroDialog] = useState(false);
  const [showOFDialog, setShowOFDialog] = useState(false);
  const [xeroApiKey, setXeroApiKey] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  // Replaced ofApiKey and ofApiSecret with ofHandle
  const [ofHandle, setOfHandle] = useState("");

  const queryClient = useQueryClient();

  const { data: models } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list(),
    initialData: []
  });

  // Removed updateModelMutation for OF, replaced with createPendingLinkMutation
  const createPendingLinkMutation = useMutation({
    mutationFn: async ({ modelId, handle, provider = "mock" }) => {
      // Update model with handle and pending status
      await base44.entities.Model.update(modelId, {
        of_account_handle: handle,
        connection_status: "pending"
      });
      
      // Create or update external connection
      // Note: The outline uses .filter and then checks existingConnections.length.
      // Assuming ExternalConnection has a unique constraint or this is for idempotency.
      const existingConnections = await base44.entities.ExternalConnection.filter({
        model_id: modelId
      });
      
      if (existingConnections.length > 0) {
        await base44.entities.ExternalConnection.update(existingConnections[0].id, {
          provider,
          handle,
          status: "pending"
        });
      } else {
        await base44.entities.ExternalConnection.create({
          model_id: modelId,
          provider,
          handle,
          status: "pending"
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["externalConnections"] }); // Invalidate if there's a query for this
      setShowOFDialog(false);
      setSelectedModel("");
      setOfHandle(""); // Reset the new handle state
    }
  });

  const handleConnectOF = () => {
    if (!selectedModel || !ofHandle) return;
    
    // Extract handle from URL if full URL provided
    let handle = ofHandle;
    if (handle.includes("onlyfans.com/")) {
      handle = handle.split("onlyfans.com/")[1].split("?")[0].split("/")[0];
    }
    handle = handle.replace("@", ""); // Remove leading '@' if present
    
    createPendingLinkMutation.mutate({
      modelId: selectedModel,
      handle,
      provider: "mock" // Assuming 'mock' is a valid provider for now
    });
  };

  // Filter models based on new connection_status
  const connectedModels = models.filter(m => m.connection_status === "connected");
  const pendingModels = models.filter(m => m.connection_status === "pending");

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Integrations</h1>
          <p className="text-[--text-secondary]">Connect external services to automate workflows</p>
        </div>

        <div className="grid gap-6">
          {/* Xero Integration */}
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                    <Settings className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-semibold text-[--text-primary]">
                      Xero Accounting
                    </CardTitle>
                    <p className="text-sm text-[--text-secondary] mt-1">
                      Automatically sync invoices and payments
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200">
                  Coming Soon
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-4">
                <p className="text-sm text-blue-900 mb-3">
                  <strong>How it works:</strong> Connect your Xero account to automatically:
                </p>
                <ul className="text-sm text-blue-800 space-y-2 ml-4">
                  <li>• Upload invoices to model dashboards when created in Xero</li>
                  <li>• Mark invoices as paid automatically when payment is recorded</li>
                  <li>• Link model email addresses to their Xero contacts</li>
                </ul>
              </div>
              
              <Button
                onClick={() => setShowXeroDialog(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                <LinkIcon className="w-4 h-4 mr-2" />
                Connect Xero Account
              </Button>
            </CardContent>
          </Card>

          {/* OnlyFans Integration */}
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                    <BarChart3 className="w-6 h-6 text-[--primary]" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-semibold text-[--text-primary]">
                      OnlyFans Analytics
                    </CardTitle>
                    <p className="text-sm text-[--text-secondary] mt-1">
                      Fetch real-time metrics and analytics
                    </p>
                  </div>
                </div>
                {/* Display overall status badge */}
                {connectedModels.length > 0 && (
                  <Badge className="bg-green-50 text-green-800 border-green-200 border">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Active
                  </Badge>
                )}
                {connectedModels.length === 0 && pendingModels.length > 0 && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-800 border-blue-200">
                    <Clock className="w-3 h-3 mr-1" />
                    Pending
                  </Badge>
                )}
                {connectedModels.length === 0 && pendingModels.length === 0 && (
                   <Badge variant="outline" className="bg-gray-50 text-gray-800 border-gray-200">
                     <AlertCircle className="w-3 h-3 mr-1" />
                     Not Configured
                   </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 mb-4">
                <p className="text-sm text-purple-900 mb-3">
                  <strong>Connection Status:</strong>
                </p>
                {connectedModels.length === 0 && pendingModels.length === 0 ? (
                  <p className="text-sm text-purple-800">No OnlyFans accounts connected or pending.</p>
                ) : (
                  <div className="space-y-2">
                    {connectedModels.map((model) => (
                      <div key={model.id} className="flex items-center justify-between bg-white rounded-lg p-2">
                        <span className="text-sm font-medium text-[--text-primary]">
                          {model.display_name}
                        </span>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Connected
                        </Badge>
                      </div>
                    ))}
                    {pendingModels.map((model) => (
                      <div key={model.id} className="flex items-center justify-between bg-white rounded-lg p-2">
                        <span className="text-sm font-medium text-[--text-primary]">
                          {model.display_name}
                        </span>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button
                onClick={() => setShowOFDialog(true)}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Key className="w-4 h-4 mr-2" />
                Connect Model Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Xero Connection Dialog */}
      <Dialog open={showXeroDialog} onOpenChange={setShowXeroDialog}>
        <DialogContent className="rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">Connect Xero Account</DialogTitle>
            <DialogDescription>
              Enter your Xero API credentials to enable automated invoice syncing.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-900 mb-1">
                    Integration In Development
                  </p>
                  <p className="text-sm text-yellow-800">
                    This feature is currently being built. Once completed, you'll be able to connect your Xero account here to automatically sync invoices with your models' dashboards.
                  </p>
                </div>
              </div>
            </div>
            
            <div>
              <Label htmlFor="xero_api_key">Xero API Key</Label>
              <Input
                id="xero_api_key"
                type="password"
                value={xeroApiKey}
                onChange={(e) => setXeroApiKey(e.target.value)}
                placeholder="Enter your Xero API key"
                className="rounded-xl"
                disabled
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
              <p className="text-xs text-blue-900">
                <strong>How to get your API key:</strong> Log into Xero → Settings → Connected Apps → Generate API Key
              </p>
            </div>

            <Button
              disabled
              className="w-full bg-gray-400 rounded-xl cursor-not-allowed"
            >
              Coming Soon
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* OnlyFans Connection Dialog */}
      <Dialog open={showOFDialog} onOpenChange={setShowOFDialog}>
        <DialogContent className="rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">Connect OnlyFans Account</DialogTitle>
            <DialogDescription>
              Create a pending link for a model's OnlyFans account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="model">Select Model</Label>
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Choose a model" />
                </SelectTrigger>
                <SelectContent>
                  {models
                    .filter(m => m.connection_status !== "connected") // Only show models not yet fully connected
                    .map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.display_name}
                        {model.connection_status === "pending" && " (Pending)"}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="of_handle">Profile URL or Handle</Label>
              <Input
                id="of_handle"
                value={ofHandle}
                onChange={(e) => setOfHandle(e.target.value)}
                placeholder="https://www.onlyfans.com/username or @username"
                className="rounded-xl"
              />
              <p className="text-xs text-[--text-secondary] mt-1">
                Enter full OnlyFans URL or just the handle
              </p>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
              <p className="text-xs text-purple-900">
                <strong>Note:</strong> This will create a pending link. Complete the connection from Admin → Models by clicking "Open" on the pending model.
              </p>
            </div>

            <Button
              onClick={handleConnectOF}
              disabled={!selectedModel || !ofHandle || createPendingLinkMutation.isPending}
              className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              {createPendingLinkMutation.isPending ? "Creating..." : "Create Pending Link"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
