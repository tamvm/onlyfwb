import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, X, User, Clock } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function TicketManager() {
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState("");
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["adminTickets"],
    queryFn: async () => {
      const allFeedback = await base44.entities.Feedback.list("-created_date");
      const models = await base44.entities.Model.list();
      
      // Group by ticket_id
      const ticketMap = {};
      allFeedback.forEach(f => {
        const tid = f.ticket_id || f.id;
        if (!ticketMap[tid]) {
          const model = models.find(m => m.id === f.model_id);
          ticketMap[tid] = {
            id: tid,
            model_id: f.model_id,
            model_name: model?.display_name || "Unknown",
            messages: [],
            status: f.ticket_status || "open",
            created_date: f.created_date
          };
        }
        ticketMap[tid].messages.push(f);
        // Use the latest status
        if (f.ticket_status) ticketMap[tid].status = f.ticket_status;
      });
      
      return Object.values(ticketMap).sort((a, b) => 
        new Date(b.created_date) - new Date(a.created_date)
      );
    },
    staleTime: 30 * 1000,
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, modelId, message }) => {
      const currentUser = await base44.auth.me();
      
      await base44.entities.Feedback.create({
        model_id: modelId,
        body: message,
        type: "admin_reply",
        ticket_id: ticketId,
        ticket_status: "open",
        created_by_user_id: currentUser.id
      });
      
      // Notify model
      await base44.entities.Notification.create({
        model_id: modelId,
        type: "admin_response",
        title: "Admin replied to your ticket",
        body: message.substring(0, 100) + (message.length > 100 ? "..." : ""),
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminTickets"] });
      queryClient.invalidateQueries({ queryKey: ["feedbackTickets"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
      setReplyMessage("");
    },
  });

  const closeTicketMutation = useMutation({
    mutationFn: async (ticket) => {
      for (const msg of ticket.messages) {
        await base44.entities.Feedback.update(msg.id, { ticket_status: "closed" });
      }
      
      // Notify model
      await base44.entities.Notification.create({
        model_id: ticket.model_id,
        type: "admin_response",
        title: "Ticket Closed",
        body: "Your support ticket has been resolved and closed.",
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminTickets"] });
      queryClient.invalidateQueries({ queryKey: ["feedbackTickets"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
      setSelectedTicket(null);
    },
  });

  const handleReply = () => {
    if (!replyMessage.trim() || !selectedTicket) return;
    
    replyMutation.mutate({
      ticketId: selectedTicket.id,
      modelId: selectedTicket.model_id,
      message: replyMessage
    });
  };

  const openTickets = tickets.filter(t => t.status === "open");
  const closedTickets = tickets.filter(t => t.status === "closed");

  return (
    <>
      <Card className="rounded-2xl shadow-sm border border-[--border]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Support Tickets
              </CardTitle>
            </div>
            {openTickets.length > 0 && (
              <Badge className="bg-red-500 text-white">
                {openTickets.length} Open
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <div className="space-y-3">
              {openTickets.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No open tickets
                </p>
              ) : (
                <>
                  <h4 className="text-xs font-semibold text-[--text-secondary] uppercase">Open Tickets</h4>
                  {openTickets.map((ticket) => (
                    <Card
                      key={ticket.id}
                      className="cursor-pointer hover:shadow-md transition-shadow rounded-xl"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-[--primary]" />
                            <p className="font-semibold text-sm text-[--text-primary]">
                              {ticket.model_name}
                            </p>
                          </div>
                          <Badge className="bg-orange-100 text-orange-800 text-xs">
                            {ticket.messages.length} messages
                          </Badge>
                        </div>
                        <p className="text-sm text-[--text-secondary] line-clamp-2 mb-2">
                          {ticket.messages[0]?.body}
                        </p>
                        <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                          <Clock className="w-3 h-3" />
                          {format(new Date(ticket.created_date), "dd MMM yyyy, HH:mm")}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </>
              )}
              
              {closedTickets.length > 0 && (
                <>
                  <h4 className="text-xs font-semibold text-[--text-secondary] uppercase mt-6">Recent Closed</h4>
                  {closedTickets.slice(0, 3).map((ticket) => (
                    <Card
                      key={ticket.id}
                      className="cursor-pointer hover:shadow-md transition-shadow rounded-xl bg-gray-50"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <p className="font-semibold text-sm text-[--text-primary]">
                              {ticket.model_name}
                            </p>
                          </div>
                          <Badge className="bg-gray-200 text-gray-700 text-xs">
                            Closed
                          </Badge>
                        </div>
                        <p className="text-sm text-[--text-secondary] line-clamp-1">
                          {ticket.messages[0]?.body}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Ticket Detail Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <DialogContent className="rounded-2xl bg-white max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[--text-primary]">
                Ticket: {selectedTicket?.model_name}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Badge className={selectedTicket?.status === "open" ? "bg-orange-100 text-orange-800" : "bg-gray-200 text-gray-700"}>
                  {selectedTicket?.status}
                </Badge>
              </div>
            </div>
          </DialogHeader>
          
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-4">
              {selectedTicket?.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-4 rounded-xl ${
                    msg.type === "model_message"
                      ? "bg-purple-50 ml-4"
                      : "bg-gray-100 mr-4"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-xs font-semibold text-[--text-secondary]">
                      {msg.type === "model_message" ? selectedTicket.model_name : "Admin"}
                    </p>
                    <p className="text-xs text-[--text-secondary]">
                      {format(new Date(msg.created_date), "dd MMM, HH:mm")}
                    </p>
                  </div>
                  <p className="text-sm text-[--text-primary] whitespace-pre-wrap">
                    {msg.body}
                  </p>
                </div>
              ))}
            </div>
          </ScrollArea>

          {selectedTicket?.status === "open" && (
            <div className="space-y-3 border-t pt-4">
              <Textarea
                placeholder="Type your reply..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className="rounded-xl resize-none"
                rows={3}
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleReply}
                  disabled={!replyMessage.trim() || replyMutation.isPending}
                  className="flex-1 bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Send Reply
                </Button>
                <Button
                  onClick={() => closeTicketMutation.mutate(selectedTicket)}
                  disabled={closeTicketMutation.isPending}
                  variant="outline"
                  className="rounded-xl"
                >
                  <X className="w-4 h-4 mr-2" />
                  Close Ticket
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}