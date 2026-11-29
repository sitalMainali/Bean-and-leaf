export const MENU_CATEGORIES = [
  { value: 'breakfast', label: 'Breakfast', blurb: 'Served all day, every day.' },
  { value: 'lunch', label: 'Lunch', blurb: 'Burgers, bowls, pasta and salads.' },
  { value: 'cakes', label: 'Cakes & Sweets', blurb: 'From the cabinet — ask what’s fresh today.' },
  { value: 'coffee', label: 'Coffee', blurb: 'Specialty coffee, made properly.' },
  { value: 'iced', label: 'Iced & Cold', blurb: 'Iced coffee, cold press, frappes and smoothies.' },
  { value: 'tea', label: 'Tea', blurb: 'Leaf tea and lattes.' },
  { value: 'kids', label: 'Kids', blurb: 'Little serves for little legends.' },
  { value: 'drinks', label: 'Drinks', blurb: 'Juices, shakes and soft drinks.' },
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number]['value'];

export const DIETARY_TAGS = [
  { value: 'V', label: 'Vegetarian' },
  { value: 'VG', label: 'Vegan' },
  { value: 'GF', label: 'Gluten free' },
  { value: 'GFO', label: 'Gluten-free option' },
  { value: 'DF', label: 'Dairy free' },
  { value: 'N', label: 'Contains nuts' },
] as const;

export type DietaryTag = (typeof DIETARY_TAGS)[number]['value'];
