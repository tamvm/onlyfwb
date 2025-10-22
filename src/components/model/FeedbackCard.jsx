import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send, Plus, Clock, Maximize2, X } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function FeedbackCard({ modelId }) {
  const [showNewTicketDialog, setShowNewTicketDialog] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [message, setMessage] = useState("");
  const [newTicketMessage, setNewTicketMessage] = useState("");
  const [showExpandedView, setShowExpandedView] = useState(false);
  const queryClient = useQueryClient();

  const { data: tickets = [] } = useQuery({
    queryKey: ["feedbackTickets", modelId],
    queryFn: async () => {
      const allFeedback = await base44.entities.Feedback.filter({ model_id: modelId }, "-created_date");
      
      const ticketMap = {};
      allFeedback.forEach(f => {
        const tid = f.ticket_id || f.id;
        
        if (!ticketMap[tid]) {
          ticketMap[tid] = {
            id: tid,
            messages: [],
            status: "open",
            created_date: f.created_date
          };
        }
        
        if (new Date(f.created_date) < new Date(ticketMap[tid].created_date)) {
            ticketMap[tid].created_date = f.created_date;
        }
        
        ticketMap[tid].messages.push(f);
        
        if (f.ticket_status) {
            ticketMap[tid].status = f.ticket_status;
        }
      });
      
      Object.values(ticketMap).forEach(ticket => {
        ticket.messages.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
      });

      return Object.values(ticketMap).sort((a, b) => 
        new Date(b.created_date) - new Date(a.created_date)
      );
    },
    enabled: !!modelId,
  });

  const createTicketMutation = useMutation({
    mutationFn: async (messageText) => {
      const ticketId = `ticket_${Date.now()}`;
      const feedback = await base44.entities.Feedback.create({
        model_id: modelId,
        body: messageText,
        type: "model_message",
        ticket_id: ticketId,
        ticket_status: "open",
        created_by_user_id: null
      });
      
      await base44.entities.Notification.create({
        model_id: modelId,
        type: "admin_alert",
        title: "New Support Ticket",
        body: messageText.substring(0, 100) + (messageText.length > 100 ? "..." : ""),
        is_read: false
      });
      
      return { feedback, ticketId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedbackTickets"] });
      queryClient.invalidateQueries({ queryKey: ["adminNotifications"] });
      setShowNewTicketDialog(false);
      setNewTicketMessage("");
    },
  });

  const replyToTicketMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.Feedback.create(data);
      
      await base44.entities.Notification.create({
        model_id: modelId,
        type: "admin_alert",
        title: "Ticket Reply",
        body: data.body.substring(0, 100) + (data.body.length > 100 ? "..." : ""),
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedbackTickets"] });
      queryClient.invalidateQueries({ queryKey: ["adminNotifications"] });
      setMessage("");
    },
  });

  const closeTicketMutation = useMutation({
    mutationFn: async (ticketId) => {
      const feedbackItems = await base44.entities.Feedback.filter({ ticket_id: ticketId });
      for (const item of feedbackItems) {
        await base44.entities.Feedback.update(item.id, { ticket_status: "closed" });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedbackTickets"] });
      setSelectedTicket(null);
    },
  });

  const handleCreateTicket = () => {
    if (!newTicketMessage.trim()) return;
    createTicketMutation.mutate(newTicketMessage);
  };

  const handleReply = () => {
    if (!message.trim() || !selectedTicket) return;
    
    replyToTicketMutation.mutate({
      model_id: modelId,
      body: message,
      type: "model_message",
      ticket_id: selectedTicket.id,
      ticket_status: "open",
      created_by_user_id: null
    });
  };

  const handleCloseTicket = () => {
    if (!selectedTicket) return;
    closeTicketMutation.mutate(selectedTicket.id);
  };

  const openTickets = tickets.filter(t => t.status === "open");
  const closedTickets = tickets.filter(t => t.status === "closed");

  return (
    <>
      <Card 
        className="bg-white rounded-2xl shadow-sm border border-[--border] h-full flex flex-col relative"
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Support Tickets
              </CardTitle>
            </div>
            <Button
              size="sm"
              onClick={() => setShowNewTicketDialog(true)}
              className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              <Plus className="w-4 h-4 mr-1" />
              New
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col relative">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {openTickets.length === 0 && closedTickets.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No tickets yet. Click "New" to create one.
                </p>
              ) : (
                <>
                  {openTickets.length > 0 && openTickets.slice(0, 2).map((ticket) => (
                    <Card
                      key={ticket.id}
                      className="cursor-pointer hover:shadow-md transition-shadow rounded-xl"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-medium text-sm text-[--text-primary] line-clamp-1">
                            {ticket.messages[0]?.body.substring(0, 40)}...
                          </p>
                          <Badge className="bg-orange-100 text-orange-800 text-xs flex-shrink-0">
                            {ticket.messages.length}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                          <Clock className="w-3 h-3" />
                          {format(new Date(ticket.created_date), "dd MMM")}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {openTickets.length > 2 && (
                    <p className="text-xs text-[--text-secondary] text-center pt-2">
                      +{openTickets.length - 2} more open tickets
                    </p>
                  )}
                </>
              )}
            </div>
          </ScrollArea>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setShowExpandedView(true)}
            className="absolute bottom-2 right-2 h-6 w-6 rounded-lg hover:bg-gray-100"
          >
            <Maximize2 className="w-3 h-3 text-[--text-secondary]" />
          </Button>
        </CardContent>
      </Card>

      {/* New Ticket Dialog */}
      <Dialog open={showNewTicketDialog} onOpenChange={setShowNewTicketDialog}>
        <DialogContent className="rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">Create Support Ticket</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Describe your issue..."
              value={newTicketMessage}
              onChange={(e) => setNewTicketMessage(e.target.value)}
              className="rounded-xl resize-none"
              rows={4}
            />
            <Button
              onClick={handleCreateTicket}
              disabled={!newTicketMessage.trim() || createTicketMutation.isPending}
              className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              <Send className="w-4 h-4 mr-2" />
              Create Ticket
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Expanded View Dialog */}
      <Dialog open={showExpandedView} onOpenChange={setShowExpandedView}>
        <DialogContent className="rounded-2xl bg-white max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[--text-primary]">All Support Tickets</DialogTitle>
              <Button
                size="sm"
                onClick={() => {
                  setShowExpandedView(false);
                  setShowNewTicketDialog(true);
                }}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Ticket
              </Button>
            </div>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-4">
              {openTickets.length === 0 && closedTickets.length === 0 ? (
                 <p className="text-sm text-[--text-secondary] text-center py-8">
                  No tickets yet. Click "New Ticket" to create one.
                </p>
              ) : (
                <>
                  {openTickets.length > 0 && (
                    <>
                      <h4 className="text-xs font-semibold text-[--text-secondary] uppercase mb-2">Open Tickets</h4>
                      {openTickets.map((ticket) => (
                        <Card
                          key={ticket.id}
                          className="cursor-pointer hover:shadow-md transition-shadow rounded-xl"
                          onClick={() => setSelectedTicket(ticket)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <p className="font-medium text-[--text-primary] line-clamp-1">
                                {ticket.messages[0]?.body.substring(0, 60)}...
                              </p>
                              <Badge className="bg-orange-100 text-orange-800 text-xs flex-shrink-0">
                                {ticket.messages.length}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                              <Clock className="w-3 h-3" />
                              {format(new Date(ticket.created_date), "dd MMM, HH:mm")}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </>
                  )}
                  
                  {closedTickets.length > 0 && (
                    <>
                      <h4 className="text-xs font-semibold text-[--text-secondary] uppercase mt-6 mb-2">Closed Tickets</h4>
                      {closedTickets.map((ticket) => (
                        <Card
                          key={ticket.id}
                          className="cursor-pointer hover:shadow-md transition-shadow rounded-xl bg-gray-50"
                          onClick={() => setSelectedTicket(ticket)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm text-[--text-secondary] line-clamp-1">
                                {ticket.messages[0]?.body.substring(0, 60)}...
                              </p>
                              <Badge className="bg-gray-200 text-gray-700 text-xs flex-shrink-0">
                                Closed
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Ticket Detail Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <DialogContent className="rounded-2xl bg-white max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[--text-primary]">
                Ticket #{selectedTicket?.id.slice(-6)}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Badge className={selectedTicket?.status === "open" ? "bg-orange-100 text-orange-800" : "bg-gray-200 text-gray-700"}>
                  {selectedTicket?.status}
                </Badge>
                {selectedTicket?.status === "open" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCloseTicket}
                    className="rounded-xl"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Close Ticket
                  </Button>
                )}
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
                      {msg.type === "model_message" ? "You" : "Admin"}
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
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="rounded-xl resize-none"
                rows={3}
              />
              <Button
                onClick={handleReply}
                disabled={!message.trim() || replyToTicketMutation.isPending}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Reply
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}