import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// Rejected lines remain in the order history but are never charged.
export function orderAmounts(items: readonly {status: string; quantity: number; unitPrice: number; unitCost?: number}[], deliveryFee = 0) {
  const active = items.filter(item => item.status !== "rejected");
  const productsTotal = active.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalCost = active.reduce((sum, item) => sum + (item.unitCost || 0) * item.quantity, 0);
  return {total: productsTotal + (active.length ? deliveryFee : 0), totalCost};
}
