import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

export const LISTING_CATEGORIES = ["Vehicles", "Electronics", "Home & Garden", "Clothing", "Books & Media", "Sports", "Toys & Games", "Other"] as const;

const listingSchema = new Schema(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sellerName: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 1500 },
    priceMinor: { type: Number, required: true, min: 0, max: 100000000 },
    category: { type: String, enum: LISTING_CATEGORIES, default: "Other" },
    condition: { type: String, enum: ["New", "Like new", "Good", "Fair"], default: "Good" },
    hue: { type: Number, default: 210, min: 0, max: 360 },
    location: { type: String, default: "", trim: true, maxlength: 80 },
    status: { type: String, enum: ["active", "sold"], default: "active" },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

listingSchema.index({ createdAt: -1, _id: -1 });
listingSchema.index({ category: 1, createdAt: -1, _id: -1 });
listingSchema.index({ priceMinor: 1, createdAt: -1 });
listingSchema.index({ title: "text", description: "text" });

export type ListingDoc = InferSchemaType<typeof listingSchema> & { _id: Types.ObjectId };
export const Listing = ((models.Listing as Model<ListingDoc>) ?? model<ListingDoc>("Listing", listingSchema)) as Model<ListingDoc>;
