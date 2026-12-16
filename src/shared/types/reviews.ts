import type { RatingSummary } from "@/shared/rules/review";

export interface ReviewView {
  id: number;
  name: string; // first name and last initial
  rating: number;
  text: string | null;
  createdAt: Date;
  verified: boolean; // bought and received this product
  mine: boolean;
}

/** Can this visitor write a review? Only a logged-in customer who has received the product. */
export type ReviewEligibility = "CAN_REVIEW" | "LOGGED_OUT" | "NOT_BOUGHT";

export interface CustomersSay {
  summary: string;
  tags: string[];
  aiGenerated: boolean; // false: a rule-based summary, labelled differently
  reviewCount: number;
}

export interface ProductReviews {
  ratings: RatingSummary;
  reviews: ReviewView[];
  mine: { rating: number; text: string } | null;
  eligibility: ReviewEligibility;
  customersSay: CustomersSay | null;
}
