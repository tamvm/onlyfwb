import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Send, Loader2 } from "lucide-react";

const presetPrompts = [
  {
    label: "Draft PPV Caption",
    prompt: "Help me draft 3 different PPV caption variations for OnlyFans. Keep them flirty, engaging, and authentic to my brand. Include emojis and strong CTAs."
  },
  {
    label: "Summarise My Week",
    prompt: "Based on my weekly metrics, give me a concise summary of my performance this week and what it means."
  },
  {
    label: "Suggest Experiment",
    prompt: "Suggest a creative experiment I could run next week to boost engagement. Consider different times of day, pricing strategies, or content types."
  }
];

export default function AIAssistantCard({ metrics }) {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handlePresetPrompt = (presetPrompt) => {
    setPrompt(presetPrompt);
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setResponse("");

    try {
      const contextPrompt = `You are an AI assistant for ONLYFWB, an OnlyFans management agency. 
You help models with content creation and strategy.
Keep responses under 250 words unless asked for more detail.
Never share personal data or information about other models.
Maintain a professional but friendly tone.

${metrics ? `Current week metrics: Subs Δ: ${metrics.subs_delta}, Earnings: $${(metrics.earnings_cents / 100).toFixed(2)}, PPV CTR: ${(metrics.ppv_ctr * 100).toFixed(1)}%, Reply Time: ${Math.floor(metrics.reply_time_sec / 60)}m` : ''}

User request: ${prompt}`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: contextPrompt
      });

      setResponse(result);
    } catch (error) {
      setResponse("Sorry, I encountered an error. Please try again.");
    }
    setIsLoading(false);
  };

  return (
    <Card className="bg-gradient-to-br from-violet-50 to-white rounded-2xl shadow-sm border border-violet-100">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[--primary]" />
          <CardTitle className="text-lg font-semibold text-[--text-primary]">
            AI Assistant
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {presetPrompts.map((preset, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => handlePresetPrompt(preset.prompt)}
              className="rounded-xl text-xs"
            >
              {preset.label}
            </Button>
          ))}
        </div>
        <Textarea
          placeholder="Ask me anything about content strategy, captions, or your performance..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="rounded-xl resize-none"
          rows={3}
        />
        <Button
          onClick={handleSubmit}
          disabled={!prompt.trim() || isLoading}
          className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Thinking...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Ask Assistant
            </>
          )}
        </Button>
        {response && (
          <div className="p-4 bg-white rounded-xl border border-purple-200">
            <p className="text-sm text-[--text-primary] whitespace-pre-wrap">
              {response}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}