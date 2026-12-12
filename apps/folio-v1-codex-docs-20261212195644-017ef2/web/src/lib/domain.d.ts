export type Placement = { id: number; label: string };
export type Exhibition = {
  id: string;
  title: string;
  starts: string;
  ends: string;
  status: "Draft" | "Submitted" | "Approved";
  version: number;
  rooms: Record<string, Placement[]>;
  notes: string;
  reason: string;
};
export type CatalogRow = {
  id: number;
  accession: string;
  title: string;
  maker: string | null;
  lender: number;
  price: number;
};
export type ObjectDetail = CatalogRow & {
  created: number | null;
  events: number;
  history: { occurred: string; sequence: number; activity: string }[];
};
export type Draft = Pick<
  Exhibition,
  "id" | "title" | "starts" | "ends" | "notes"
> & { rooms: string[]; step: number };
