import type { HTMLAttributes } from "svelte/elements";
import type { BarListItem } from "@c2n/components/bar-list";
type FieldEvent = Event & {
  currentTarget: HTMLElement & {
    value: string;
    checked: boolean;
    query: string;
  };
};
type Control = Omit<HTMLAttributes<HTMLElement>, "oninput" | "onchange"> & {
  [prop: string]: unknown;
  oninput?: (event: FieldEvent) => void;
  onchange?: (event: FieldEvent) => void;
  "onitem-select"?: (event: CustomEvent<{ item: BarListItem }>) => void;
  "onpage-change"?: (event: CustomEvent<{ page: number }>) => void;
  "oncommand-select"?: (event: CustomEvent<{ value: string }>) => void;
  "onsearch-change"?: (event: CustomEvent<{ query: string }>) => void;
};
declare module "svelte/elements" {
  interface SvelteHTMLElements {
    [tag: `c2-${string}`]: Control;
  }
}
