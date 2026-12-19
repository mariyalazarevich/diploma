import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { authedApi } from '../api/session'
import { AccountShell } from '../components/AccountShell'
import { ChatPanel, type ChatPreview } from '../components/ChatPanel'
import type { AccountUser, ChatMessage, Conversation, Order } from '../data/models'
import { formatWhen } from '../lib/format'
import { useAppSelector } from '../store/hooks'

export function ChatPage({ role }: { role: 'photographer' | 'user' }) {
  const user = useAppSelector((state) => state.auth.user)
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('id')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [peers, setPeers] = useState<Record<string, AccountUser>>({})
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!user) return
    const userId = user.id
    let cancelled = false
    async function load() {
      setStatus('loading')
      try {
        const [chatBody, orderBody] = await Promise.all([
          authedApi<{ conversations: Conversation[] }>('/conversations'),
          authedApi<{ orders: Order[] }>(role === 'photographer' ? '/orders?as=provider' : '/orders?as=client'),
        ])
        const peerIds = [
          ...new Set(
            chatBody.conversations.flatMap((item) => item.participantIds.filter((id) => id !== userId)),
          ),
        ]
        const loaded = await Promise.all(
          peerIds.map((id) =>
            authedApi<{ user: AccountUser }>(`/users/${id}`)
              .then((body) => body.user)
              .catch(() => null),
          ),
        )
        if (cancelled) return
        const nextPeers: Record<string, AccountUser> = {}
        for (const peer of loaded) {
          if (peer) nextPeers[peer.id] = peer
        }
        setConversations(chatBody.conversations)
        setOrders(orderBody.orders)
        setPeers(nextPeers)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить сообщения')
        setStatus('error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [role, user])

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    const conversationId = selectedId
    let cancelled = false
    async function loadThread() {
      try {
        const body = await authedApi<{ messages: ChatMessage[] }>(`/messages?conversationId=${encodeURIComponent(conversationId)}`)
        if (cancelled) return
        setMessages(body.messages)
        await authedApi(`/conversations/${conversationId}`, { method: 'PATCH' })
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить диалог')
      }
    }
    void loadThread()
    return () => {
      cancelled = true
    }
  }, [selectedId])

  const chats: ChatPreview[] = useMemo(() => {
    if (!user) return []
    return conversations.map((conversation) => {
      const peerId = conversation.participantIds.find((id) => id !== user.id) ?? ''
      const peer = peers[peerId]
      return {
        id: conversation.id,
        name: peer?.profile.displayName || peer?.login || 'Собеседник',
        preview: conversation.lastMessageText,
        avatarUrl: peer?.profile.avatarUrl || '',
      }
    })
  }, [conversations, peers, user])

  const selected = conversations.find((item) => item.id === selectedId) ?? null
  const peerId = selected && user ? selected.participantIds.find((id) => id !== user.id) ?? '' : ''
  const peer = peers[peerId]
  const related = orders.find(
    (order) =>
      (order.clientId === peerId || order.providerId === peerId) &&
      (order.status === 'pending' || order.status === 'confirmed' || order.status === 'done'),
  )

  async function send(text: string) {
    if (!selectedId) return
    setSending(true)
    setError('')
    try {
      const body = await authedApi<{ message: ChatMessage }>('/messages', {
        method: 'POST',
        body: JSON.stringify({ conversationId: selectedId, text }),
      })
      setMessages((current) => [...current, body.message])
      setConversations((current) =>
        current.map((item) =>
          item.id === selectedId ? { ...item, lastMessageText: text, lastMessageAt: body.message.createdAt } : item,
        ),
      )
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось отправить сообщение')
    } finally {
      setSending(false)
    }
  }

  return (
    <AccountShell role={role}>
      {status === 'loading' ? <p className="section__lead">Загрузка сообщений...</p> : null}
      {status === 'error' ? <p className="section__lead">{error}</p> : null}
      {status === 'ready' && user ? (
        <ChatPanel
          chats={chats}
          selectedId={selectedId}
          peerTitle={peer?.profile.displayName || peer?.login || 'Диалог'}
          peerMeta={related ? related.serviceTitle : ''}
          peerTime={related ? formatWhen(related.startsAt, related.endsAt) : ''}
          noteTitle={related ? `${related.status === 'confirmed' ? 'Заказ подтверждён' : 'Заказ'} · ${related.serviceTitle}` : ''}
          noteText={related ? 'Открыть в разделе «Бронирования и заказы»' : ''}
          messages={messages}
          currentUserId={user.id}
          emptyList="Пока нет диалогов"
          emptyThread={chats.length === 0 ? 'Пока нет диалогов' : 'Выберите диалог'}
          sending={sending}
          error={error}
          onSelect={(id) => {
            if (id) setParams({ id })
            else setParams({})
          }}
          onSend={send}
        />
      ) : null}
    </AccountShell>
  )
}
