export interface CartProduct {
  id: string;
  name: string;
  price: number;
  image: string;
  inStock: boolean;
}

export interface CartLineItem extends CartProduct {
  quantity: number;
}

export interface CartState {
  items: Record<string, CartLineItem>;
}
