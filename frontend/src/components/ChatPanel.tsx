import { useState } from 'react'
import { photos } from '../assets/photos'
import type { ChatMessage } from '../data/models'
import { formatTime } from '../lib/format'
import { Icon } from './icons/Icon'

export type ChatPreview = {
  id: string
  name: string
  preview: string
  avatarUrl: string
}

export function ChatPanel({
  chats,
  selectedId,
  peerTitle,
  peerMeta,
  peerTime,
  noteTitle,
  noteText,
  messages,
  currentUserId,
  emptyList,
  emptyThread,
  sending,
  error,
  onSelect,
  onSend,
}: {
  chats: ChatPreview[]
  selectedId: string | null
  peerTitle: string
  peerMeta: string
  peerTime: string
  noteTitle: string
  noteText: string
  messages: ChatMessage[]
  currentUserId: string
  emptyList: string
  emptyThread: string
  sending: boolean
  error: string
  onSelect: (id: string | null) => void
  onSend: (text: string) => Promise<void> | void
}) {
  const [draft, setDraft] = useState('')

  async function submit() {
    const text = draft.trim()
    if (!text || sending) return
    await onSend(text)
    setDraft('')
  }

  return (
    <section className="chat">
      <aside className="chat__list">
        {chats.length === 0 ? <p className="chat__empty">{emptyList}</p> : null}
        {chats.map((chat) => (
          <button
            key={chat.id}
            type="button"
            className={selectedId === chat.id ? 'chat-item is-active' : 'chat-item'}
            onClick={() => onSelect(selectedId === chat.id ? null : chat.id)}
          >
            <span className="chat-item__avatar">
              {chat.avatarUrl ? <img src={chat.avatarUrl} alt="" /> : <Icon name="user-circle" size={28} />}
            </span>
            <span>
              <strong>{chat.name}</strong>
              <small>{chat.preview || 'Нет сообщений'}</small>
            </span>
          </button>
        ))}
      </aside>
      {selectedId ? (
        <div className="thread">
          <header className="thread__head">
            <div>
              <strong>{peerTitle}</strong>
              {peerMeta ? <p>{peerMeta}</p> : null}
            </div>
            {peerTime ? <time>{peerTime}</time> : null}
          </header>
          {noteTitle ? (
            <div className="thread__note">
              <strong>{noteTitle}</strong>
              {noteText ? <span>{noteText}</span> : null}
            </div>
          ) : null}
          <div className="thread__messages">
            {messages.length === 0 ? <p className="section__lead">В этом диалоге пока нет сообщений</p> : null}
            {messages.map((message) => (
              <div key={message.id} className={message.senderId === currentUserId ? 'bubble bubble--me' : 'bubble'}>
                <p>{message.text}</p>
                <time>
                  {formatTime(message.createdAt)}
                  {message.senderId === currentUserId ? (
                    <Icon name={message.status === 'read' ? 'watched' : 'delivered'} />
                  ) : null}
                </time>
              </div>
            ))}
          </div>
          {error ? <p className="form-error thread__error">{error}</p> : null}
          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Сообщение..."
              aria-label="Сообщение"
            />
            <button type="submit" className="composer__send" aria-label="Отправить" disabled={sending}>
              <Icon name="send" />
            </button>
          </form>
        </div>
      ) : (
        <div className="thread thread--empty">
          <img src={photos.chatEmpty} alt="" />
          <p>{emptyThread}</p>
        </div>
      )}
    </section>
  )
}
