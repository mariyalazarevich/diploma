export type Party = {
  displayName: string
  avatarUrl: string
}

export type OrderStatus = 'pending' | 'confirmed' | 'done' | 'cancelled'

export type Order = {
  id: string
  clientId: string
  providerId: string
  serviceId: string
  client: Party
  provider: Party
  serviceTitle: string
  status: OrderStatus
  startsAt: string
  endsAt: string
  location: string
  price: { amount: number; currency: string }
  note: string
  delivery: {
    zip: { fileName: string; url: string; size: number }
    diskUrl: string
    diskLabel: string
  }
  reviewId: string | null
}

export type Review = {
  id: string
  authorId: string
  providerId: string
  orderId: string
  serviceId: string
  serviceTitle: string
  authorName: string
  rating: number
  text: string
  createdAt: string
}

export type Conversation = {
  id: string
  participantIds: string[]
  lastMessageText: string
  lastMessageAt: string | null
  unread: Record<string, number>
}

export type ChatMessage = {
  id: string
  conversationId: string
  senderId: string
  text: string
  status: 'sent' | 'delivered' | 'read'
  createdAt: string
}

export type PortfolioItem = {
  id: string
  ownerId: string
  url: string
  kind: 'photo' | 'video'
  pinned: boolean
  sortOrder: number
  caption: string
}

export type AvailabilitySlot = {
  id: string
  providerId: string
  serviceId: string
  startsAt: string
  endsAt: string
  status: 'open' | 'booked'
  orderId: string | null
}

export type CalendarEvent = {
  id: string
  providerId: string
  title: string
  startsAt: string
  endsAt: string
  note: string
}

export type AccountUser = {
  id: string
  login: string
  email: string
  role: 'client' | 'photographer' | 'videographer'
  profile: {
    displayName: string
    avatarUrl: string
    bio: string
    phone: string
    city: string
    country: string
    languages: string[]
    categories: string[]
    readiness: string
    resultFormat: string
    bookingTerms: string
    ratingAvg: number
    reviewCount: number
  }
}
