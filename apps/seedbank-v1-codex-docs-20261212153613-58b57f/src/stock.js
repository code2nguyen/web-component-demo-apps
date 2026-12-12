export const categories = ["Vegetables", "Herbs", "Flowers"];
const names = [
  "Black Krim Tomato|Blue Lake Bean|Buttercrunch Lettuce|Cherry Belle Radish|Clemson Okra|Danvers Carrot|Detroit Red Beet|Early Jersey Cabbage|Golden Bantam Corn|Green Zebra Tomato|Lacinato Kale|Marketmore Cucumber|Nantes Carrot|Sugar Snap Pea|Sun Gold Tomato|Yellow Crookneck",
  "Anise Hyssop|Broadleaf Sage|Common Chives|Curly Parsley|English Thyme|Fernleaf Dill|French Tarragon|Genovese Basil|Greek Oregano|Italian Parsley|Lemon Balm|Lemon Basil|Peppermint|Santo Cilantro|Spearmint|Thai Basil",
  "Apricot Cosmos|Blue Cornflower|California Poppy|Coral Zinnia|Dwarf Sunflower|English Daisy|French Marigold|Globe Amaranth|Hollyhock|Indian Blanket|Moonflower|Painted Daisy|Purple Coneflower|Scarlet Flax|Sweet Alyssum|Wild Bergamot",
];
export const seed = () =>
  names.flatMap((list, i) =>
    list
      .split("|")
      .map((name, j) => ({
        name,
        category: categories[i],
        count: [12, 4, 0, 18, 8, 2, 24, 10, 7, 0, 15, 5, 20, 6, 9, 13][
          (j + 3 * i) % 16
        ],
      })),
  );
export const status = (n) => (n === 0 ? "Empty" : n <= 5 ? "Low" : "Stocked");
export function update(rows, row, name, category, value, sign) {
  const n = Number(value);
  name = name.trim();
  if (!row) {
    if (!name) throw Error("Enter a variety name.");
    if (rows.some((r) => r.name.toLowerCase() === name.toLowerCase()))
      throw Error("This variety is already registered.");
  }
  if (!value.trim() || !Number.isInteger(n) || n < (row ? 1 : 0) || n > 999)
    throw Error("Enter a whole number from " + (row ? 1 : 0) + " to 999.");
  const count = (row?.count ?? 0) + sign * n;
  if (count < 0) throw Error("Only " + row.count + " packets available.");
  if (count > 999) throw Error("Stock cannot exceed 999 packets.");
  return row
    ? rows.map((r) => (r === row ? { ...row, count } : r))
    : [...rows, { name, category, count }];
}
