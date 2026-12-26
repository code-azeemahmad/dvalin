import React, { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { getMessageStore, type MessageStore } from '@/features/messages/messageStore';
import type { ContactId } from '@/features/messages/types';
import { ChatView } from './messages/ChatView';
import { ConversationList } from './messages/ConversationList';

interface MessagesAppProps {
  /** False while the window is minimized: new messages then stay unread. */
  isShown?: boolean;
  store?: MessageStore;
}

export const MessagesApp: React.FC<MessagesAppProps> = ({ isShown = true, store = getMessageStore() }) => {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [openId, setOpenId] = useState<ContactId | null>(null);
  const [lastOpenId, setLastOpenId] = useState<ContactId | null>(null);
  const chat = snapshot.chats.find(({ id }) => id === openId);
  const isUnread = chat?.isUnread ?? false;

  useLayoutEffect(() => {
    if (openId && isUnread && isShown) store.markRead(openId);
  }, [openId, isUnread, isShown, store]);

  const open = (id: ContactId): void => {
    setOpenId(id);
    setLastOpenId(id);
  };

  return (
    <div className="flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep text-tide-ice">
      {!snapshot.isSaved && (
        <p role="alert" className="shrink-0 bg-accent px-4 py-1.5 text-center text-xs font-bold text-ink">
          Your messages cannot be saved here and will be gone after a reload.
        </p>
      )}
      <div className="min-h-0 flex-1">
        {chat ? (
          <ChatView key={chat.id} chat={chat} onBack={() => setOpenId(null)} onSend={(text) => store.send(chat.id, text)} />
        ) : (
          <ConversationList snapshot={snapshot} lastOpenId={lastOpenId} onOpen={open} />
        )}
      </div>
    </div>
  );
};
