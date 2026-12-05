"use client";

import { Button } from "@LangURS/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@LangURS/ui/components/dialog";
import { useMutation } from "@tanstack/react-query";
import { MessageSquarePlus } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import type { LearnerPreset } from "@/lib/rewriter-types";
import { useTRPC } from "@/utils/trpc";

const USER_GROUPS = [
  { label: "ESL / Second-language learner", value: "ESL student" },
  { label: "Reader with dyslexia needs", value: "Dyslexia learner" },
  { label: "Reader with ADHD focus needs", value: "ADHD learner" },
  { label: "Educator / Parent / Reviewer", value: "Educator / Reviewer" },
];
const RATINGS = [
  { label: "Much easier to read", value: "5" },
  { label: "Helpful", value: "4" },
  { label: "Somewhat helpful", value: "3" },
  { label: "Needs work", value: "2" },
  { label: "Not helpful", value: "1" },
];
interface FeedbackDialogProps {
  passageId?: string;
  preset: LearnerPreset;
}
const labelClass = "font-display text-xs font-semibold tracking-[0.14em] uppercase";

export function FeedbackDialog({ passageId, preset }: FeedbackDialogProps) {
  const trpc = useTRPC();
  const [open, setOpen] = React.useState(false);
  const [userGroup, setUserGroup] = React.useState("ESL student");
  const [rating, setRating] = React.useState("5");
  const [quote, setQuote] = React.useState("");
  const submitMutation = useMutation(
    trpc.rewrite.submitFeedback.mutationOptions({
      onSuccess: () => {
        toast.success("Thank you! Feedback recorded for evaluation evidence.");
        setQuote("");
        setOpen(false);
      },
      onError: (error) => {
        toast.error(error.message || "Could not save feedback.");
      },
    }),
  );
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!quote.trim()) {
      toast.error("Please add a short note on what worked or felt unclear.");
      return;
    }
    submitMutation.mutate({
      passageId,
      preset,
      userGroup,
      quote: quote.trim(),
      helpfulRating: Number(rating) || 5,
    });
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            className="min-h-11 w-full rounded-none border-2 border-ink text-base"
          />
        }
      >
        <MessageSquarePlus data-icon="inline-start" />
        Share learner feedback
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-2 border-ink bg-stock text-ink shadow-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-semibold tracking-[-0.01em]">
            Reader feedback
          </DialogTitle>
          <DialogDescription className="text-base text-ink-soft">
            Help us evaluate clarity, spacing, and meaning accuracy across real learners.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="fb-group" className={labelClass}>
              Perspective
            </label>
            <select
              id="fb-group"
              className="h-12 w-full border-2 border-ink bg-stock px-3 text-base text-ink"
              value={userGroup}
              onChange={(event) => setUserGroup(event.target.value)}
            >
              {USER_GROUPS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className={labelClass}>Clarity rating</legend>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Clarity rating">
              {RATINGS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={rating === item.value}
                  aria-label={`${item.value} - ${item.label}`}
                  onClick={() => setRating(item.value)}
                  className={`size-11 border-2 border-ink text-base font-semibold ${rating === item.value ? "bg-highlight text-[#161616]" : "bg-stock text-ink"}`}
                >
                  {item.value}
                </button>
              ))}
            </div>
            <p className="text-base text-ink-soft">
              {RATINGS.find((item) => item.value === rating)?.label}
            </p>
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor="fb-quote" className={labelClass}>
              What helped or could improve?
            </label>
            <textarea
              id="fb-quote"
              rows={3}
              className="min-h-12 w-full border-2 border-ink bg-stock p-3 text-base text-ink"
              placeholder="e.g. Short chunks and the key-idea line helped me follow the science steps..."
              value={quote}
              onChange={(event) => setQuote(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="submit"
              size="lg"
              disabled={submitMutation.isPending}
              className="min-h-11 rounded-none text-base"
            >
              {submitMutation.isPending ? "Saving..." : "Submit feedback"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
