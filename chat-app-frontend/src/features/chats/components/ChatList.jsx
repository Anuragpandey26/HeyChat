import { useState, useEffect } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import { useAuthStore } from '../../auth/store/useAuthStore.js';
import { ChatListItem } from './ChatListItem.jsx';
import { CreateChatModal } from './CreateChatModal.jsx';
import { MessageSquarePlus, LogOut, Settings, Search, Bell, Trash2, ArrowLeft, Users, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../notifications/components/NotificationProvider.jsx';
import { cn } from '../../../shared/utils/cn.js';
import socket from '../../../app/socket.js';

const fuzzyMatch = (text, query) => {
  if (!query) return true;
  if (!text) return false;
  
  const cleanText = text.toLowerCase();
  const cleanQuery = query.toLowerCase();
  
  // 1. Direct substring check
  if (cleanText.includes(cleanQuery)) return true;
  
  // 2. Character subsequence check (e.g. "anr" matching "anurag")
  let queryIdx = 0;
  for (let charIdx = 0; charIdx < cleanText.length; charIdx++) {
    if (cleanText[charIdx] === cleanQuery[queryIdx]) {
      queryIdx++;
      if (queryIdx === cleanQuery.length) return true;
    }
  }
  
  // 3. Bigram overlap matching for typos (e.g. "anurg" matching "anurag")
  if (cleanQuery.length >= 3) {
    let matches = 0;
    for (let i = 0; i < cleanQuery.length - 1; i++) {
      const bigram = cleanQuery.slice(i, i + 2);
      if (cleanText.includes(bigram)) matches++;
    }
    if (matches / (cleanQuery.length - 1) >= 0.5) return true;
  }
  
  return false;
};

export const ChatList = () => {
  const navigate = useNavigate();
  const { chats, activeChatId, fetchChats, selectChat, allUsers, fetchAllUsers, createPrivateChat } = useChatStore();
  const { user: currentUser, logout } = useAuthStore();
  const { notifications, clearNotifications } = useNotifications();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeView, setActiveView] = useState('chats'); // 'chats' | 'notifications' | 'users'

  useEffect(() => {
    fetchChats();
    // Poll for chat list updates every 15 seconds to ensure sync
    const interval = setInterval(fetchChats, 15000);
    return () => clearInterval(interval);
  }, [fetchChats]);

  // Join all chat rooms to receive real-time events (e.g. typing indicators) globally
  useEffect(() => {
    if (chats.length > 0 && currentUser && socket) {
      const chatIds = chats.map((c) => c.chatId);
      socket.emit('join_chats', chatIds);
    }
  }, [chats, currentUser]);

  // Load and poll all users when users directory view is active
  useEffect(() => {
    if (activeView === 'users') {
      fetchAllUsers();
      const interval = setInterval(fetchAllUsers, 10000);
      return () => clearInterval(interval);
    }
  }, [activeView, fetchAllUsers]);

  // Filter local chats list by search query using fuzzy match
  const filteredChats = chats.filter((c) => {
    if (c.chatType === 'GROUP') {
      return fuzzyMatch(c.groupDetails?.groupName, searchQuery) ||
             fuzzyMatch(c.groupDetails?.description, searchQuery);
    } else {
      return fuzzyMatch(c.recipient?.fullName, searchQuery) ||
             fuzzyMatch(c.recipient?.username, searchQuery);
    }
  });

  // Filter local users list by search query using fuzzy match
  const filteredUsers = allUsers.filter((u) => {
    return fuzzyMatch(u.fullName, searchQuery) ||
           fuzzyMatch(u.username, searchQuery);
  });

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to log out?')) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="w-[340px] shrink-0 h-full bg-[#111b21] border-r border-[#222d34] flex flex-col z-20">
      {/* Sidebar Header */}
      {activeView === 'users' ? (
        <div className="px-4 h-[60px] flex items-center justify-between bg-[#202c33]">
          <button
            onClick={() => {
              setActiveView('chats');
              setSearchQuery('');
            }}
            className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors flex items-center justify-center"
            title="Back to Chats"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-semibold text-[15px] text-[#e9edef] font-display">Users Directory</span>
          <button
            onClick={fetchAllUsers}
            className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors flex items-center justify-center"
            title="Refresh Status"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      ) : activeView === 'notifications' ? (
        <div className="px-4 h-[60px] flex items-center justify-between bg-[#202c33]">
          <button
            onClick={() => {
              setActiveView('chats');
              setSearchQuery('');
            }}
            className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors flex items-center justify-center"
            title="Back to Chats"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-semibold text-[15px] text-[#e9edef] font-display">Notifications</span>
          {notifications.length > 0 ? (
            <button
              onClick={clearNotifications}
              className="p-2 hover:bg-rose-500/15 rounded-full text-rose-400 hover:text-rose-300 transition-colors flex items-center justify-center"
              title="Clear All Notifications"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : (
            <div className="w-9 h-9" />
          )}
        </div>
      ) : (
        <div className="px-4 h-[60px] flex items-center justify-between bg-[#202c33]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg overflow-hidden">
              <img src="/logo.png" alt="heyChat logo" className="w-full h-full object-cover scale-[1.03]" />
            </div>
            <span className="font-bold text-[18px] text-[#e9edef] tracking-tight font-display">
              hey<span className="text-[#00a884]">Chat</span>
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => {
                setActiveView('users');
                setSearchQuery('');
              }}
              className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors relative"
              title="Users Directory"
            >
              <Users className="h-[19px] w-[19px]" />
            </button>
            <button
              onClick={() => {
                setActiveView('notifications');
                setSearchQuery('');
              }}
              className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors relative"
              title="Notification Center"
            >
              <Bell className="h-[19px] w-[19px]" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#00a884] rounded-full ring-2 ring-[#202c33]" />
              )}
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors"
              title="New Conversation"
            >
              <MessageSquarePlus className="h-[19px] w-[19px]" />
            </button>
          </div>
        </div>
      )}

      {/* Search Filter — Soft WhatsApp-style pill input */}
      {activeView !== 'notifications' && (
        <div className="px-3 py-2 bg-[#111b21] border-b border-[#222d34]/70">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8696a0]" />
            <input
              placeholder={activeView === 'users' ? "Search users..." : "Search or start new chat"}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#202c33] rounded-full text-[#e9edef] text-[13px] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/50 transition-all border-none"
            />
          </div>
        </div>
      )}

      {/* Sidebar List viewport */}
      <div className="flex-1 overflow-y-auto">
        {activeView === 'notifications' ? (
          notifications.length === 0 ? (
            <div className="text-center py-16 px-4 select-none">
              <Bell className="h-7 w-7 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-slate-500">No new notifications</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    selectChat(item.chatId);
                    setActiveView('chats');
                  }}
                  className="p-3.5 border-b border-slate-800/40 hover:bg-slate-800/40 cursor-pointer transition-colors flex items-start gap-3.5 text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/60 flex items-center justify-center text-xs font-bold text-slate-300 flex-shrink-0 relative overflow-hidden">
                    {item.sender?.profilePictureUrl ? (
                      <img src={item.sender.profilePictureUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      item.title?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2.5">
                      <span className="text-xs font-bold text-slate-200 truncate leading-none">{item.title}</span>
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1.5 leading-normal line-clamp-2">{item.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeView === 'users' ? (
          filteredUsers.length === 0 ? (
            <div className="text-center py-16 px-4 select-none">
              <Users className="h-7 w-7 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-slate-500">No users found</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  onClick={async () => {
                    try {
                      await createPrivateChat(u.id);
                      setActiveView('chats');
                      setSearchQuery('');
                    } catch (err) {
                      alert(err.message || 'Failed to start chat');
                    }
                  }}
                  className="p-3 border-b border-slate-800/40 hover:bg-slate-800/40 cursor-pointer transition-colors flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-300 flex-shrink-0 relative">
                      {u.profilePictureUrl ? (
                        <img src={u.profilePictureUrl} alt="" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        u.fullName?.slice(0, 2).toUpperCase()
                      )}
                      <span
                        className={cn(
                          "absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-slate-900",
                          u.isOnline ? "bg-green-500 animate-pulse" : "bg-slate-500"
                        )}
                      />
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-semibold text-slate-200 truncate">{u.fullName}</h5>
                      <p className="text-[10px] text-slate-500 truncate">@{u.username}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <span
                      className={cn(
                        "text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider",
                        u.isOnline 
                          ? "bg-green-950/40 border border-green-900/30 text-green-400" 
                          : "bg-slate-800 border border-slate-700/30 text-slate-400"
                      )}
                    >
                      {u.isOnline ? "Online" : "Offline"}
                    </span>
                    {!u.isOnline && u.lastSeen && (
                      <p className="text-[8px] text-slate-500 mt-1">
                        {new Date(u.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredChats.length === 0 ? (
          <div className="text-center py-12 px-4 select-none">
            <p className="text-xs text-slate-500">
              {searchQuery ? 'No matching conversations' : 'No active chats yet. Click the icon at the top to start one!'}
            </p>
          </div>
        ) : (
          filteredChats.map((chat) => (
            <ChatListItem
              key={chat.chatId}
              chat={chat}
              isActive={activeChatId === chat.chatId}
              onClick={() => selectChat(chat.chatId)}
            />
          ))
        )}
      </div>

      {/* User Footer profile bar — Discord-style bottom dock */}
      <div className="px-3.5 py-2.5 flex items-center justify-between bg-[#202c33]">
        <div
          onClick={() => navigate('/profile')}
          className="flex items-center gap-2.5 cursor-pointer max-w-[68%] group rounded-lg p-1 -ml-1 hover:bg-[#2a3942]/80 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-[#2a3942] flex items-center justify-center text-xs font-semibold text-[#e9edef] flex-shrink-0 overflow-hidden relative">
            {currentUser?.profilePictureUrl ? (
              <img src={currentUser.profilePictureUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              currentUser?.fullName?.[0].toUpperCase() || '?'
            )}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#00a884] rounded-full ring-2 ring-[#202c33]" />
          </div>
          <div className="min-w-0 text-left">
            <h5 className="text-[13px] font-semibold text-[#e9edef] truncate leading-tight">{currentUser?.fullName}</h5>
            <p className="text-[11px] text-[#8696a0] truncate mt-0.5">@{currentUser?.username}</p>
          </div>
        </div>

        <div className="flex gap-0.5">
          <button
            onClick={() => navigate('/profile')}
            className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors"
            title="Settings"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-rose-400 transition-colors"
            title="Logout"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <CreateChatModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
