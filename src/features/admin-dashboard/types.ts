export type AdminUser = {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  street?: string;
  location?: string;
  postalCode?: string;
  dateOfBirth?: string;
  role?: string;
  image?: { url?: string };
  isVerified?: boolean;
  isSuspend?: boolean;
  isBlocked?: boolean;
  hasDefaultPaymentMethod?: boolean;
  createdAt?: string;
};

export type Category = {
  _id: string;
  name: string;
  image?: { url?: string };
  totalProduct?: number;
  isDeleted?: boolean;
  createdAt?: string;
};

export type ProductSummary = {
  _id?: string;
  title?: string;
  inventoryId?: string;
  images?: Array<{ url?: string }>;
  category?: string;
  categoryImage?: { url?: string };
  color?: string[];
  condition?: string;
  manufacturer?: string;
  price?: number;
  image: string;
};

export type Order = {
  _id: string;
  orderNumber?: string;
  customer?: AdminUser;
  items?: Array<{ product?: ProductSummary; quantity?: number; price?: number }>;
  subtotal?: number;
  salesTaxAmount?: number;
  stateTaxRate?: number;
  stateTaxLabel?: string;
  totalAmount?: number;
  status?: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  refundId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  paidAt?: string;
  pickupCode?: string;
  pickupQrDataUrl?: string;
  pickupAppointment?: { date: string; time: string; status: string };
  pickupDeadline?: string;
  pickedUpAt?: string;
  createdAt?: string;
};

export type Invoice = {
  _id: string;
  invoiceNumber?: string;
  auction?: { _id?: string; title?: string };
  product?: ProductSummary;
  customer?: AdminUser;
  inventoryId?: string;
  amount?: number;
  status?: 'payment_pending' | 'paid' | 'payment_failed' | 'void';
  stripePaymentIntentId?: string;
  pickupCode?: string;
  pickupQrDataUrl?: string;
  pickedUpAt?: string;
  pickupAppointment?: { date: string; time: string; status: string };
  paidAt?: string;
  paymentFailureReason?: string;
  createdAt?: string;
  totalAmount?: number;
  subtotal?: number;
  buyerPremiumRate?: number;
  buyerPremiumAmount?: number;
  buyerPremiumLabel?: string | number;
  salesTaxAmount?: number;
  stateTaxLabel?: string | number;
  stateTaxRate?: number;
  stateTaxState?: string | number;
  creditCardFeeRate?: number;
  creditCardFeeAmount?: number;
  pickupTokenHash?: string;
};

// What staff see after scanning or typing a pickup code (auction or Buy Now).
export type PickupLookup = {
  type: 'auction' | 'buy_now';
  reference: string;
  status: string;
  pickupCode: string;
  customer: { name?: string; email?: string; phone?: string };
  items: Array<{ title?: string; inventoryId?: string; quantity: number }>;
  canHandOver: boolean;
  reason?: string;
  pickedUpAt?: string;
  lateFeeDue: number;
};

export type PickupSlot = {
  _id: string;
  startsAt?: string;
  endsAt?: string;
  maxCustomers?: number;
  maxItems?: number;
  bookedCustomers?: number;
  bookedItems?: number;
  isActive?: boolean;
  createdAt?: string;
};

export type Notification = {
  _id: string;
  to?: string;
  message?: string;
  isViewed?: boolean;
  type?: string;
  id?: string;
  createdAt?: string;
};

export type Meta = {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
};
