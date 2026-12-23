import React, { useState, useEffect } from 'react';
import { useStatusStore } from '../store/useStatusStore.js';
import { useAuthStore } from '../../auth/store/useAuthStore.js';
import { StatusUploadModal } from './StatusUploadModal.jsx';
import { StatusViewerModal } from './StatusViewerModal.jsx';
import { Plus } from 'lucide-react';
import { cn } from '../../../shared/utils/cn.js';

export const StatusTray = () => {
  const { selfStatuses, contactsStatuses, fetchStatuses } = useStatusStore();
  const { user: currentUser } = useAuthStore();

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedFeed, setSelectedFeed] = useState(null);

  useEffect(() => {
    fetchStatuses();
    const interval = setInterval(fetchStatuses, 30000);
    return () => clearInterval(interval);
  }, [fetchStatuses]);

  const hasSelfStatuses = selfStatuses.length > 0;

  // Build a feed object compatible with StatusViewerModal
  const selfFeed = {
    user: currentUser
      ? {
          id: currentUser.id,
          fullName: currentUser.fullName,
          username: currentUser.username,
          profilePictureUrl: currentUser.profilePictureUrl,
        }
      : null,
    statuses: selfStatuses,
  };

  const handleMyStatusClick = () => {
    if (hasSelfStatuses) {
      // View existing statuses first
      setSelectedFeed(selfFeed);
    } else {
      // No statuses yet — open upload directly
      setIsUploadOpen(true);
    }
  };

  const initials = currentUser?.fullName?.[0]?.toUpperCase() || '?';
  const avatarUrl = currentUser?.profilePictureUrl;

  return (
    <>
      <div className="px-5 py-2.5 bg-[#111b21] border-b border-[#222d34] flex items-center gap-4 select-none overflow-x-auto shrink-0 z-10">

        {/* ── My Status ── */}
        <div className="flex flex-col items-center gap-1 flex-shrink-0">
          <div className="relative cursor-pointer group" onClick={handleMyStatusClick}>

            {/* Calm emerald ring when statuses exist */}
            <div
              className={cn(
                'w-12 h-12 rounded-full p-[2px] transition-all duration-150',
                hasSelfStatuses
                  ? 'bg-[#00a884]'
                  : 'border-2 border-dashed border-[#3b4a54] group-hover:border-[#00a884]/70'
              )}
            >
              <div className="w-full h-full rounded-full bg-[#2a3942] flex items-center justify-center overflow-hidden border-2 border-[#111b21]">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="me" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-semibold text-[#e9edef]">{initials}</span>
                )}
              </div>
            </div>

            {/* "+" badge */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsUploadOpen(true);
              }}
              className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-[#00a884] hover:bg-[#02ba92] rounded-full flex items-center justify-center text-[#0b141a] border-2 border-[#111b21] transition-colors"
              title="Post a status"
            >
              <Plus className="h-3 w-3 stroke-[3px]" />
            </button>
          </div>

          <span className="text-[11px] font-medium text-[#aebac1] whitespace-nowrap">
            {hasSelfStatuses ? `My Status (${selfStatuses.length})` : 'My Status'}
          </span>
        </div>

        {/* Vertical divider */}
        <div className="w-px h-9 bg-[#222d34] flex-shrink-0" />

        {/* ── Contacts Statuses ── */}
        <div className="flex gap-4 overflow-x-auto pr-2 scrollbar-none">
          {contactsStatuses.length === 0 ? (
            <span className="text-[10px] font-semibold text-slate-500 my-auto py-2 italic whitespace-nowrap">
              No contact status updates
            </span>
          ) : (
            contactsStatuses.map((feed) => {
              const hasUnread = feed.statuses.some((s) => !s.viewed);

              return (
                <div
                  key={feed.user.id}
                  onClick={() => setSelectedFeed(feed)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer flex-shrink-0 group"
                >
                  <div
                    className={cn(
                      'w-12 h-12 rounded-full p-[2px] transition-transform duration-150 group-hover:scale-[1.03]',
                      hasUnread
                        ? 'bg-[#00a884]'
                        : 'bg-[#374248]'
                    )}
                  >
                    <div className="w-full h-full rounded-full bg-[#2a3942] flex items-center justify-center overflow-hidden border-2 border-[#111b21]">
                      {feed.user.profilePictureUrl ? (
                        <img
                          src={feed.user.profilePictureUrl}
                          alt={feed.user.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-semibold text-[#e9edef]">
                          {feed.user.fullName?.[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[56px] text-center">
                    {feed.user.fullName.split(' ')[0]}
                  </span>
                </div>
              );
            })
          )}
        </div>

      </div>

      {/* ── Modals ── */}
      <StatusUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
      />

      {selectedFeed && (
        <StatusViewerModal
          isOpen={!!selectedFeed}
          onClose={() => setSelectedFeed(null)}
          feed={selectedFeed}
        />
      )}
    </>
  );
}
