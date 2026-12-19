// One review on the admin Reviews page (D-194).
export interface AdminReviewRow {
  id: number;
  productName: string;
  productSlug: string;
  reviewer: string; // first name and last initial, like the shop shows it
  rating: number;
  text: string | null;
  verified: boolean;
  createdAt: Date;
  hidden: boolean;
  hiddenReason: string | null;
  hiddenBy: string | null;
  hiddenAt: Date | null;
}
