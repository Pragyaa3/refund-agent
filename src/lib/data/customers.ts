// src/lib/data/customers.ts
export interface Order {
  orderId: string;
  product: string;
  category: "electronics" | "apparel" | "home_goods" | "beauty" | "consumable";
  amount: number;
  purchaseDate: string;
  status: "delivered" | "in_transit" | "processing" | "returned";
  deliveredDate: string | null;
  condition: "unopened" | "opened" | "used" | "defective" | "wrong_item";
  flashSale: boolean;
}

export interface RefundRecord {
  orderId: string;
  status: "approved" | "denied" | "escalated";
  date: string;
  amount: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: "standard" | "silver" | "gold";
  orders: Order[];
  refundHistory: RefundRecord[];
}

export const CUSTOMERS: Customer[] = [
  {
    id: "C001", name: "Aarav Shah", email: "aarav@example.com", phone: "+91-9800000001", tier: "gold",
    orders: [{
      orderId: "ORD-1001", product: "Sony WH-1000XM5 Headphones", category: "electronics",
      amount: 24999, purchaseDate: "2026-06-10", status: "delivered", deliveredDate: "2026-06-14",
      condition: "defective", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C002", name: "Priya Mehta", email: "priya@example.com", phone: "+91-9800000002", tier: "silver",
    orders: [{
      orderId: "ORD-1002", product: "Lululemon Yoga Mat", category: "apparel",
      amount: 4999, purchaseDate: "2026-05-20", status: "delivered", deliveredDate: "2026-05-24",
      condition: "used", flashSale: false
    }],
    refundHistory: [{ orderId: "ORD-0901", status: "approved", date: "2026-03-15", amount: 2999 }]
  },
  {
    id: "C003", name: "Rohan Gupta", email: "rohan@example.com", phone: "+91-9800000003", tier: "standard",
    orders: [{
      orderId: "ORD-1003", product: "Anker USB-C Hub 7-in-1", category: "electronics",
      amount: 3499, purchaseDate: "2026-06-08", status: "delivered", deliveredDate: "2026-06-11",
      condition: "wrong_item", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C004", name: "Sneha Joshi", email: "sneha@example.com", phone: "+91-9800000004", tier: "gold",
    orders: [{
      orderId: "ORD-1004", product: "Nike Air Max 270", category: "apparel",
      amount: 9999, purchaseDate: "2026-06-15", status: "delivered", deliveredDate: "2026-06-18",
      condition: "unopened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C005", name: "Vikram Nair", email: "vikram@example.com", phone: "+91-9800000005", tier: "standard",
    orders: [{
      orderId: "ORD-1005", product: "Apple Watch Series 9", category: "electronics",
      amount: 41900, purchaseDate: "2026-06-05", status: "delivered", deliveredDate: "2026-06-08",
      condition: "opened", flashSale: false
    }],
    refundHistory: [
      { orderId: "ORD-0801", status: "approved", date: "2026-01-10", amount: 3499 },
      { orderId: "ORD-0802", status: "approved", date: "2026-03-22", amount: 1299 },
      { orderId: "ORD-0803", status: "approved", date: "2026-05-01", amount: 8999 }
    ]
  },
  {
    id: "C006", name: "Anjali Singh", email: "anjali@example.com", phone: "+91-9800000006", tier: "silver",
    orders: [{
      orderId: "ORD-1006", product: "JBL Flip 6 Speaker", category: "electronics",
      amount: 8999, purchaseDate: "2026-06-19", status: "in_transit", deliveredDate: null,
      condition: "unopened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C007", name: "Karan Patel", email: "karan@example.com", phone: "+91-9800000007", tier: "standard",
    orders: [{
      orderId: "ORD-1007", product: "Ergotron LX Monitor Arm", category: "home_goods",
      amount: 14999, purchaseDate: "2026-06-17", status: "delivered", deliveredDate: "2026-06-20",
      condition: "defective", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C008", name: "Meera Reddy", email: "meera@example.com", phone: "+91-9800000008", tier: "gold",
    orders: [{
      orderId: "ORD-1008", product: "De'Longhi Espresso Machine", category: "home_goods",
      amount: 34999, purchaseDate: "2026-05-10", status: "delivered", deliveredDate: "2026-05-15",
      condition: "opened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C009", name: "Arjun Sharma", email: "arjun@example.com", phone: "+91-9800000009", tier: "standard",
    orders: [{
      orderId: "ORD-1009", product: "Logitech G Pro X Gaming Mouse", category: "electronics",
      amount: 6999, purchaseDate: "2026-06-12", status: "delivered", deliveredDate: "2026-06-15",
      condition: "unopened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C010", name: "Divya Kapoor", email: "divya@example.com", phone: "+91-9800000010", tier: "silver",
    orders: [{
      orderId: "ORD-1010", product: "Dyson V15 Air Purifier", category: "home_goods",
      amount: 49999, purchaseDate: "2026-01-05", status: "delivered", deliveredDate: "2026-01-10",
      condition: "used", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C011", name: "Rahul Verma", email: "rahul@example.com", phone: "+91-9800000011", tier: "standard",
    orders: [{
      orderId: "ORD-1011", product: "Keychron K2 Mechanical Keyboard", category: "electronics",
      amount: 7999, purchaseDate: "2026-06-14", status: "delivered", deliveredDate: "2026-06-17",
      condition: "unopened", flashSale: true
    }],
    refundHistory: []
  },
  {
    id: "C012", name: "Pooja Iyer", email: "pooja@example.com", phone: "+91-9800000012", tier: "silver",
    orders: [{
      orderId: "ORD-1012", product: "The Ordinary Skincare Bundle", category: "beauty",
      amount: 2999, purchaseDate: "2026-06-18", status: "delivered", deliveredDate: "2026-06-21",
      condition: "opened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C013", name: "Nikhil Bose", email: "nikhil@example.com", phone: "+91-9800000013", tier: "standard",
    orders: [{
      orderId: "ORD-1013", product: "Optimum Nutrition Whey Protein", category: "consumable",
      amount: 3499, purchaseDate: "2026-06-16", status: "delivered", deliveredDate: "2026-06-19",
      condition: "opened", flashSale: false
    }],
    refundHistory: []
  },
  {
    id: "C014", name: "Tanya Malhotra", email: "tanya@example.com", phone: "+91-9800000014", tier: "gold",
    orders: [{
      orderId: "ORD-1014", product: "Philips Hue Smart Desk Lamp", category: "home_goods",
      amount: 5999, purchaseDate: "2026-06-13", status: "delivered", deliveredDate: "2026-06-16",
      condition: "unopened", flashSale: false
    }],
    refundHistory: [{ orderId: "ORD-0902", status: "denied", date: "2026-04-01", amount: 0 }]
  },
  {
    id: "C015", name: "Siddharth Kumar", email: "sid@example.com", phone: "+91-9800000015", tier: "silver",
    orders: [{
      orderId: "ORD-1015", product: "Samsung Galaxy Buds Pro 2", category: "electronics",
      amount: 12999, purchaseDate: "2026-06-09", status: "delivered", deliveredDate: "2026-06-12",
      condition: "defective", flashSale: false
    }],
    refundHistory: []
  }
];

export function findCustomer(query: string): Customer | null {
  const q = query.toLowerCase().trim();
  return CUSTOMERS.find(c =>
    c.id.toLowerCase() === q ||
    c.name.toLowerCase().includes(q) ||
    c.email.toLowerCase() === q ||
    c.phone === query
  ) ?? null;
}

export function findOrder(orderId: string): { customer: Customer; order: Order } | null {
  for (const customer of CUSTOMERS) {
    const order = customer.orders.find(o => o.orderId.toLowerCase() === orderId.toLowerCase());
    if (order) return { customer, order };
  }
  return null;
}
