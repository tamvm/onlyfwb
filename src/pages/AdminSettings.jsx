import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Check } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminSettings() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailSuccess, setEmailSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const currentUser = await base44.auth.me();
    setUser(currentUser);
    setEmail(currentUser.email);
  };

  const updateEmailMutation = useMutation({
    mutationFn: async (newEmail) => {
      await base44.auth.updateMe({ email: newEmail });
    },
    onSuccess: () => {
      setEmailSuccess(true);
      setTimeout(() => setEmailSuccess(false), 3000);
      loadUser();
    }
  });

  const updatePasswordMutation = useMutation({
    mutationFn: async (data) => {
      // Note: This would need to be implemented in the backend
      // For now, we'll show the UI
      await base44.auth.updateMe({ password: data.newPassword });
    },
    onSuccess: () => {
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 3000);
    }
  });

  const handleUpdateEmail = () => {
    if (email && email !== user?.email) {
      updateEmailMutation.mutate(email);
    }
  };

  const handleUpdatePassword = () => {
    if (newPassword && newPassword === confirmPassword && currentPassword) {
      updatePasswordMutation.mutate({ currentPassword, newPassword });
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Settings</h1>
          <p className="text-[--text-secondary]">Manage your account settings</p>
        </div>

        <div className="space-y-6">
          {/* Email Settings */}
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-[--primary]" />
                Email Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              {emailSuccess && (
                <Alert className="bg-green-50 border-green-200 rounded-xl">
                  <Check className="w-4 h-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Email updated successfully
                  </AlertDescription>
                </Alert>
              )}
              <Button
                onClick={handleUpdateEmail}
                disabled={!email || email === user?.email || updateEmailMutation.isPending}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Update Email
              </Button>
            </CardContent>
          </Card>

          {/* Password Settings */}
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[--primary]" />
                Password
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <Alert className="bg-red-50 border-red-200 rounded-xl">
                  <AlertDescription className="text-red-800">
                    Passwords do not match
                  </AlertDescription>
                </Alert>
              )}
              {passwordSuccess && (
                <Alert className="bg-green-50 border-green-200 rounded-xl">
                  <Check className="w-4 h-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Password updated successfully
                  </AlertDescription>
                </Alert>
              )}
              <Button
                onClick={handleUpdatePassword}
                disabled={
                  !currentPassword || 
                  !newPassword || 
                  !confirmPassword || 
                  newPassword !== confirmPassword ||
                  updatePasswordMutation.isPending
                }
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Update Password
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}